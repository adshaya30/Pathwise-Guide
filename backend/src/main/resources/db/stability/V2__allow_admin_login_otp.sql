-- Keep the database check in sync with AuthChallenge.Purpose on existing installations.
ALTER TABLE public.auth_challenges
    DROP CONSTRAINT IF EXISTS auth_challenges_purpose_check,
    ADD CONSTRAINT auth_challenges_purpose_check
        CHECK (purpose IN ('EMAIL_VERIFICATION', 'PASSWORD_RESET', 'ADMIN_LOGIN'));
