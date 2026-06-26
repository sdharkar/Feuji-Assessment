package com.synccare.payer.entity;

import com.synccare.auth.entity.Organization;
import com.synccare.auth.entity.User;
import com.synccare.provider.entity.AuthorizationRequest;
import com.synccare.shared.entity.BaseEntity;
import io.hypersistence.utils.hibernate.type.json.JsonBinaryType;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.Type;

import java.time.LocalDate;

@Entity
@Table(name = "authorization_responses")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AuthorizationResponse extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "request_id", nullable = false)
    private AuthorizationRequest request;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "payer_id", nullable = false)
    private User payer;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "payer_org_id")
    private Organization payerOrg;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ResponseStatus status;

    private String authorizationNumber;
    private LocalDate effectiveDate;
    private LocalDate expiryDate;
    private Integer approvedUnits;
    private String notes;
    private String rejectionReason;
    private String rejectionCode;

    /**
     * Full FHIR CoverageEligibilityResponse stored as JSONB.
     */
    @Type(JsonBinaryType.class)
    @Column(name = "fhir_resource", columnDefinition = "jsonb", nullable = false)
    private String fhirResource;

    public enum ResponseStatus {
        APPROVED, REJECTED, PARTIAL, NEEDS_INFO, PENDING
    }

    // Explicit Getters
    public ResponseStatus getStatus() { return status; }
    public String getAuthorizationNumber() { return authorizationNumber; }
    public LocalDate getEffectiveDate() { return effectiveDate; }
    public LocalDate getExpiryDate() { return expiryDate; }
    public String getRejectionReason() { return rejectionReason; }

    // Explicit Setters
    public void setRequest(com.synccare.provider.entity.AuthorizationRequest request) { this.request = request; }
    public void setPayer(com.synccare.auth.entity.User payer) { this.payer = payer; }
    public void setPayerOrg(com.synccare.auth.entity.Organization payerOrg) { this.payerOrg = payerOrg; }
    public void setStatus(ResponseStatus status) { this.status = status; }
    public void setFhirResource(String fhirResource) { this.fhirResource = fhirResource; }
    public void setAuthorizationNumber(String authorizationNumber) { this.authorizationNumber = authorizationNumber; }
    public void setEffectiveDate(LocalDate effectiveDate) { this.effectiveDate = effectiveDate; }
    public void setExpiryDate(LocalDate expiryDate) { this.expiryDate = expiryDate; }
    public void setApprovedUnits(Integer approvedUnits) { this.approvedUnits = approvedUnits; }
    public void setNotes(String notes) { this.notes = notes; }
    public void setRejectionReason(String rejectionReason) { this.rejectionReason = rejectionReason; }
    public void setRejectionCode(String rejectionCode) { this.rejectionCode = rejectionCode; }
}
