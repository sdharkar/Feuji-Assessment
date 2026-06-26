package com.synccare.provider.repository;

import com.synccare.provider.entity.AuthorizationRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.repository.query.Param;

@Repository
public interface AuthorizationRequestRepository extends JpaRepository<AuthorizationRequest, UUID> {

    Page<AuthorizationRequest> findByProviderId(UUID providerId, Pageable pageable);

    Page<AuthorizationRequest> findByStatus(AuthorizationRequest.RequestStatus status, Pageable pageable);

    Page<AuthorizationRequest> findByPayerOrgId(UUID payerOrgId, Pageable pageable);

    Optional<AuthorizationRequest> findByRequestNumber(String requestNumber);

    @Query("SELECT ar FROM AuthorizationRequest ar WHERE ar.provider.id = :providerId " +
           "AND (:status IS NULL OR ar.status = :status) ORDER BY ar.createdAt DESC")
    Page<AuthorizationRequest> findByProviderIdAndStatus(@Param("providerId") UUID providerId,
                                                          @Param("status") AuthorizationRequest.RequestStatus status,
                                                          Pageable pageable);

    @Query("SELECT COUNT(ar) FROM AuthorizationRequest ar WHERE ar.provider.id = :providerId AND ar.status = :status")
    long countByProviderIdAndStatus(@Param("providerId") UUID providerId, @Param("status") AuthorizationRequest.RequestStatus status);

    @Query("SELECT COUNT(ar) FROM AuthorizationRequest ar WHERE ar.payerOrg.id = :payerOrgId AND ar.status = :status")
    long countByPayerOrgIdAndStatus(@Param("payerOrgId") UUID payerOrgId, @Param("status") AuthorizationRequest.RequestStatus status);

    // For payer: get all submitted/pending requests for a payer org
    @Query("SELECT ar FROM AuthorizationRequest ar WHERE ar.payerOrg.id = :payerOrgId " +
           "AND ar.status IN ('SUBMITTED', 'APPROVED', 'REJECTED', 'NEEDS_INFO') " +
           "ORDER BY ar.submittedAt DESC")
    Page<AuthorizationRequest> findSubmittedForPayer(@Param("payerOrgId") UUID payerOrgId, Pageable pageable);
}
