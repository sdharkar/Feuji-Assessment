-- Demo logins for local testing.
-- Password for every account: Admin@123

INSERT INTO organizations (id, name, npi, type, contact_email, active)
VALUES
    ('00000000-0000-0000-0000-000000000001', 'SyncCare Admin', NULL, 'ADMIN_ORG', 'admin@synccare.com', TRUE),
    ('00000000-0000-0000-0000-000000000002', 'City General Hospital', '1234567890', 'PROVIDER_ORG', 'admin@citygeneral.com', TRUE),
    ('00000000-0000-0000-0000-000000000003', 'BlueCross Health Insurance', '0987654321', 'PAYER_ORG', 'auth@bluecross.com', TRUE)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    npi = EXCLUDED.npi,
    type = EXCLUDED.type,
    contact_email = EXCLUDED.contact_email,
    active = TRUE,
    updated_at = NOW();

INSERT INTO users (id, email, password_hash, first_name, last_name, role, org_id, npi, active, email_verified)
VALUES
     ('00000000-0000-0000-0001-000000000001',
     'admin@synccare.com',
     '$2a$12$B2TslMOt6pkeMZsL.NqOFOTQ6rt.C6BaAluu7VL5u9ZJanJD1tLBC',
     'System', 'Admin', 'ADMIN',
     '00000000-0000-0000-0000-000000000001', NULL, TRUE, TRUE),

     ('00000000-0000-0000-0001-000000000002',
     'provider@citygeneral.com',
     '$2a$12$B2TslMOt6pkeMZsL.NqOFOTQ6rt.C6BaAluu7VL5u9ZJanJD1tLBC',
     'Sarah', 'Johnson', 'PROVIDER',
     '00000000-0000-0000-0000-000000000002', '1234567890', TRUE, TRUE),

     ('00000000-0000-0000-0001-000000000003',
     'payer@bluecross.com',
     '$2a$12$B2TslMOt6pkeMZsL.NqOFOTQ6rt.C6BaAluu7VL5u9ZJanJD1tLBC',
     'Michael', 'Chen', 'PAYER',
     '00000000-0000-0000-0000-000000000003', NULL, TRUE, TRUE)
ON CONFLICT (email) DO UPDATE SET
    password_hash = EXCLUDED.password_hash,
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name,
    role = EXCLUDED.role,
    org_id = EXCLUDED.org_id,
    npi = EXCLUDED.npi,
    active = TRUE,
    email_verified = TRUE,
    updated_at = NOW();
