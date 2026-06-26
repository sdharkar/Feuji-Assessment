package com.synccare.shared.exception;

import lombok.Getter;

import java.util.List;

@Getter
public class FhirValidationException extends RuntimeException {
    private final List<String> violations;

    public FhirValidationException(String message, List<String> violations) {
        super(message);
        this.violations = violations;
    }

    public List<String> getViolations() {
        return violations;
    }
}
