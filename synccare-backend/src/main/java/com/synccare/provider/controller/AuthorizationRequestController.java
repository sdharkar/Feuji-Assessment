package com.synccare.provider.controller;

import com.synccare.auth.entity.User;
import com.synccare.provider.dto.AuthorizationRequestDtos;
import com.synccare.provider.entity.AuthorizationRequest;
import com.synccare.provider.service.AuthorizationRequestService;
import com.synccare.shared.dto.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/provider")
@Tag(name = "Provider", description = "Provider authorization request management")
@SecurityRequirement(name = "bearerAuth")
public class AuthorizationRequestController {

    private AuthorizationRequestService requestService;

    @Autowired
    public AuthorizationRequestController(AuthorizationRequestService requestService) {
        this.requestService = requestService;
    }

    @PostMapping("/requests")
    @Operation(summary = "Create a new authorization request (triggers AI review)")
    public ResponseEntity<ApiResponse<AuthorizationRequestDtos.RequestResponse>> createRequest(
            @Valid @RequestBody AuthorizationRequestDtos.CreateRequest dto,
            @AuthenticationPrincipal User provider) {

        AuthorizationRequestDtos.RequestResponse response = requestService.createRequest(dto, provider);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Authorization request created. AI review in progress.", response));
    }

    @PostMapping("/requests/{id}/submit")
    @Operation(summary = "Submit an AI-reviewed request to the payer")
    public ResponseEntity<ApiResponse<AuthorizationRequestDtos.RequestResponse>> submitRequest(
            @PathVariable UUID id,
            @AuthenticationPrincipal User provider) {

        AuthorizationRequestDtos.RequestResponse response = requestService.submitRequest(id, provider);
        return ResponseEntity.ok(ApiResponse.success("Request submitted to payer.", response));
    }

    @GetMapping("/requests")
    @Operation(summary = "List provider's authorization requests (paginated)")
    public ResponseEntity<ApiResponse<Page<AuthorizationRequestDtos.RequestResponse>>> getRequests(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String status,
            @AuthenticationPrincipal User provider) {

        AuthorizationRequest.RequestStatus statusEnum = status != null
                ? AuthorizationRequest.RequestStatus.valueOf(status.toUpperCase())
                : null;

        Page<AuthorizationRequestDtos.RequestResponse> requests = requestService.getProviderRequests(
                provider, statusEnum,
                PageRequest.of(page, size, Sort.by("createdAt").descending()));

        return ResponseEntity.ok(ApiResponse.success(requests));
    }

    @GetMapping("/requests/{id}")
    @Operation(summary = "Get full request detail with AI review and payer response")
    public ResponseEntity<ApiResponse<AuthorizationRequestDtos.RequestResponse>> getRequest(
            @PathVariable UUID id,
            @AuthenticationPrincipal User provider) {

        AuthorizationRequestDtos.RequestResponse response = requestService.getRequestDetail(id, provider);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PostMapping("/requests/quick-review")
    @Operation(summary = "Perform quick rule-based AI review before creating request")
    public ResponseEntity<ApiResponse<Map<String, Object>>> quickReview(
            @Valid @RequestBody AuthorizationRequestDtos.QuickReviewRequest dto,
            @AuthenticationPrincipal User provider) {

        Map<String, Object> review = requestService.quickAiReview(dto.getFhirResource());
        return ResponseEntity.ok(ApiResponse.success("Quick review complete", review));
    }

    @GetMapping("/dashboard/stats")
    @Operation(summary = "Get provider dashboard statistics")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getDashboardStats(
            @AuthenticationPrincipal User provider) {

        Map<String, Object> stats = requestService.getDashboardStats(provider.getId());
        return ResponseEntity.ok(ApiResponse.success(stats));
    }
}
