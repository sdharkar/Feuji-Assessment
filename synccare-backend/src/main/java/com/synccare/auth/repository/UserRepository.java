package com.synccare.auth.repository;

import com.synccare.auth.entity.User;
import com.synccare.auth.entity.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.repository.query.Param;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    List<User> findByRole(UserRole role);

    @Query("SELECT u FROM User u WHERE u.organization.id = :orgId AND u.active = true")
    List<User> findActiveUsersByOrganization(@Param("orgId") UUID orgId);

    List<User> findByOrganizationIdAndRole(UUID orgId, UserRole role);
}
