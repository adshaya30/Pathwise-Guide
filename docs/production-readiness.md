# Production readiness checklist

Do not deploy until cumulative CI is green and a staging database restore has passed.

## Release
- Confirm Render and Vercel deployed the same approved main revision.
- Verify backend /api/health and frontend landing page. Health is liveness only.
- Test registration, OTP, login, password reset, admin authorization, session expiry, logout and two-account data isolation using dedicated test accounts.
- Verify public cutoffs and chat without login, protected routes without credentials, and CSRF enforcement.
- Check English, Tamil and Sinhala at mobile, tablet and desktop widths.
- Compare academic recommendations and citations against the official UGC handbook.

## Backup and restore
- Use Supabase backups where available or pg_dump with a secure connection and appropriate direct/session connection endpoint.
- Keep encrypted backups outside the repository; include Storage objects separately.
- Restore into an isolated database and verify counts, constraints, authentication and academic data before enabling Flyway.
- Never run destructive legacy initialization on production.
- Record recovery time and recovery point objectives; test restore periodically.

## Monitoring
- Configure uptime checks for frontend and backend, and alerts for sustained 5xx, latency, database pool saturation, 429s and Gemini/Brevo errors.
- Do not log passwords, OTPs, tokens, API keys or student profile content.
- Review Render logs and Vercel deployment logs after releases.
- Use staging for load tests; never load test shared production without authorization.

## Rollback
- Revert the approved release commit and redeploy both services. Do not blindly reverse database migrations.
- Restore database only with an approved recovery plan.

## Remaining gates
Browser smoke tests are not full authentication E2E. Backend dependency scanning, penetration testing, staging load testing, backup restoration, production alert setup and full migration rollout require verification.
