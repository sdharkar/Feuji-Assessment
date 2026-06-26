-- Correct demo login hashes for existing local databases.
-- Password for every account: Admin@123

UPDATE users
SET password_hash = '$2a$12$B2TslMOt6pkeMZsL.NqOFOTQ6rt.C6BaAluu7VL5u9ZJanJD1tLBC',
    active = TRUE,
    email_verified = TRUE,
    updated_at = NOW()
WHERE email IN (
    'admin@synccare.com',
    'provider@citygeneral.com',
    'payer@bluecross.com'
);
