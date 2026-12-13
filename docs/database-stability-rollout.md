# Database stability rollout

Back up the existing Supabase database before enabling migrations. Test against a restored copy first. The legacy startup schema script contains historical destructive statements and is disabled by default. Do not enable LEGACY_SCHEMA_INIT on production. Hibernate update remains enabled during transition; full schema baseline and validation are separate work.

The new Flyway location contains only additive authentication schema changes. Flyway is opt-in (FLYWAY_ENABLED=true). For an existing nonempty database without Flyway history, explicitly baseline at version 0 after reviewing the schema, then migrate. Do not enable automatic baseline or clean. Existing roles and records are not changed. Fresh installations still need a validated full academic schema/bootstrap.

Set AUTH_REQUIRE_CONFIG=true in production after confirming BREVO_API_KEY, AUTH_MAIL_FROM and AUTH_OTP_PEPPER (at least 32 characters). Never commit credentials. DB_POOL_MAX and DB_POOL_TIMEOUT_MS are optional tuning parameters.

OTP delivery still runs synchronously within a transaction. Moving it to an outbox requires a durable delivery/retry design and integration testing.
