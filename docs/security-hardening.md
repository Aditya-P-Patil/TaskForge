# TaskForge — Security and Production Hardening

## 1. Overview

TaskForge implements multiple layers of security and
operational protection across its HTTP API, authentication
system, database, Redis infrastructure and background workers.

## 2. Environment Configuration

- Environment variables are validated during startup.
- JWT access secrets must contain at least 64 characters.
- Production frontend origins must use HTTPS.
- Production access tokens must expire within 900 seconds.
- Production environments require Redis-backed rate limiting.
- Reverse proxy trust is disabled by default.
- Trusted proxy IP addresses must be explicitly configured.

## 3. HTTP Security

- Helmet security middleware.
- Explicit CORS origin configuration.
- X-Powered-By header disabled.
- JSON request body limit of 100 KB.
- Exact Origin validation for state-changing authentication
  requests.
- Authentication responses use no-store caching policies.

### HTTP Server Limits

| Configuration | Value |
| --- | --- |
| Request timeout | 30 seconds |
| Headers timeout | 10 seconds |
| Keep-alive timeout | 5 seconds |
| Connection checking interval | 1 second |
| Maximum header size | 16 KB |

## 4. Authentication and Session Security

- bcrypt password hashing.
- Short-lived JWT access tokens.
- Explicit JWT signing algorithm, issuer and audience validation.
- Access tokens stored in frontend memory.
- HTTP-only refresh token cookies.
- Secure refresh cookies in production.
- SameSite=Lax cookie policy.
- SHA-256 refresh token hashing.
- Atomic refresh token rotation.
- Refresh token family preservation.
- Concurrent refresh token rotation protection.
- Individual session revocation.
- Logout-all refresh session revocation.
- Workspace-level role-based authorization.

Already-issued access tokens may remain valid until
expiration following refresh session revocation.

## 5. Distributed Rate Limiting

The application supports memory-based rate limiting
during development and Redis-backed shared quotas.

Production requires Redis-backed rate limiting.

| Rate Limiter | Maximum Requests | Window |
| --- | --- | --- |
| General API | 300 | 15 minutes |
| Authentication | 20 | 15 minutes |

Redis-backed rate limiting fails closed when its
required storage is unavailable.

## 6. Structured Logging

The HTTP server and background worker use structured
JSON logging.

Operational logs include:

- Timestamp
- Process ID
- Service name
- Event name
- Log level
- HTTP request ID where applicable
- Request duration and response status
- Background job identifiers and attempt counts

Sensitive authentication credentials and complete
job results are not intentionally included in these logs.

## 7. Health Monitoring

| Endpoint | Purpose |
| --- | --- |
| GET /health/live | Process liveness |
| GET /health/ready | Application readiness |
| GET /api/health/db | PostgreSQL diagnostics |
| GET /api/health/redis | Redis diagnostics |

Readiness checks cover PostgreSQL and required Redis
services, including the distributed Socket.IO adapter
when enabled.

The optional Redis cache can fall back to PostgreSQL.

## 8. Graceful Shutdown

The HTTP server and BullMQ worker implement graceful
shutdown handlers.

The HTTP server uses a 10-second shutdown deadline.

The background worker uses a 15-second shutdown deadline.

Required distributed Socket.IO adapter failures trigger
server termination to avoid incomplete distributed operation.

## 9. Automated Verification

From the project root:

```bash
npm run verify
```

This runs:

1. Frontend linting.
2. Backend automated tests.
3. Frontend production build.
4. Backend production build.

Local infrastructure diagnostics:

```bash
npm run infra:check --prefix server
npm run session:check --prefix server
```

Run diagnostics only against local development or test
infrastructure.

## 10. Compiled Application Execution

Build the project:

```bash
npm run build
```

Start the compiled backend:

```bash
npm start --prefix server
```

Start the compiled background worker independently:

```bash
npm run jobs:start --prefix server
```

## 11. Deployment Requirements

Before public deployment:

- Configure HTTPS.
- Use a compatible same-site frontend and API arrangement.
- Configure the correct trusted reverse proxy IP.
- Secure PostgreSQL and Redis network access.
- Keep credentials outside version control.
- Apply database migrations safely.
- Configure process supervision and restart policies.
- Configure database backups and recovery procedures.
- Review dependency vulnerability reports.
- Verify health probes and application functionality
  in the deployment environment.

## 12. Security Limitations

These controls improve application security but do not
guarantee protection against all vulnerabilities.

Production infrastructure configuration, ongoing dependency
maintenance, monitoring and additional security testing
remain necessary.

## 13. Dependency Security Remediation

The backend dependency audit identified four high-severity
findings originating from Prisma transitive dependencies.

The following security advisories were addressed:

- GHSA-7589-6fvf-x4pw: Effect ReDoS.
- GHSA-f763-mv98-7rv9: mysql2 SQL injection.

Targeted npm dependency overrides were applied:

- effect: 3.22.1
- mysql2: 3.25.0

The existing Prisma 7 implementation was retained to
avoid unnecessary breaking changes.

The overrides are temporary and should be reassessed
when compatible upstream Prisma releases include
the patched dependencies.

Dependency security audits and regression tests passed
following remediation.