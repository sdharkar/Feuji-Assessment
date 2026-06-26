package com.synccare.provider.dto;

import com.synccare.provider.entity.AuthorizationRequest;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public class AuthorizationRequestDtos {

    @Data
    public static class CreateRequest {
        @NotBlank(message = "FHIR resource JSON is required")
        private String fhirResource;

        @NotNull(message = "Payer organization ID is required")
        private UUID payerOrgId;

        private AuthorizationRequest.RequestPriority priority = AuthorizationRequest.RequestPriority.ROUTINE;
        private String serviceType;
        private String patientName;
        private LocalDate patientDob;
        private String patientMemberId;
        private String[] icdCodes;
        private String[] cptCodes;
        private String notes;

        // Explicit getters
        public String getFhirResource() { return fhirResource; }
        public UUID getPayerOrgId() { return payerOrgId; }
        public AuthorizationRequest.RequestPriority getPriority() { return priority; }
        public String getServiceType() { return serviceType; }
        public String getPatientName() { return patientName; }
        public LocalDate getPatientDob() { return patientDob; }
        public String getPatientMemberId() { return patientMemberId; }
        public String[] getIcdCodes() { return icdCodes; }
        public String[] getCptCodes() { return cptCodes; }
        public String getNotes() { return notes; }
    }

    @Data
    public static class RequestResponse {
        private UUID id;
        private String requestNumber;
        private String status;
        private String priority;
        private String serviceType;
        private String patientName;
        private LocalDate patientDob;
        private String patientMemberId;
        private String[] icdCodes;
        private String[] cptCodes;
        private String fhirResource;
        private String notes;
        private UUID providerId;
        private String providerName;
        private UUID providerOrgId;
        private String providerOrgName;
        private UUID payerOrgId;
        private String payerOrgName;
        private Instant submittedAt;
        private Instant createdAt;
        private Instant updatedAt;
        private AiReviewSummary aiReview;
        private PayerResponseSummary payerResponse;

        // Explicit setters
        public void setId(UUID id) { this.id = id; }
        public void setRequestNumber(String requestNumber) { this.requestNumber = requestNumber; }
        public void setStatus(String status) { this.status = status; }
        public void setPriority(String priority) { this.priority = priority; }
        public void setServiceType(String serviceType) { this.serviceType = serviceType; }
        public void setPatientName(String patientName) { this.patientName = patientName; }
        public void setPatientDob(LocalDate patientDob) { this.patientDob = patientDob; }
        public void setPatientMemberId(String patientMemberId) { this.patientMemberId = patientMemberId; }
        public void setIcdCodes(String[] icdCodes) { this.icdCodes = icdCodes; }
        public void setCptCodes(String[] cptCodes) { this.cptCodes = cptCodes; }
        public void setFhirResource(String fhirResource) { this.fhirResource = fhirResource; }
        public void setNotes(String notes) { this.notes = notes; }
        public void setProviderId(UUID providerId) { this.providerId = providerId; }
        public void setProviderName(String providerName) { this.providerName = providerName; }
        public void setProviderOrgId(UUID providerOrgId) { this.providerOrgId = providerOrgId; }
        public void setProviderOrgName(String providerOrgName) { this.providerOrgName = providerOrgName; }
        public void setPayerOrgId(UUID payerOrgId) { this.payerOrgId = payerOrgId; }
        public void setPayerOrgName(String payerOrgName) { this.payerOrgName = payerOrgName; }
        public void setSubmittedAt(Instant submittedAt) { this.submittedAt = submittedAt; }
        public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
        public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
        public void setAiReview(AiReviewSummary aiReview) { this.aiReview = aiReview; }
        public void setPayerResponse(PayerResponseSummary payerResponse) { this.payerResponse = payerResponse; }
    }

    @Data
    public static class AiReviewSummary {
        private UUID id;
        private int complianceScore;
        private String overallAssessment;
        private Object suggestions;
        private String status;
        private Instant createdAt;

        // Explicit setters
        public void setId(UUID id) { this.id = id; }
        public void setComplianceScore(int complianceScore) { this.complianceScore = complianceScore; }
        public void setOverallAssessment(String overallAssessment) { this.overallAssessment = overallAssessment; }
        public void setSuggestions(Object suggestions) { this.suggestions = suggestions; }
        public void setStatus(String status) { this.status = status; }
        public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    }

    @Data
    public static class PayerResponseSummary {
        private UUID id;
        private String status;
        private String authorizationNumber;
        private LocalDate effectiveDate;
        private LocalDate expiryDate;
        private String rejectionReason;
        private Instant createdAt;

        // Explicit setters
        public void setId(UUID id) { this.id = id; }
        public void setStatus(String status) { this.status = status; }
        public void setAuthorizationNumber(String authorizationNumber) { this.authorizationNumber = authorizationNumber; }
        public void setEffectiveDate(LocalDate effectiveDate) { this.effectiveDate = effectiveDate; }
        public void setExpiryDate(LocalDate expiryDate) { this.expiryDate = expiryDate; }
        public void setRejectionReason(String rejectionReason) { this.rejectionReason = rejectionReason; }
        public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    }

    @Data
    public static class StatusUpdateRequest {
        @NotNull
        private AuthorizationRequest.RequestStatus status;
        private String notes;
    }

    @Data
    public static class QuickReviewRequest {
        @NotBlank
        private String fhirResource;

        public String getFhirResource() {
            return fhirResource;
        }
    }
}
