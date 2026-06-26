package com.synccare.provider.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.synccare.ai.entity.AiReview;
import com.synccare.ai.repository.AiReviewRepository;
import com.synccare.ai.service.AiCopilotService;
import com.synccare.auth.entity.Organization;
import com.synccare.auth.entity.User;
import com.synccare.auth.repository.OrganizationRepository;
import com.synccare.fhir.service.FhirValidationService;
import com.synccare.notification.service.NotificationService;
import com.synccare.payer.entity.AuthorizationResponse;
import com.synccare.payer.repository.AuthorizationResponseRepository;
import com.synccare.provider.dto.AuthorizationRequestDtos;
import com.synccare.provider.entity.AuthorizationRequest;
import com.synccare.provider.repository.AuthorizationRequestRepository;
import com.synccare.shared.exception.BadRequestException;
import com.synccare.shared.exception.ResourceNotFoundException;
import com.synccare.shared.exception.UnauthorizedException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
@Transactional
public class AuthorizationRequestService {

    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(AuthorizationRequestService.class);

    private final AuthorizationRequestRepository requestRepository;
    private final AuthorizationResponseRepository responseRepository;
    private final AiReviewRepository aiReviewRepository;
    private final OrganizationRepository organizationRepository;
    private final FhirValidationService fhirValidationService;
    private final AiCopilotService aiCopilotService;
    private final NotificationService notificationService;
    private final ObjectMapper objectMapper;

    @Autowired
    public AuthorizationRequestService(
            AuthorizationRequestRepository requestRepository,
            AuthorizationResponseRepository responseRepository,
            AiReviewRepository aiReviewRepository,
            OrganizationRepository organizationRepository,
            FhirValidationService fhirValidationService,
            AiCopilotService aiCopilotService,
            NotificationService notificationService,
            ObjectMapper objectMapper) {
        this.requestRepository = requestRepository;
        this.responseRepository = responseRepository;
        this.aiReviewRepository = aiReviewRepository;
        this.organizationRepository = organizationRepository;
        this.fhirValidationService = fhirValidationService;
        this.aiCopilotService = aiCopilotService;
        this.notificationService = notificationService;
        this.objectMapper = objectMapper;
    }

    // ─── Create Draft Request ─────────────────────────────────

    public AuthorizationRequestDtos.RequestResponse createRequest(
            AuthorizationRequestDtos.CreateRequest dto, User provider) {

        // Validate FHIR JSON (throws FhirValidationException on failure)
        fhirValidationService.validateAndParseRequest(dto.getFhirResource());

        Organization payerOrg = organizationRepository.findById(dto.getPayerOrgId())
                .orElseThrow(() -> new ResourceNotFoundException("Payer organization not found"));

        AuthorizationRequest request = new AuthorizationRequest();
        request.setProvider(provider);
        request.setProviderOrg(provider.getOrganization());
        request.setPayerOrg(payerOrg);
        request.setFhirResource(dto.getFhirResource());
        request.setPriority(dto.getPriority() != null ? dto.getPriority() : AuthorizationRequest.RequestPriority.ROUTINE);
        request.setServiceType(dto.getServiceType());
        request.setPatientName(dto.getPatientName());
        request.setPatientDob(dto.getPatientDob());
        request.setPatientMemberId(dto.getPatientMemberId());
        request.setIcdCodes(dto.getIcdCodes());
        request.setCptCodes(dto.getCptCodes());
        request.setNotes(dto.getNotes());
        request.setStatus(AuthorizationRequest.RequestStatus.PENDING_AI_REVIEW);

        request = requestRepository.save(request);

        // Trigger async AI review
        aiCopilotService.triggerReview(request);

        log.info("Authorization request created: {} by provider: {}", request.getRequestNumber(), provider.getEmail());
        return mapToResponse(request, null, null);
    }

    // ─── Submit Request to Payer ──────────────────────────────

    public AuthorizationRequestDtos.RequestResponse submitRequest(UUID requestId, User provider) {
        AuthorizationRequest request = getRequestForProvider(requestId, provider);

        if (request.getStatus() == AuthorizationRequest.RequestStatus.SUBMITTED) {
            throw new BadRequestException("Request is already submitted");
        }
        if (request.getStatus() == AuthorizationRequest.RequestStatus.CANCELLED) {
            throw new BadRequestException("Cannot submit a cancelled request");
        }

        request.setStatus(AuthorizationRequest.RequestStatus.SUBMITTED);
        request.setSubmittedAt(Instant.now());
        request = requestRepository.save(request);

        // Notify payers in the target organization
        notificationService.notifyPayersNewRequest(request);

        return mapToResponse(request,
                aiReviewRepository.findTopByRequestIdOrderByCreatedAtDesc(requestId).orElse(null),
                null);
    }

    // ─── Get Provider Requests ────────────────────────────────

    @Transactional(readOnly = true)
    public Page<AuthorizationRequestDtos.RequestResponse> getProviderRequests(
            User provider, AuthorizationRequest.RequestStatus status, Pageable pageable) {

        Page<AuthorizationRequest> requests = status != null
                ? requestRepository.findByProviderIdAndStatus(provider.getId(), status, pageable)
                : requestRepository.findByProviderId(provider.getId(), pageable);

        return requests.map(r -> mapToResponse(r, null, null));
    }

    // ─── Get Request Detail ───────────────────────────────────

    @Transactional(readOnly = true)
    public AuthorizationRequestDtos.RequestResponse getRequestDetail(UUID requestId, User provider) {
        AuthorizationRequest request = getRequestForProvider(requestId, provider);
        AiReview aiReview = aiReviewRepository.findTopByRequestIdOrderByCreatedAtDesc(requestId).orElse(null);
        AuthorizationResponse response = responseRepository.findByRequestId(requestId).orElse(null);
        return mapToResponse(request, aiReview, response);
    }

    // ─── Quick AI Review ──────────────────────────────────────

    public Map<String, Object> quickAiReview(String fhirJson) {
        return aiCopilotService.quickReview(fhirJson);
    }

    // ─── Dashboard Stats ──────────────────────────────────────

    @Transactional(readOnly = true)
    public Map<String, Object> getDashboardStats(UUID providerId) {
        Map<String, Object> stats = new java.util.HashMap<>();
        stats.put("draft", requestRepository.countByProviderIdAndStatus(providerId, AuthorizationRequest.RequestStatus.DRAFT));
        stats.put("pendingAi", requestRepository.countByProviderIdAndStatus(providerId, AuthorizationRequest.RequestStatus.PENDING_AI_REVIEW));
        stats.put("submitted", requestRepository.countByProviderIdAndStatus(providerId, AuthorizationRequest.RequestStatus.SUBMITTED));
        stats.put("approved", requestRepository.countByProviderIdAndStatus(providerId, AuthorizationRequest.RequestStatus.APPROVED));
        stats.put("rejected", requestRepository.countByProviderIdAndStatus(providerId, AuthorizationRequest.RequestStatus.REJECTED));
        stats.put("needsInfo", requestRepository.countByProviderIdAndStatus(providerId, AuthorizationRequest.RequestStatus.NEEDS_INFO));
        return stats;
    }

    // ─── Private Helpers ─────────────────────────────────────

    private AuthorizationRequest getRequestForProvider(UUID requestId, User provider) {
        AuthorizationRequest request = requestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Authorization request not found: " + requestId));
        if (!request.getProvider().getId().equals(provider.getId())) {
            throw new UnauthorizedException("You are not authorized to access this request");
        }
        return request;
    }

    public AuthorizationRequestDtos.RequestResponse mapToResponse(
            AuthorizationRequest r, AiReview aiReview, AuthorizationResponse payerResponse) {

        AuthorizationRequestDtos.RequestResponse dto = new AuthorizationRequestDtos.RequestResponse();
        dto.setId(r.getId());
        dto.setRequestNumber(r.getRequestNumber());
        dto.setStatus(r.getStatus().name());
        dto.setPriority(r.getPriority().name());
        dto.setServiceType(r.getServiceType());
        dto.setPatientName(r.getPatientName());
        dto.setPatientDob(r.getPatientDob());
        dto.setPatientMemberId(r.getPatientMemberId());
        dto.setIcdCodes(r.getIcdCodes());
        dto.setCptCodes(r.getCptCodes());
        dto.setFhirResource(r.getFhirResource());
        dto.setNotes(r.getNotes());
        dto.setProviderId(r.getProvider().getId());
        dto.setProviderName(r.getProvider().getFullName());
        if (r.getProviderOrg() != null) {
            dto.setProviderOrgId(r.getProviderOrg().getId());
            dto.setProviderOrgName(r.getProviderOrg().getName());
        }
        if (r.getPayerOrg() != null) {
            dto.setPayerOrgId(r.getPayerOrg().getId());
            dto.setPayerOrgName(r.getPayerOrg().getName());
        }
        dto.setSubmittedAt(r.getSubmittedAt());
        dto.setCreatedAt(r.getCreatedAt());
        dto.setUpdatedAt(r.getUpdatedAt());

        if (aiReview != null) {
            AuthorizationRequestDtos.AiReviewSummary aiDto = new AuthorizationRequestDtos.AiReviewSummary();
            aiDto.setId(aiReview.getId());
            aiDto.setComplianceScore(aiReview.getComplianceScore());
            aiDto.setOverallAssessment(aiReview.getOverallAssessment());
            aiDto.setStatus(aiReview.getStatus().name());
            aiDto.setCreatedAt(aiReview.getCreatedAt());
            try {
                aiDto.setSuggestions(objectMapper.readValue(aiReview.getSuggestions(),
                        new TypeReference<Object>() {}));
            } catch (Exception e) {
                aiDto.setSuggestions(aiReview.getSuggestions());
            }
            dto.setAiReview(aiDto);
        }

        if (payerResponse != null) {
            AuthorizationRequestDtos.PayerResponseSummary respDto =
                    new AuthorizationRequestDtos.PayerResponseSummary();
            respDto.setId(payerResponse.getId());
            respDto.setStatus(payerResponse.getStatus().name());
            respDto.setAuthorizationNumber(payerResponse.getAuthorizationNumber());
            respDto.setEffectiveDate(payerResponse.getEffectiveDate());
            respDto.setExpiryDate(payerResponse.getExpiryDate());
            respDto.setRejectionReason(payerResponse.getRejectionReason());
            respDto.setCreatedAt(payerResponse.getCreatedAt());
            dto.setPayerResponse(respDto);
        }

        return dto;
    }
}
