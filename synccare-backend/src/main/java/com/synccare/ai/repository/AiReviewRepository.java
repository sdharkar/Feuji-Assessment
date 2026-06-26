package com.synccare.ai.repository;

import com.synccare.ai.entity.AiReview;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface AiReviewRepository extends JpaRepository<AiReview, UUID> {

    Optional<AiReview> findByRequestId(UUID requestId);

    Optional<AiReview> findTopByRequestIdOrderByCreatedAtDesc(UUID requestId);
}
