package com.synccare.auth.service;

import com.synccare.auth.dto.AuthDtos;
import com.synccare.auth.entity.Organization;
import com.synccare.auth.entity.RefreshToken;
import com.synccare.auth.entity.User;
import com.synccare.auth.repository.OrganizationRepository;
import com.synccare.auth.repository.RefreshTokenRepository;
import com.synccare.auth.repository.UserRepository;
import com.synccare.auth.security.JwtTokenProvider;
import com.synccare.shared.exception.BadRequestException;
import com.synccare.shared.exception.ResourceNotFoundException;
import com.synccare.shared.exception.UnauthorizedException;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
@Transactional
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final OrganizationRepository organizationRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final JwtTokenProvider jwtTokenProvider;
    private final AuthenticationManager authenticationManager;
    private final PasswordEncoder passwordEncoder;

    public AuthService(UserRepository userRepository, OrganizationRepository organizationRepository,
                       RefreshTokenRepository refreshTokenRepository, JwtTokenProvider jwtTokenProvider,
                       AuthenticationManager authenticationManager, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.organizationRepository = organizationRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.jwtTokenProvider = jwtTokenProvider;
        this.authenticationManager = authenticationManager;
        this.passwordEncoder = passwordEncoder;
    }

    @Value("${synccare.jwt.expiration-ms}")
    private long accessTokenExpiry;

    @Value("${synccare.jwt.refresh-expiration-ms}")
    private long refreshTokenExpiry;

    // ─── Login ───────────────────────────────────────────────

    public AuthDtos.TokenResponse login(AuthDtos.LoginRequest request) {
        try {
            Authentication auth = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
            );
            User user = (User) auth.getPrincipal();
            user.setLastLoginAt(Instant.now());
            userRepository.save(user);

            return buildTokenResponse(user);
        } catch (AuthenticationException e) {
            throw new UnauthorizedException("Invalid email or password");
        }
    }

    // ─── Register ────────────────────────────────────────────

    public AuthDtos.UserResponse register(AuthDtos.RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BadRequestException("Email already registered: " + request.getEmail());
        }

        Organization org = null;
        if (request.getOrganizationId() != null) {
            org = organizationRepository.findById(request.getOrganizationId())
                    .orElseThrow(() -> new ResourceNotFoundException("Organization not found"));
        }

        User user = new User();
        user.setEmail(request.getEmail());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setRole(request.getRole());
        user.setOrganization(org);
        user.setNpi(request.getNpi());
        user.setActive(true);
        user.setEmailVerified(false);

        user = userRepository.save(user);
        log.info("New user registered: {} with role {}", user.getEmail(), user.getRole());
        return mapToUserResponse(user);
    }

    // ─── Refresh Token ───────────────────────────────────────

    public AuthDtos.TokenResponse refreshToken(String refreshTokenValue) {
        RefreshToken storedToken = refreshTokenRepository.findByToken(refreshTokenValue)
                .orElseThrow(() -> new UnauthorizedException("Refresh token not found"));

        if (storedToken.isRevoked()) {
            throw new UnauthorizedException("Refresh token has been revoked");
        }
        if (storedToken.getExpiresAt().isBefore(Instant.now())) {
            throw new UnauthorizedException("Refresh token has expired");
        }

        // Rotate refresh token
        storedToken.setRevoked(true);
        refreshTokenRepository.save(storedToken);

        return buildTokenResponse(storedToken.getUser());
    }

    // ─── Helpers ─────────────────────────────────────────────

    private AuthDtos.TokenResponse buildTokenResponse(User user) {
        UUID orgId = user.getOrganization() != null ? user.getOrganization().getId() : null;
        String accessToken = jwtTokenProvider.generateToken(user, user.getId(), user.getRole().name(), orgId);

        // Generate & save refresh token
        String refreshTokenValue = UUID.randomUUID().toString();
        RefreshToken refreshToken = new RefreshToken();
        refreshToken.setUser(user);
        refreshToken.setToken(refreshTokenValue);
        refreshToken.setExpiresAt(Instant.now().plusMillis(refreshTokenExpiry));
        refreshToken.setRevoked(false);
        refreshTokenRepository.save(refreshToken);

        AuthDtos.TokenResponse response = new AuthDtos.TokenResponse();
        response.setAccessToken(accessToken);
        response.setRefreshToken(refreshTokenValue);
        response.setExpiresIn(accessTokenExpiry / 1000);
        response.setUser(mapToUserResponse(user));
        return response;
    }

    public AuthDtos.UserResponse mapToUserResponse(User user) {
        AuthDtos.UserResponse dto = new AuthDtos.UserResponse();
        dto.setId(user.getId());
        dto.setEmail(user.getEmail());
        dto.setFirstName(user.getFirstName());
        dto.setLastName(user.getLastName());
        dto.setFullName(user.getFullName());
        dto.setRole(user.getRole());
        dto.setNpi(user.getNpi());
        if (user.getOrganization() != null) {
            dto.setOrganizationId(user.getOrganization().getId());
            dto.setOrganizationName(user.getOrganization().getName());
        }
        return dto;
    }
}
