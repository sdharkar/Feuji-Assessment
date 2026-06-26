package com.synccare.ai.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.synccare.ai.engine.FhirRuleEngine;
import com.synccare.ai.entity.AiReview;
import com.synccare.ai.repository.AiReviewRepository;
import com.synccare.provider.entity.AuthorizationRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * AI Copilot Service – orchestrates rule-based + LLM-powered FHIR review.
 *
 * Flow:
 * 1. FhirRuleEngine (fast, deterministic) → finds obvious issues
 * 2. Spring AI ChatClient → LLM contextual review (async)
 * 3. Results merged, scored, stored in ai_reviews table
 */
@Service
public class AiCopilotService {

    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(AiCopilotService.class);

    private final FhirRuleEngine ruleEngine;
    private final AiReviewRepository aiReviewRepository;
    private final ObjectMapper objectMapper;
    private final ChatClient chatClient;

    public AiCopilotService(FhirRuleEngine ruleEngine, AiReviewRepository aiReviewRepository, ObjectMapper objectMapper, ChatClient chatClient) {
        this.ruleEngine = ruleEngine;
        this.aiReviewRepository = aiReviewRepository;
        this.objectMapper = objectMapper;
        this.chatClient = chatClient;
    }

    private static final String FHIR_REVIEW_PROMPT = """
            You are a FHIR R4 healthcare authorization expert reviewing a CoverageEligibilityRequest.
            
            Analyze the following FHIR JSON and provide a structured review. Look for:
            1. Missing or incomplete required fields beyond what's obvious
            2. Clinically inappropriate service codes for the diagnosis
            3. Potential documentation gaps that payers commonly reject
            4. Suggestions for improvement that increase approval chances
            
            Respond in this exact JSON format (no markdown, just JSON):
            {
              "overallAssessment": "Brief summary of request quality",
              "suggestions": [
                {
                  "field": "field.path",
                  "message": "Specific actionable suggestion",
                  "severity": "ERROR|WARNING|INFO",
                  "code": "SUGGESTION_CODE"
                }
              ],
              "additionalNotes": "Any clinical or compliance notes"
            }
            
            FHIR Request JSON:
            %s
            """;

    // ─── Async Review Trigger ─────────────────────────────────

    @Async
    @Transactional
    public void triggerReview(AuthorizationRequest request) {
        log.info("Starting AI review for request: {}", request.getId());
        long startTime = System.currentTimeMillis();

        AiReview review = new AiReview();
        review.setRequest(request);
        review.setStatus(AiReview.AiReviewStatus.PENDING);
        review = aiReviewRepository.save(review);

        try {
            // Step 1: Rule engine (fast)
            List<FhirRuleEngine.RuleSuggestion> ruleViolations =
                    ruleEngine.validate(request.getFhirResource());
            int ruleScore = ruleEngine.calculateComplianceScore(ruleViolations);

            // Step 2: LLM review (contextual)
            LlmReviewResult llmResult = performLlmReview(request.getFhirResource());

            // Step 3: Merge results
            List<Map<String, Object>> allSuggestions = buildSuggestionList(ruleViolations, llmResult);
            int finalScore = mergeScores(ruleScore, llmResult.suggestions().size());

            // Step 4: Save
            review.setComplianceScore(finalScore);
            review.setOverallAssessment(llmResult.overallAssessment());
            review.setSuggestions(objectMapper.writeValueAsString(allSuggestions));
            review.setRuleViolations(objectMapper.writeValueAsString(toMapList(ruleViolations)));
            review.setLlmModelUsed("gpt-4o-mini");
            review.setProcessingTimeMs((int)(System.currentTimeMillis() - startTime));
            review.setAiProvider(AiReview.AiProvider.OPENAI);
            review.setStatus(AiReview.AiReviewStatus.COMPLETED);
            aiReviewRepository.save(review);

            log.info("AI review completed for request {} with score {}", request.getId(), finalScore);

        } catch (Exception e) {
            log.error("AI review failed for request {}: {}", request.getId(), e.getMessage(), e);
            // Fallback: save rule-only results
            try {
                List<FhirRuleEngine.RuleSuggestion> ruleOnly =
                        ruleEngine.validate(request.getFhirResource());
                review.setComplianceScore(ruleEngine.calculateComplianceScore(ruleOnly));
                review.setOverallAssessment("AI review failed. Rule-based analysis only.");
                review.setSuggestions(objectMapper.writeValueAsString(toMapList(ruleOnly)));
                review.setRuleViolations(objectMapper.writeValueAsString(toMapList(ruleOnly)));
                review.setAiProvider(AiReview.AiProvider.RULE_ENGINE);
                review.setStatus(AiReview.AiReviewStatus.COMPLETED);
                aiReviewRepository.save(review);
            } catch (com.fasterxml.jackson.core.JsonProcessingException fallbackEx) {
                review.setStatus(AiReview.AiReviewStatus.FAILED);
                aiReviewRepository.save(review);
            }
        }
    }

    // ─── Synchronous Quick Review (for inline suggestions) ───

    @Transactional(readOnly = true)
    public Map<String, Object> quickReview(String fhirJson) {
        List<FhirRuleEngine.RuleSuggestion> violations = ruleEngine.validate(fhirJson);
        int score = ruleEngine.calculateComplianceScore(violations);

        Map<String, Object> result = new HashMap<>();
        result.put("complianceScore", score);
        result.put("suggestions", toMapList(violations));
        result.put("hasErrors", violations.stream()
                .anyMatch(v -> v.severity() == FhirRuleEngine.RuleSuggestion.Severity.ERROR));
        return result;
    }

    // ─── LLM Review ──────────────────────────────────────────

    private LlmReviewResult performLlmReview(String fhirJson) {
        try {
            String prompt = String.format(FHIR_REVIEW_PROMPT, fhirJson);
            String response = chatClient.prompt()
                    .user(prompt)
                    .call()
                    .content();

            // Parse LLM JSON response
            Map<String, Object> parsed = objectMapper.readValue(response,
                    new TypeReference<Map<String, Object>>() {});

            String assessment = (String) parsed.getOrDefault("overallAssessment",
                    "Authorization request reviewed by AI copilot.");
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> suggestions = (List<Map<String, Object>>)
                    parsed.getOrDefault("suggestions", List.of());

            return new LlmReviewResult(assessment, suggestions);

        } catch (Exception e) {
            log.warn("LLM review parsing failed, using empty result: {}", e.getMessage());
            return new LlmReviewResult("AI contextual review unavailable.", List.of());
        }
    }

    // ─── Helpers ─────────────────────────────────────────────

    private List<Map<String, Object>> buildSuggestionList(
            List<FhirRuleEngine.RuleSuggestion> ruleViolations,
            LlmReviewResult llmResult) {

        List<Map<String, Object>> all = new java.util.ArrayList<>(toMapList(ruleViolations));
        all.addAll(llmResult.suggestions());
        return all;
    }

    private List<Map<String, Object>> toMapList(List<FhirRuleEngine.RuleSuggestion> violations) {
        return violations.stream().map(v -> {
            Map<String, Object> m = new HashMap<>();
            m.put("field", v.field());
            m.put("message", v.message());
            m.put("severity", v.severity().name());
            m.put("code", v.code());
            m.put("source", "RULE_ENGINE");
            return m;
        }).toList();
    }

    private int mergeScores(int ruleScore, int llmSuggestionCount) {
        int llmPenalty = Math.min(llmSuggestionCount * 3, 20);
        return Math.max(0, ruleScore - llmPenalty);
    }

    private record LlmReviewResult(String overallAssessment, List<Map<String, Object>> suggestions) {}
}
