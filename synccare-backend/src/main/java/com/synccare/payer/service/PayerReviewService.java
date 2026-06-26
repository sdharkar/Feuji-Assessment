package com.synccare.payer.service;

import com.synccare.ai.repository.AiReviewRepository;
import com.synccare.auth.entity.User;
import com.synccare.fhir.service.FhirValidationService;
import com.synccare.notification.service.NotificationService;
import com.synccare.payer.dto.PayerDtos;
import com.synccare.payer.entity.AuthorizationResponse;
import com.synccare.payer.repository.AuthorizationResponseRepository;
import com.synccare.provider.dto.AuthorizationRequestDtos;
import com.synccare.provider.entity.AuthorizationRequest;
import com.synccare.provider.repository.AuthorizationRequestRepository;
import com.synccare.provider.service.AuthorizationRequestService;
import com.synccare.shared.exception.BadRequestException;
import com.synccare.shared.exception.ResourceNotFoundException;

import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@Transactional
public class PayerReviewService {

    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(PayerReviewService.class);

    private final AuthorizationRequestRepository requestRepository;
    private final AuthorizationResponseRepository responseRepository;
    private final AiReviewRepository aiReviewRepository;
    private final FhirValidationService fhirValidationService;
    private final NotificationService notificationService;
    private final AuthorizationRequestService requestService;

    public PayerReviewService(
            AuthorizationRequestRepository requestRepository,
            AuthorizationResponseRepository responseRepository,
            AiReviewRepository aiReviewRepository,
            FhirValidationService fhirValidationService,
            NotificationService notificationService,
            AuthorizationRequestService requestService) {
        this.requestRepository = requestRepository;
        this.responseRepository = responseRepository;
        this.aiReviewRepository = aiReviewRepository;
        this.fhirValidationService = fhirValidationService;
        this.notificationService = notificationService;
        this.requestService = requestService;
    }

    // ─── Get Requests for Payer ───────────────────────────────

    @Transactional(readOnly = true)
    public Page<AuthorizationRequestDtos.RequestResponse> getPayerRequests(
            User payer, Pageable pageable) {

        UUID payerOrgId = payer.getOrganization() != null ? payer.getOrganization().getId() : null;
        if (payerOrgId == null) {
            throw new BadRequestException("Payer must belong to an organization");
        }

        return requestRepository.findSubmittedForPayer(payerOrgId, pageable)
                .map(r -> requestService.mapToResponse(r, null, null));
    }

    // ─── Get Single Request Detail ───────────────────────────

    @Transactional(readOnly = true)
    public AuthorizationRequestDtos.RequestResponse getRequestById(UUID requestId, User payer) {
        AuthorizationRequest request = requestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Request not found: " + requestId));

        com.synccare.ai.entity.AiReview aiReview =
                aiReviewRepository != null
                        ? aiReviewRepository.findTopByRequestIdOrderByCreatedAtDesc(requestId).orElse(null)
                        : null;
        com.synccare.payer.entity.AuthorizationResponse response =
                responseRepository.findByRequestId(requestId).orElse(null);
        return requestService.mapToResponse(request, aiReview, response);
    }

    // ─── Respond to Request ───────────────────────────────────

    public AuthorizationRequestDtos.RequestResponse respondToRequest(
            UUID requestId, PayerDtos.CreateResponseRequest dto, User payer) {

        AuthorizationRequest request = requestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Request not found: " + requestId));

        if (request.getStatus() != AuthorizationRequest.RequestStatus.SUBMITTED
                && request.getStatus() != AuthorizationRequest.RequestStatus.NEEDS_INFO) {
            throw new BadRequestException("Can only respond to SUBMITTED or NEEDS_INFO requests");
        }

        if (responseRepository.existsByRequestId(requestId)) {
            throw new BadRequestException("A response already exists for this request");
        }

        // Validate FHIR response resource
        fhirValidationService.validateAndParseResponse(dto.getFhirResource());

        AuthorizationResponse response = new AuthorizationResponse();
        response.setRequest(request);
        response.setPayer(payer);
        response.setPayerOrg(payer.getOrganization());
        response.setStatus(dto.getStatus());
        response.setFhirResource(dto.getFhirResource());
        response.setAuthorizationNumber(dto.getAuthorizationNumber());
        response.setEffectiveDate(dto.getEffectiveDate());
        response.setExpiryDate(dto.getExpiryDate());
        response.setApprovedUnits(dto.getApprovedUnits());
        response.setNotes(dto.getNotes());
        response.setRejectionReason(dto.getRejectionReason());
        response.setRejectionCode(dto.getRejectionCode());

        responseRepository.save(response);

        // Update request status based on response
        request.setStatus(mapResponseToRequestStatus(dto.getStatus()));
        requestRepository.save(request);

        // Notify provider
        notificationService.notifyProviderStatusChange(request, response);

        log.info("Payer {} responded to request {} with status {}",
                payer.getEmail(), requestId, dto.getStatus());

        return requestService.mapToResponse(request, null, response);
    }

    // ─── Update Request Status ────────────────────────────────

    public AuthorizationRequestDtos.RequestResponse updateStatus(
            UUID requestId, PayerDtos.UpdateStatusRequest dto, User payer) {

        AuthorizationRequest request = requestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Request not found: " + requestId));

        AuthorizationRequest.RequestStatus newStatus = mapResponseToRequestStatus(dto.getStatus());
        request.setStatus(newStatus);
        if (dto.getNotes() != null) request.setNotes(dto.getNotes());
        requestRepository.save(request);

        notificationService.notifyProviderStatusChange(request, null);

        return requestService.mapToResponse(request, null, null);
    }

    // ─── Payer Dashboard Stats ────────────────────────────────

    @Transactional(readOnly = true)
    public java.util.Map<String, Object> getDashboardStats(User payer) {
        UUID orgId = payer.getOrganization() != null ? payer.getOrganization().getId() : null;
        java.util.Map<String, Object> stats = new java.util.HashMap<>();
        if (orgId != null) {
            long pending = requestRepository.countByPayerOrgIdAndStatus(orgId, AuthorizationRequest.RequestStatus.SUBMITTED);
            long approved = requestRepository.countByPayerOrgIdAndStatus(orgId, AuthorizationRequest.RequestStatus.APPROVED);
            long rejected = requestRepository.countByPayerOrgIdAndStatus(orgId, AuthorizationRequest.RequestStatus.REJECTED);
            long needsInfo = requestRepository.countByPayerOrgIdAndStatus(orgId, AuthorizationRequest.RequestStatus.NEEDS_INFO);
            stats.put("pending", pending);
            stats.put("approved", approved);
            stats.put("rejected", rejected);
            stats.put("needsInfo", needsInfo);
            stats.put("total", pending + approved + rejected + needsInfo);
        }
        return stats;
    }

    // ─── Helpers ─────────────────────────────────────────────

    private AuthorizationRequest.RequestStatus mapResponseToRequestStatus(
            AuthorizationResponse.ResponseStatus responseStatus) {
        return switch (responseStatus) {
            case APPROVED, PARTIAL -> AuthorizationRequest.RequestStatus.APPROVED;
            case REJECTED -> AuthorizationRequest.RequestStatus.REJECTED;
            case NEEDS_INFO -> AuthorizationRequest.RequestStatus.NEEDS_INFO;
            default -> AuthorizationRequest.RequestStatus.SUBMITTED;
        };
    }
}
