package com.synccare.auth.entity;

import com.synccare.shared.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "organizations")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Organization extends BaseEntity {

    @Column(nullable = false)
    private String name;

    @Column(unique = true)
    private String npi;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private OrgType type;

    private String contactEmail;
    private String phone;
    private String address;

    @Column(nullable = false)
    @Builder.Default
    private boolean active = true;

    public enum OrgType {
        PROVIDER_ORG, PAYER_ORG, ADMIN_ORG
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }
}
