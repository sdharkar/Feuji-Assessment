-- ============================================================
-- SyncCare Database Schema – V1 Initial Migration
-- PostgreSQL 15 | Flyway Migration
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- ORGANIZATIONS
-- ============================================================
CREATE TABLE organizations (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name        VARCHAR(255) NOT NULL,
    npi         VARCHAR(20) UNIQUE,
    type        VARCHAR(30) NOT NULL CHECK (type IN ('PROVIDER_ORG', 'PAYER_ORG', 'ADMIN_ORG')),
    contact_email VARCHAR(255),
    phone       VARCHAR(20),
    address     TEXT,
    active      BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_organizations_type ON organizations(type);
CREATE INDEX idx_organizations_npi ON organizations(npi);

-- ============================================================
-- USERS
-- ============================================================
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    first_name      VARCHAR(100) NOT NULL,
    last_name       VARCHAR(100) NOT NULL,
    role            VARCHAR(20) NOT NULL CHECK (role IN ('PROVIDER', 'PAYER', 'ADMIN')),
    org_id          UUID REFERENCES organizations(id) ON DELETE SET NULL,
    npi             VARCHAR(20),
    active          BOOLEAN NOT NULL DEFAULT TRUE,
    email_verified  BOOLEAN NOT NULL DEFAULT FALSE,
    last_login_at   TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_org_id ON users(org_id);

-- ============================================================
-- AUTHORIZATION REQUESTS
-- ============================================================
CREATE TABLE authorization_requests (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_number  VARCHAR(50) UNIQUE NOT NULL DEFAULT 'REQ-' || UPPER(SUBSTR(uuid_generate_v4()::TEXT, 1, 8)),
    provider_id     UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    provider_org_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
    payer_org_id    UUID REFERENCES organizations(id) ON DELETE SET NULL,
    status          VARCHAR(30) NOT NULL DEFAULT 'DRAFT'
                    CHECK (status IN ('DRAFT', 'PENDING_AI_REVIEW', 'AI_REVIEWED', 'SUBMITTED', 'APPROVED', 'REJECTED', 'NEEDS_INFO', 'CANCELLED')),
    priority        VARCHAR(20) NOT NULL DEFAULT 'ROUTINE'
                    CHECK (priority IN ('STAT', 'URGENT', 'ROUTINE', 'ELECTIVE')),
    service_type    VARCHAR(100),
    icd_codes       TEXT[],
    cpt_codes       TEXT[],
    -- FHIR resource stored as JSONB for flexibility & FHIR compliance
    fhir_resource   JSONB NOT NULL,
    fhir_resource_id VARCHAR(100),
    patient_name    VARCHAR(255),
    patient_dob     DATE,
    patient_member_id VARCHAR(100),
    notes           TEXT,
    submitted_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_auth_requests_provider ON authorization_requests(provider_id);
CREATE INDEX idx_auth_requests_status ON authorization_requests(status);
CREATE INDEX idx_auth_requests_payer_org ON authorization_requests(payer_org_id);
CREATE INDEX idx_auth_requests_created ON authorization_requests(created_at DESC);
CREATE INDEX idx_auth_requests_fhir ON authorization_requests USING GIN(fhir_resource);

-- ============================================================
-- AUTHORIZATION RESPONSES
-- ============================================================
CREATE TABLE authorization_responses (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id      UUID NOT NULL REFERENCES authorization_requests(id) ON DELETE CASCADE,
    payer_id        UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    payer_org_id    UUID REFERENCES organizations(id) ON DELETE SET NULL,
    status          VARCHAR(30) NOT NULL
                    CHECK (status IN ('APPROVED', 'REJECTED', 'PARTIAL', 'NEEDS_INFO', 'PENDING')),
    authorization_number VARCHAR(100),
    effective_date  DATE,
    expiry_date     DATE,
    approved_units  INTEGER,
    notes           TEXT,
    rejection_reason VARCHAR(500),
    rejection_code  VARCHAR(50),
    -- FHIR CoverageEligibilityResponse stored as JSONB
    fhir_resource   JSONB NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_auth_responses_request ON authorization_responses(request_id);
CREATE INDEX idx_auth_responses_payer ON authorization_responses(payer_id);
CREATE INDEX idx_auth_responses_status ON authorization_responses(status);

-- ============================================================
-- AI REVIEWS
-- ============================================================
CREATE TABLE ai_reviews (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id          UUID NOT NULL REFERENCES authorization_requests(id) ON DELETE CASCADE,
    compliance_score    INTEGER NOT NULL DEFAULT 0 CHECK (compliance_score BETWEEN 0 AND 100),
    overall_assessment  TEXT,
    -- Array of suggestion objects: [{field, message, severity, code}]
    suggestions         JSONB NOT NULL DEFAULT '[]',
    rule_violations     JSONB NOT NULL DEFAULT '[]',
    llm_model_used      VARCHAR(100),
    processing_time_ms  INTEGER,
    ai_provider         VARCHAR(50) CHECK (ai_provider IN ('OPENAI', 'OLLAMA', 'RULE_ENGINE')),
    status              VARCHAR(20) NOT NULL DEFAULT 'PENDING'
                        CHECK (status IN ('PENDING', 'COMPLETED', 'FAILED')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ai_reviews_request ON ai_reviews(request_id);
CREATE INDEX idx_ai_reviews_score ON ai_reviews(compliance_score);
CREATE INDEX idx_ai_reviews_suggestions ON ai_reviews USING GIN(suggestions);

-- ============================================================
-- NOTIFICATIONS
-- ============================================================
CREATE TABLE notifications (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type        VARCHAR(50) NOT NULL
                CHECK (type IN ('NEW_REQUEST', 'STATUS_CHANGE', 'NEW_RESPONSE', 'AI_REVIEW_COMPLETE',
                                'NEEDS_INFO', 'REMINDER', 'SYSTEM')),
    title       VARCHAR(255) NOT NULL,
    message     TEXT NOT NULL,
    is_read     BOOLEAN NOT NULL DEFAULT FALSE,
    -- Extra context data (request_id, response_id, etc.)
    payload     JSONB DEFAULT '{}',
    channel     VARCHAR(20) DEFAULT 'IN_APP'
                CHECK (channel IN ('IN_APP', 'EMAIL', 'SMS', 'WEBSOCKET')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    read_at     TIMESTAMPTZ
);

CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_unread ON notifications(user_id, is_read) WHERE is_read = FALSE;
CREATE INDEX idx_notifications_created ON notifications(created_at DESC);

-- ============================================================
-- AUDIT LOGS
-- ============================================================
CREATE TABLE audit_logs (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    action      VARCHAR(100) NOT NULL,
    entity_type VARCHAR(100),
    entity_id   UUID,
    old_value   JSONB,
    new_value   JSONB,
    ip_address  VARCHAR(45),
    user_agent  TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);

-- ============================================================
-- REFRESH TOKENS
-- ============================================================
CREATE TABLE refresh_tokens (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token       VARCHAR(500) NOT NULL UNIQUE,
    expires_at  TIMESTAMPTZ NOT NULL,
    revoked     BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_refresh_tokens_user ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_token ON refresh_tokens(token);

-- ============================================================
-- TRIGGER: auto-update updated_at columns
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_organizations_updated_at
    BEFORE UPDATE ON organizations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_auth_requests_updated_at
    BEFORE UPDATE ON authorization_requests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_auth_responses_updated_at
    BEFORE UPDATE ON authorization_responses
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- SEED DATA – Default organizations and admin user
-- password: Admin@123 (BCrypt)
-- ============================================================
INSERT INTO organizations (id, name, npi, type, contact_email) VALUES
    ('00000000-0000-0000-0000-000000000001', 'SyncCare Admin', NULL, 'ADMIN_ORG', 'admin@synccare.com'),
    ('00000000-0000-0000-0000-000000000002', 'City General Hospital', '1234567890', 'PROVIDER_ORG', 'admin@citygeneral.com'),
    ('00000000-0000-0000-0000-000000000003', 'BlueCross Health Insurance', '0987654321', 'PAYER_ORG', 'auth@bluecross.com');

INSERT INTO users (id, email, password_hash, first_name, last_name, role, org_id, active, email_verified) VALUES
    ('00000000-0000-0000-0001-000000000001',
     'admin@synccare.com',
     '$2a$12$B2TslMOt6pkeMZsL.NqOFOTQ6rt.C6BaAluu7VL5u9ZJanJD1tLBC',
     'System', 'Admin', 'ADMIN',
     '00000000-0000-0000-0000-000000000001', TRUE, TRUE),

    ('00000000-0000-0000-0001-000000000002',
     'provider@citygeneral.com',
     '$2a$12$B2TslMOt6pkeMZsL.NqOFOTQ6rt.C6BaAluu7VL5u9ZJanJD1tLBC',
     'Dr. Sarah', 'Johnson', 'PROVIDER',
     '00000000-0000-0000-0000-000000000002', TRUE, TRUE),

    ('00000000-0000-0000-0001-000000000003',
     'payer@bluecross.com',
     '$2a$12$B2TslMOt6pkeMZsL.NqOFOTQ6rt.C6BaAluu7VL5u9ZJanJD1tLBC',
     'Michael', 'Chen', 'PAYER',
     '00000000-0000-0000-0000-000000000003', TRUE, TRUE);
