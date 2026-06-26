package com.synccare.provider.entity;

import com.synccare.auth.entity.Organization;
import com.synccare.auth.entity.User;
import com.synccare.shared.entity.BaseEntity;
import io.hypersistence.utils.hibernate.type.json.JsonBinaryType;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.Type;

import java.time.Instant;
import java.util.List;

@Entity
@Table(name = "authorization_requests")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AuthorizationRequest extends BaseEntity {

    @Column(unique = true, nullable = false)
    private String requestNumber;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "provider_id", nullable = false)
    private User provider;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "provider_org_id")
    private Organization providerOrg;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "payer_org_id")
    private Organization payerOrg;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private RequestStatus status = RequestStatus.DRAFT;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private RequestPriority priority = RequestPriority.ROUTINE;

    private String serviceType;

    // stored as TEXT[] in PostgreSQL
    @Column(columnDefinition = "text[]")
    private String[] icdCodes;

    @Column(columnDefinition = "text[]")
    private String[] cptCodes;

    /**
     * Full FHIR CoverageEligibilityRequest resource stored as JSONB.
     */
    @Type(JsonBinaryType.class)
    @Column(name = "fhir_resource", columnDefinition = "jsonb", nullable = false)
    private String fhirResource;

    private String fhirResourceId;
    private String patientName;

    @Column(name = "patient_dob")
    private java.time.LocalDate patientDob;

    private String patientMemberId;
    private String notes;
    private Instant submittedAt;

    public enum RequestStatus {
        DRAFT, PENDING_AI_REVIEW, AI_REVIEWED, SUBMITTED,
        APPROVED, REJECTED, NEEDS_INFO, CANCELLED
    }

    public enum RequestPriority {
        STAT, URGENT, ROUTINE, ELECTIVE
    }

    // Explicit Getters and Setters to bypass Lombok IDE issues
    public String getRequestNumber() { return requestNumber; }
    public void setRequestNumber(String requestNumber) { this.requestNumber = requestNumber; }

    public User getProvider() { return provider; }
    public void setProvider(User provider) { this.provider = provider; }

    public Organization getProviderOrg() { return providerOrg; }
    public void setProviderOrg(Organization providerOrg) { this.providerOrg = providerOrg; }

    public Organization getPayerOrg() { return payerOrg; }
    public void setPayerOrg(Organization payerOrg) { this.payerOrg = payerOrg; }

    public RequestStatus getStatus() { return status; }
    public void setStatus(RequestStatus status) { this.status = status; }

    public RequestPriority getPriority() { return priority; }
    public void setPriority(RequestPriority priority) { this.priority = priority; }

    public String getServiceType() { return serviceType; }
    public void setServiceType(String serviceType) { this.serviceType = serviceType; }

    public String[] getIcdCodes() { return icdCodes; }
    public void setIcdCodes(String[] icdCodes) { this.icdCodes = icdCodes; }

    public String[] getCptCodes() { return cptCodes; }
    public void setCptCodes(String[] cptCodes) { this.cptCodes = cptCodes; }

    public String getFhirResource() { return fhirResource; }
    public void setFhirResource(String fhirResource) { this.fhirResource = fhirResource; }

    public String getFhirResourceId() { return fhirResourceId; }
    public void setFhirResourceId(String fhirResourceId) { this.fhirResourceId = fhirResourceId; }

    public String getPatientName() { return patientName; }
    public void setPatientName(String patientName) { this.patientName = patientName; }

    public java.time.LocalDate getPatientDob() { return patientDob; }
    public void setPatientDob(java.time.LocalDate patientDob) { this.patientDob = patientDob; }

    public String getPatientMemberId() { return patientMemberId; }
    public void setPatientMemberId(String patientMemberId) { this.patientMemberId = patientMemberId; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public Instant getSubmittedAt() { return submittedAt; }
    public void setSubmittedAt(Instant submittedAt) { this.submittedAt = submittedAt; }
}
