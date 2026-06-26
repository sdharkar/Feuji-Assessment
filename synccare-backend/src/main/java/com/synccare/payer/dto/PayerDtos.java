package com.synccare.payer.dto;

import com.synccare.payer.entity.AuthorizationResponse;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;

public class PayerDtos {

    @Data
    public static class CreateResponseRequest {
        @NotNull(message = "Response status is required")
        private AuthorizationResponse.ResponseStatus status;

        @NotBlank(message = "FHIR response resource JSON is required")
        private String fhirResource;

        private String authorizationNumber;
        private LocalDate effectiveDate;
        private LocalDate expiryDate;
        private Integer approvedUnits;
        private String notes;
        private String rejectionReason;
        private String rejectionCode;

        // Explicit getters
        public AuthorizationResponse.ResponseStatus getStatus() { return status; }
        public String getFhirResource() { return fhirResource; }
        public String getAuthorizationNumber() { return authorizationNumber; }
        public LocalDate getEffectiveDate() { return effectiveDate; }
        public LocalDate getExpiryDate() { return expiryDate; }
        public Integer getApprovedUnits() { return approvedUnits; }
        public String getNotes() { return notes; }
        public String getRejectionReason() { return rejectionReason; }
        public String getRejectionCode() { return rejectionCode; }
    }

    @Data
    public static class UpdateStatusRequest {
        @NotNull
        private AuthorizationResponse.ResponseStatus status;
        private String notes;

        // Explicit getters
        public AuthorizationResponse.ResponseStatus getStatus() { return status; }
        public String getNotes() { return notes; }
    }
}
