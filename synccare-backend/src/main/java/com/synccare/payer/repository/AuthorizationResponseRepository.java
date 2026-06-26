package com.synccare.payer.repository;

import com.synccare.payer.entity.AuthorizationResponse;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface AuthorizationResponseRepository extends JpaRepository<AuthorizationResponse, UUID> {

    Optional<AuthorizationResponse> findByRequestId(UUID requestId);

    boolean existsByRequestId(UUID requestId);
}
