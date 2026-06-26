package com.synccare.payer.controller;

import com.synccare.auth.entity.User;
import com.synccare.payer.dto.PayerDtos;
import com.synccare.payer.service.PayerReviewService;
import com.synccare.provider.dto.AuthorizationRequestDtos;
import com.synccare.shared.dto.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/payer")

@Tag(name = "Payer", description = "Payer authorization review and response APIs")
@SecurityRequirement(name = "bearerAuth")
public class PayerReviewController {

    private final PayerReviewService payerReviewService;

    public PayerReviewController(PayerReviewService payerReviewService) {
        this.payerReviewService = payerReviewService;
    }

    @GetMapping("/requests")
    @Operation(summary = "List submitted authorization requests for this payer")
    public ResponseEntity<ApiResponse<Page<AuthorizationRequestDtos.RequestResponse>>> getRequests(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal User payer) {

        Page<AuthorizationRequestDtos.RequestResponse> requests = payerReviewService.getPayerRequests(
                payer, PageRequest.of(page, size, Sort.by("submittedAt").descending()));

        return ResponseEntity.ok(ApiResponse.success(requests));
    }

    @GetMapping("/requests/{id}")
    @Operation(summary = "Get full authorization request detail for review")
    public ResponseEntity<ApiResponse<AuthorizationRequestDtos.RequestResponse>> getRequest(
            @PathVariable UUID id,
            @AuthenticationPrincipal User payer) {

        // Payers can view any submitted request (access controlled by org assignment)
        AuthorizationRequestDtos.RequestResponse response =
                payerReviewService.getRequestById(id, payer);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PostMapping("/requests/{id}/respond")
    @Operation(summary = "Submit a FHIR CoverageEligibilityResponse to an authorization request")
    public ResponseEntity<ApiResponse<AuthorizationRequestDtos.RequestResponse>> respond(
            @PathVariable UUID id,
            @Valid @RequestBody PayerDtos.CreateResponseRequest dto,
            @AuthenticationPrincipal User payer) {

        AuthorizationRequestDtos.RequestResponse response =
                payerReviewService.respondToRequest(id, dto, payer);
        return ResponseEntity.ok(ApiResponse.success("Response submitted successfully", response));
    }

    @PutMapping("/requests/{id}/status")
    @Operation(summary = "Update authorization request status (NEEDS_INFO, etc.)")
    public ResponseEntity<ApiResponse<AuthorizationRequestDtos.RequestResponse>> updateStatus(
            @PathVariable UUID id,
            @Valid @RequestBody PayerDtos.UpdateStatusRequest dto,
            @AuthenticationPrincipal User payer) {

        AuthorizationRequestDtos.RequestResponse response =
                payerReviewService.updateStatus(id, dto, payer);
        return ResponseEntity.ok(ApiResponse.success("Status updated", response));
    }

    @GetMapping("/dashboard/stats")
    @Operation(summary = "Get payer dashboard statistics")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getDashboardStats(
            @AuthenticationPrincipal User payer) {

        Map<String, Object> stats = payerReviewService.getDashboardStats(payer);
        return ResponseEntity.ok(ApiResponse.success(stats));
    }
}
