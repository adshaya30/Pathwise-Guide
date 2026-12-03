# Security release checklist

Do not merge or deploy the authentication branch until the release gates pass.

## Immediate containment
- Restrict access to the current production backend using hosting controls if exposure is unacceptable; CORS alone is not access control.
- Create an encrypted PostgreSQL backup and test restoration in an isolated database.
- Review administrator identities and revoke untrusted roles and sessions. Do not automatically enroll legacy administrators.
- Review and rotate exposed database, storage, SMTP and AI credentials. Never commit secrets.

## Staging
- Use a separate database and SMTP test mailbox; never use real student data.
- Configure the exact frontend origin, HTTPS and session/CSRF behavior. Prefer same-site deployment or a same-origin reverse proxy; cross-site cookies may be blocked.
- Set AUTH_OTP_PEPPER to a securely generated secret, AUTH_MAIL_FROM and SMTP credentials.
- Verify schema migration against a restored database before production.
- Test registration, verification, login, admin email OTP, logout, reset, guest migration, student isolation, all academic and advisor endpoints, and browser session expiration.
- Require successful CI and dependency/security scanning.

## Production
- Confirm backup and rollback procedure, administrator enrollment, secrets rotation, and staging results.
- Deploy compatible frontend and backend versions together.
- Smoke-test health, CORS, public catalog, student login, and administrator authorization.
- Monitor errors and authentication abuse. Do not log passwords, OTPs, session identifiers or student results.

These are release gates, not a record of completed operational actions.
