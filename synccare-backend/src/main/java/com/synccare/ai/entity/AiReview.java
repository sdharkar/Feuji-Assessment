package com.synccare.ai.entity;

import com.synccare.provider.entity.AuthorizationRequest;
import io.hypersistence.utils.hibernate.type.json.JsonBinaryType;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.Type;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "ai_reviews")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AiReview {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(updatable = false, nullable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "request_id", nullable = false)
    private AuthorizationRequest request;

    @Column(nullable = false)
    @Builder.Default
    private int complianceScore = 0;

    @Column(columnDefinition = "TEXT")
    private String overallAssessment;

    /**
     * Array of suggestions: [{field, message, severity, code}]
     */
    @Type(JsonBinaryType.class)
    @Column(name = "suggestions", columnDefinition = "jsonb", nullable = false)
    @Builder.Default
    private String suggestions = "[]";

    /**
     * Array of rule violations.
     */
    @Type(JsonBinaryType.class)
    @Column(name = "rule_violations", columnDefinition = "jsonb", nullable = false)
    @Builder.Default
    private String ruleViolations = "[]";

    private String llmModelUsed;
    private Integer processingTimeMs;

    @Enumerated(EnumType.STRING)
    private AiProvider aiProvider;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private AiReviewStatus status = AiReviewStatus.PENDING;

    @Column(nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();

    public enum AiProvider { OPENAI, OLLAMA, RULE_ENGINE }
    public enum AiReviewStatus { PENDING, COMPLETED, FAILED }

    // Explicit Getters
    public UUID getId() { return id; }
    public int getComplianceScore() { return complianceScore; }
    public String getOverallAssessment() { return overallAssessment; }
    public AiReviewStatus getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
    public String getSuggestions() { return suggestions; }

    // Explicit Setters
    public void setRequest(com.synccare.provider.entity.AuthorizationRequest request) { this.request = request; }
    public void setStatus(AiReviewStatus status) { this.status = status; }
    public void setComplianceScore(int complianceScore) { this.complianceScore = complianceScore; }
    public void setOverallAssessment(String overallAssessment) { this.overallAssessment = overallAssessment; }
    public void setSuggestions(String suggestions) { this.suggestions = suggestions; }
    public void setRuleViolations(String ruleViolations) { this.ruleViolations = ruleViolations; }
    public void setLlmModelUsed(String llmModelUsed) { this.llmModelUsed = llmModelUsed; }
    public void setProcessingTimeMs(Integer processingTimeMs) { this.processingTimeMs = processingTimeMs; }
    public void setAiProvider(AiProvider aiProvider) { this.aiProvider = aiProvider; }
}
