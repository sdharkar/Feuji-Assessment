package com.synccare.auth.repository;

import com.synccare.auth.entity.Organization;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface OrganizationRepository extends JpaRepository<Organization, UUID> {

    Optional<Organization> findByNpi(String npi);

    List<Organization> findByType(Organization.OrgType type);

    boolean existsByNpi(String npi);
}
