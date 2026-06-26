package com.synccare.ai.engine;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

/**
 * Rule-based FHIR validation engine.
 * Performs fast, deterministic checks without LLM calls.
 * Checks: required fields, code formats (ICD-10, CPT, NPI), date ranges, etc.
 */
@Component
public class FhirRuleEngine {

    private static final Logger log = LoggerFactory.getLogger(FhirRuleEngine.class);

    private final ObjectMapper objectMapper;

    public FhirRuleEngine(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    // ─── Patterns ────────────────────────────────────────────
    private static final Pattern NPI_PATTERN = Pattern.compile("^\\d{10}$");
    private static final Pattern ICD10_PATTERN = Pattern.compile("^[A-Z]\\d{2}(\\.\\d{1,4})?$");
    private static final Pattern CPT_PATTERN = Pattern.compile("^\\d{4}[A-Z0-9]$|^\\d{5}$");
    private static final Pattern MEMBER_ID_PATTERN = Pattern.compile("^[A-Z0-9]{5,20}$");
    private static final Pattern DATE_PATTERN = Pattern.compile("^\\d{4}-\\d{2}-\\d{2}$");

    // ─── Rule Suggestion Model ───────────────────────────────

    public record RuleSuggestion(
            String field,
            String message,
            Severity severity,
            String code
    ) {
        public enum Severity { ERROR, WARNING, INFO }
    }

    // ─── Main Validation ─────────────────────────────────────

    public List<RuleSuggestion> validate(String fhirJson) {
        List<RuleSuggestion> suggestions = new ArrayList<>();

        try {
            JsonNode root = objectMapper.readTree(fhirJson);
            validateResourceType(root, suggestions);
            validatePatient(root, suggestions);
            validateCoverage(root, suggestions);
            validateProvider(root, suggestions);
            validateServiceCodes(root, suggestions);
            validateDates(root, suggestions);
            validateInsurer(root, suggestions);
            validatePurpose(root, suggestions);
        } catch (Exception e) {
            log.error("Rule engine validation error: {}", e.getMessage());
            suggestions.add(new RuleSuggestion(
                    "root", "Unable to parse FHIR JSON: " + e.getMessage(),
                    RuleSuggestion.Severity.ERROR, "PARSE_ERROR"
            ));
        }

        return suggestions;
    }

    // ─── Individual Rule Checks ──────────────────────────────

    private void validateResourceType(JsonNode root, List<RuleSuggestion> suggestions) {
        String resourceType = getTextSafe(root, "resourceType");
        if (!"CoverageEligibilityRequest".equals(resourceType)) {
            suggestions.add(new RuleSuggestion(
                    "resourceType",
                    "Expected resourceType 'CoverageEligibilityRequest', got: " + resourceType,
                    RuleSuggestion.Severity.ERROR, "INVALID_RESOURCE_TYPE"
            ));
        }
    }

    private void validatePatient(JsonNode root, List<RuleSuggestion> suggestions) {
        JsonNode patient = root.path("patient");
        if (patient.isMissingNode() || patient.isEmpty()) {
            suggestions.add(new RuleSuggestion(
                    "patient", "Required field 'patient' is missing",
                    RuleSuggestion.Severity.ERROR, "MISSING_PATIENT"
            ));
        } else {
            String ref = getTextSafe(patient, "reference");
            if (ref.isBlank()) {
                suggestions.add(new RuleSuggestion(
                        "patient.reference", "Patient reference must be provided",
                        RuleSuggestion.Severity.ERROR, "MISSING_PATIENT_REF"
                ));
            }
        }
    }

    private void validateCoverage(JsonNode root, List<RuleSuggestion> suggestions) {
        JsonNode insurance = root.path("insurance");
        if (!insurance.isArray() || insurance.isEmpty()) {
            suggestions.add(new RuleSuggestion(
                    "insurance", "At least one insurance entry is required",
                    RuleSuggestion.Severity.ERROR, "MISSING_INSURANCE"
            ));
            return;
        }

        for (int i = 0; i < insurance.size(); i++) {
            JsonNode ins = insurance.get(i);
            JsonNode coverage = ins.path("coverage");
            if (coverage.isMissingNode()) {
                suggestions.add(new RuleSuggestion(
                        "insurance[" + i + "].coverage",
                        "Coverage reference is required in insurance entry",
                        RuleSuggestion.Severity.ERROR, "MISSING_COVERAGE_REF"
                ));
            }
            // Check for member ID in contained Coverage resource
            String memberId = getTextSafe(ins.path("coverage"), "reference");
            if (memberId.isBlank()) {
                suggestions.add(new RuleSuggestion(
                        "insurance[" + i + "].coverage.reference",
                        "Coverage reference value is missing",
                        RuleSuggestion.Severity.WARNING, "MISSING_MEMBER_ID"
                ));
            }
        }
    }

    private void validateProvider(JsonNode root, List<RuleSuggestion> suggestions) {
        JsonNode provider = root.path("provider");
        if (provider.isMissingNode()) {
            suggestions.add(new RuleSuggestion(
                    "provider", "Provider reference is required",
                    RuleSuggestion.Severity.ERROR, "MISSING_PROVIDER"
            ));
            return;
        }

        // Check NPI format in identifier if present
        JsonNode identifiers = provider.path("identifier");
        if (!identifiers.isMissingNode() && identifiers.isArray()) {
            for (JsonNode id : identifiers) {
                String value = getTextSafe(id, "value");
                if (!value.isBlank() && !NPI_PATTERN.matcher(value).matches()) {
                    suggestions.add(new RuleSuggestion(
                            "provider.identifier.value",
                            "NPI must be exactly 10 digits. Found: " + value,
                            RuleSuggestion.Severity.ERROR, "INVALID_NPI_FORMAT"
                    ));
                }
            }
        }
    }

    private void validateServiceCodes(JsonNode root, List<RuleSuggestion> suggestions) {
        JsonNode items = root.path("item");
        if (!items.isArray() || items.isEmpty()) {
            suggestions.add(new RuleSuggestion(
                    "item", "At least one service item (CPT/ICD-10 code) is recommended",
                    RuleSuggestion.Severity.WARNING, "MISSING_SERVICE_ITEMS"
            ));
            return;
        }

        for (int i = 0; i < items.size(); i++) {
            JsonNode item = items.get(i);

            // Check ProductOrService (CPT)
            JsonNode productService = item.path("productOrService");
            if (!productService.isMissingNode()) {
                JsonNode coding = productService.path("coding");
                if (coding.isArray()) {
                    for (JsonNode code : coding) {
                        String codeVal = getTextSafe(code, "code");
                        if (!codeVal.isBlank() && !CPT_PATTERN.matcher(codeVal).matches()) {
                            suggestions.add(new RuleSuggestion(
                                    "item[" + i + "].productOrService.coding.code",
                                    "CPT code format appears invalid: " + codeVal + " (expected 5-digit numeric or alphanumeric)",
                                    RuleSuggestion.Severity.WARNING, "INVALID_CPT_FORMAT"
                            ));
                        }
                    }
                }
            }

            // Check diagnosis codes (ICD-10)
            JsonNode diagnoses = item.path("diagnosis");
            if (diagnoses.isArray()) {
                for (int j = 0; j < diagnoses.size(); j++) {
                    JsonNode diag = diagnoses.get(j).path("diagnosisCodeableConcept").path("coding");
                    if (diag.isArray()) {
                        for (JsonNode code : diag) {
                            String codeVal = getTextSafe(code, "code");
                            if (!codeVal.isBlank() && !ICD10_PATTERN.matcher(codeVal).matches()) {
                                suggestions.add(new RuleSuggestion(
                                        "item[" + i + "].diagnosis[" + j + "].code",
                                        "ICD-10 code format appears invalid: " + codeVal,
                                        RuleSuggestion.Severity.WARNING, "INVALID_ICD10_FORMAT"
                                ));
                            }
                        }
                    }
                }
            }
        }
    }

    private void validateDates(JsonNode root, List<RuleSuggestion> suggestions) {
        String servicedDate = getTextSafe(root, "servicedDate");
        if (!servicedDate.isBlank() && !DATE_PATTERN.matcher(servicedDate).matches()) {
            suggestions.add(new RuleSuggestion(
                    "servicedDate", "Date must follow YYYY-MM-DD format: " + servicedDate,
                    RuleSuggestion.Severity.ERROR, "INVALID_DATE_FORMAT"
            ));
        }

        JsonNode servicedPeriod = root.path("servicedPeriod");
        if (!servicedPeriod.isMissingNode()) {
            String start = getTextSafe(servicedPeriod, "start");
            String end = getTextSafe(servicedPeriod, "end");
            if (!start.isBlank() && !DATE_PATTERN.matcher(start).matches()) {
                suggestions.add(new RuleSuggestion("servicedPeriod.start",
                        "Start date must be YYYY-MM-DD", RuleSuggestion.Severity.ERROR, "INVALID_DATE_FORMAT"));
            }
            if (!end.isBlank() && !DATE_PATTERN.matcher(end).matches()) {
                suggestions.add(new RuleSuggestion("servicedPeriod.end",
                        "End date must be YYYY-MM-DD", RuleSuggestion.Severity.ERROR, "INVALID_DATE_FORMAT"));
            }
        }
    }

    private void validateInsurer(JsonNode root, List<RuleSuggestion> suggestions) {
        JsonNode insurer = root.path("insurer");
        if (insurer.isMissingNode() || insurer.isEmpty()) {
            suggestions.add(new RuleSuggestion(
                    "insurer", "Insurer reference is required",
                    RuleSuggestion.Severity.ERROR, "MISSING_INSURER"
            ));
        }
    }

    private void validatePurpose(JsonNode root, List<RuleSuggestion> suggestions) {
        JsonNode purpose = root.path("purpose");
        if (!purpose.isArray() || purpose.isEmpty()) {
            suggestions.add(new RuleSuggestion(
                    "purpose", "At least one purpose code is required (e.g., 'auth-requirements', 'benefits')",
                    RuleSuggestion.Severity.ERROR, "MISSING_PURPOSE"
            ));
        }
    }

    // ─── Utility ──────────────────────────────────────────────

    private String getTextSafe(JsonNode node, String field) {
        JsonNode child = node.path(field);
        return child.isMissingNode() ? "" : child.asText("");
    }

    public int calculateComplianceScore(List<RuleSuggestion> suggestions) {
        long errors = suggestions.stream()
                .filter(s -> s.severity() == RuleSuggestion.Severity.ERROR).count();
        long warnings = suggestions.stream()
                .filter(s -> s.severity() == RuleSuggestion.Severity.WARNING).count();

        int score = 100;
        score -= (int)(errors * 15);
        score -= (int)(warnings * 5);
        return Math.max(0, score);
    }
}
