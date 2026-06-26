package com.synccare.notification.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.synccare.auth.entity.User;
import com.synccare.auth.entity.UserRole;
import com.synccare.auth.repository.UserRepository;
import com.synccare.notification.entity.Notification;
import com.synccare.notification.repository.NotificationRepository;
import com.synccare.payer.entity.AuthorizationResponse;
import com.synccare.provider.entity.AuthorizationRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Central notification service: persists in-app notifications + pushes WebSocket events.
 *
 * WebSocket channels:
 * - /topic/payer/new-requests       → broadcast to all payers (new request submitted)
 * - /user/{email}/queue/updates     → targeted provider update (status change)
 */
@Service
@Transactional
public class NotificationService {

    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(NotificationService.class);

    private final SimpMessagingTemplate messagingTemplate;
    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    @Autowired
    public NotificationService(SimpMessagingTemplate messagingTemplate,
                                NotificationRepository notificationRepository,
                                UserRepository userRepository,
                                ObjectMapper objectMapper) {
        this.messagingTemplate = messagingTemplate;
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.objectMapper = objectMapper;
    }

    // ─── Notify Payers of New Request ────────────────────────

    @Async
    public void notifyPayersNewRequest(AuthorizationRequest request) {
        try {
            List<User> payers = userRepository.findByRole(UserRole.PAYER);

            Map<String, Object> payload = buildRequestPayload(request);
            payload.put("event", "NEW_REQUEST");

            // Save in-app notification for each payer in target org
            payers.stream()
                    .filter(p -> p.getOrganization() != null
                            && request.getPayerOrg() != null
                            && p.getOrganization().getId().equals(request.getPayerOrg().getId()))
                    .forEach(payer -> {
                        Notification notification = new Notification();
                        notification.setUser(payer);
                        notification.setType(Notification.NotificationType.NEW_REQUEST);
                        notification.setTitle("New Authorization Request");
                        notification.setMessage("New authorization request " + request.getRequestNumber()
                                + " submitted by " + request.getProvider().getFullName());
                        notification.setPayload(toJsonSafe(payload));
                        notificationRepository.save(notification);
                    });

            // Broadcast to WebSocket topic (all payer subscribers)
            messagingTemplate.convertAndSend("/topic/payer/new-requests", payload);
            log.info("Notified payers of new request: {}", request.getRequestNumber());

        } catch (Exception e) {
            log.error("Failed to send new request notifications: {}", e.getMessage(), e);
        }
    }

    // ─── Notify Provider of Status Change ────────────────────

    @Async
    public void notifyProviderStatusChange(AuthorizationRequest request,
                                            AuthorizationResponse response) {
        try {
            User provider = request.getProvider();
            String statusMsg = response != null
                    ? "Your request " + request.getRequestNumber() + " has been " + response.getStatus().name()
                    : "Request " + request.getRequestNumber() + " status updated to " + request.getStatus().name();

            Map<String, Object> payload = buildRequestPayload(request);
            payload.put("event", "STATUS_CHANGE");
            payload.put("newStatus", request.getStatus().name());
            if (response != null) {
                payload.put("authorizationNumber", response.getAuthorizationNumber());
                payload.put("rejectionReason", response.getRejectionReason());
            }

            // Persist notification
            Notification notification = new Notification();
            notification.setUser(provider);
            notification.setType(Notification.NotificationType.STATUS_CHANGE);
            notification.setTitle("Request Status Updated");
            notification.setMessage(statusMsg);
            notification.setPayload(toJsonSafe(payload));
            notificationRepository.save(notification);

            // Send to provider's personal queue
            messagingTemplate.convertAndSendToUser(
                    provider.getEmail(),
                    "/queue/updates",
                    payload
            );
            log.info("Notified provider {} of status change for {}", provider.getEmail(), request.getRequestNumber());

        } catch (Exception e) {
            log.error("Failed to send status change notification: {}", e.getMessage(), e);
        }
    }

    // ─── Notify Provider of AI Review Complete ───────────────

    @Async
    public void notifyAiReviewComplete(AuthorizationRequest request, int complianceScore) {
        try {
            User provider = request.getProvider();
            Map<String, Object> payload = new HashMap<>();
            payload.put("event", "AI_REVIEW_COMPLETE");
            payload.put("requestId", request.getId().toString());
            payload.put("requestNumber", request.getRequestNumber());
            payload.put("complianceScore", complianceScore);

            Notification notification = new Notification();
            notification.setUser(provider);
            notification.setType(Notification.NotificationType.AI_REVIEW_COMPLETE);
            notification.setTitle("AI Review Complete");
            notification.setMessage("AI review completed for " + request.getRequestNumber()
                    + ". Compliance score: " + complianceScore + "/100");
            notification.setPayload(toJsonSafe(payload));
            notificationRepository.save(notification);

            messagingTemplate.convertAndSendToUser(
                    provider.getEmail(), "/queue/updates", payload);

        } catch (Exception e) {
            log.error("Failed to send AI review notification: {}", e.getMessage(), e);
        }
    }

    // ─── Helpers ─────────────────────────────────────────────

    private Map<String, Object> buildRequestPayload(AuthorizationRequest request) {
        Map<String, Object> map = new HashMap<>();
        map.put("requestId", request.getId().toString());
        map.put("requestNumber", request.getRequestNumber());
        map.put("status", request.getStatus().name());
        map.put("patientName", request.getPatientName());
        map.put("providerName", request.getProvider().getFullName());
        if (request.getPayerOrg() != null) map.put("payerOrgName", request.getPayerOrg().getName());
        map.put("timestamp", Instant.now().toString());
        return map;
    }

    private String toJsonSafe(Object obj) {
        try {
            return objectMapper.writeValueAsString(obj);
        } catch (Exception e) {
            return "{}";
        }
    }
}
