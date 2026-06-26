package com.synccare.fhir.service;

import ca.uhn.fhir.context.FhirContext;
import ca.uhn.fhir.parser.IParser;
import ca.uhn.fhir.validation.FhirValidator;
import ca.uhn.fhir.validation.ValidationResult;
import com.synccare.shared.exception.FhirValidationException;
import org.hl7.fhir.r4.model.CoverageEligibilityRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.hl7.fhir.r4.model.CoverageEligibilityResponse;
import org.hl7.fhir.r4.model.Resource;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

/**
 * FHIR R4 validation service using HAPI FHIR validator.
 * Validates CoverageEligibilityRequest and Response resources.
 */
@Service
public class FhirValidationService {

    private static final Logger log = LoggerFactory.getLogger(FhirValidationService.class);

    private final FhirContext fhirContext;
    private final FhirValidator fhirValidator;
    private final IParser fhirJsonParser;

    public FhirValidationService(FhirContext fhirContext, FhirValidator fhirValidator, IParser fhirJsonParser) {
        this.fhirContext = fhirContext;
        this.fhirValidator = fhirValidator;
        this.fhirJsonParser = fhirJsonParser;
    }

    // ─── Validate CoverageEligibilityRequest ─────────────────

    public CoverageEligibilityRequest validateAndParseRequest(String fhirJson) {
        CoverageEligibilityRequest resource;
        try {
            resource = fhirJsonParser.parseResource(CoverageEligibilityRequest.class, fhirJson);
        } catch (Exception e) {
            throw new FhirValidationException("Invalid FHIR JSON: " + e.getMessage(), List.of(e.getMessage()));
        }

        validateResource(resource, fhirJson);
        return resource;
    }

    // ─── Validate CoverageEligibilityResponse ────────────────

    public CoverageEligibilityResponse validateAndParseResponse(String fhirJson) {
        CoverageEligibilityResponse resource;
        try {
            resource = fhirJsonParser.parseResource(CoverageEligibilityResponse.class, fhirJson);
        } catch (Exception e) {
            throw new FhirValidationException("Invalid FHIR JSON: " + e.getMessage(), List.of(e.getMessage()));
        }

        validateResource(resource, fhirJson);
        return resource;
    }

    // ─── Generic Resource Validation ─────────────────────────

    public void validateResource(Resource resource, String fhirJson) {
        ValidationResult result = fhirValidator.validateWithResult(fhirJson);

        if (!result.isSuccessful()) {
            List<String> errors = result.getMessages().stream()
                    .filter(msg -> msg.getSeverity() == ca.uhn.fhir.validation.ResultSeverityEnum.ERROR
                               || msg.getSeverity() == ca.uhn.fhir.validation.ResultSeverityEnum.FATAL)
                    .map(msg -> "[" + msg.getSeverity() + "] " + msg.getLocationString() + ": " + msg.getMessage())
                    .collect(Collectors.toList());

            if (!errors.isEmpty()) {
                log.warn("FHIR validation failed with {} error(s)", errors.size());
                throw new FhirValidationException("FHIR R4 validation failed", errors);
            }
        }
        log.debug("FHIR resource validated successfully: {}", resource.getResourceType());
    }

    // ─── Serialization ───────────────────────────────────────

    public String toJson(Resource resource) {
        return fhirJsonParser.encodeResourceToString(resource);
    }

    public <T extends Resource> T parseResource(Class<T> type, String json) {
        return fhirJsonParser.parseResource(type, json);
    }

    // ─── Quick Validation (warnings only, no exception) ──────

    public List<String> getValidationWarnings(String fhirJson) {
        try {
            ValidationResult result = fhirValidator.validateWithResult(fhirJson);
            return result.getMessages().stream()
                    .filter(msg -> msg.getSeverity() == ca.uhn.fhir.validation.ResultSeverityEnum.WARNING)
                    .map(msg -> msg.getLocationString() + ": " + msg.getMessage())
                    .collect(Collectors.toList());
        } catch (Exception e) {
            return List.of("Validation check failed: " + e.getMessage());
        }
    }
}
