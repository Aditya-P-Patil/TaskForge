# TaskForge Docker Infrastructure

## Overview

TaskForge uses a multi-container architecture managed
through Docker Compose.

The infrastructure separates the frontend, backend,
background processing, database, cache and database
migration responsibilities.

## Architecture

```mermaid
flowchart TD
    Browser[Browser]
    Client[Nginx and React]
    API[Express API and Socket.IO]
    Worker[BullMQ Worker]
    DB[(PostgreSQL)]
    Redis[(Redis)]
    Migration[Prisma Migration Service]

    Browser -->|HTTP 8081| Client
    Client -->|REST and WebSockets| API
    API --> DB
    API --> Redis
    Redis <--> Worker
    Worker --> DB
    Migration --> DB
```

## Services

| Service | Responsibility |
|---------|----------------|
| client | React production build and Nginx reverse proxy |
| api | Express REST API and Socket.IO server |
| worker | BullMQ background job processing |
| postgres | Persistent PostgreSQL database |
| redis | Caching, rate limiting, messaging and job queues |
| migrate | One-time Prisma schema migration |

## Prerequisites

- Git
- Docker Engine or Docker Desktop
- Docker Compose V2
- Node.js 24
- npm 11.19.0 for local verification

## Environment Configuration

The root `.env.docker.example` file documents the
environment variables required by Docker Compose.

Create `.env.docker` in the project root.

The following command generates cryptographically random
credentials for a new local Docker environment:

```bash
node -e "const fs=require('node:fs'); const crypto=require('node:crypto'); const keys=['POSTGRES_PASSWORD','REDIS_PASSWORD','JWT_ACCESS_SECRET']; fs.writeFileSync('.env.docker',keys.map(k=>k+'='+crypto.randomBytes(32).toString('hex')).join('\n')+'\n',{flag:'wx'});"
```

The command refuses to overwrite an existing file.

Never commit `.env.docker` or expose its credentials.

The Docker database is independent of the database used
by the non-containerized development environment.

## Starting the Application

Validate the Compose configuration:

```bash
docker compose --env-file .env.docker config --quiet
```

Download the infrastructure images:

```bash
docker compose --env-file .env.docker pull postgres redis
```

Build the application images:

```bash
docker compose --env-file .env.docker build migrate api client
```

Start the complete application stack:

```bash
docker compose --env-file .env.docker up -d --no-build --pull never --wait --wait-timeout 180
```

Open the application:

http://localhost:8081

## Startup Dependencies

PostgreSQL and Redis must become healthy before the
dependent application services start.

The migration service applies existing Prisma migrations.

The API and worker require successful migration completion.

The frontend starts after the API becomes healthy.

The migration container normally exits with code 0.

## Networking

TaskForge uses two Docker networks:

- `data`: Internal network for PostgreSQL, Redis,
  migrations, API and worker.
- `edge`: Network for Nginx and the API.

Only the frontend port is published to the host.

PostgreSQL, Redis, the API and the worker do not expose
host ports.

Nginx uses a dedicated static internal IP address:

172.30.81.10

Express trusts only this configured proxy address.

Nginx overwrites incoming forwarded IP headers instead
of trusting arbitrary client-supplied values.

The edge subnet must not overlap existing Docker,
host or VPN networks.

## Persistent Storage

Named Docker volumes are used for persistent data:

- `postgres_data`
- `redis_data`

Redis uses append-only persistence with an every-second
fsync policy.

Redis uses the noeviction memory policy to prevent
automatic eviction of background job data.

Normal container recreation does not delete these volumes.

Named volumes are not substitutes for database backups.

## Container Security

The API, worker and frontend containers implement:

- Non-root runtime users
- Read-only root filesystems
- Dropped Linux capabilities
- No-new-privileges protection
- Restricted temporary filesystems
- Bounded shutdown periods
- Rotating Docker logs

PostgreSQL, Redis and migrations use bounded log storage
and their respective container initialization requirements.

Multi-stage Docker builds separate build-time tools from
application runtime dependencies.

## Health Monitoring

| Service | Health check |
|---------|--------------|
| PostgreSQL | Authenticated SQL query |
| Redis | Authenticated PING |
| API | /health/ready |
| Worker | /health/ready on internal port 5001 |
| Client | /healthz |

The worker readiness check verifies its running state,
PostgreSQL connectivity and Redis connectivity.

Docker health status provides failure detection but does
not automatically restart every unhealthy container.

## Reverse Proxy

Nginx serves the React production build.

API requests are forwarded through `/api`.

Socket.IO requests are forwarded through `/socket.io`.

The reverse proxy supports WebSocket upgrades and
Docker DNS-based API service resolution.

React Router routes fall back to index.html.

Versioned frontend assets use long-lived cache headers.

## Operational Commands

View all containers:

```bash
docker compose --env-file .env.docker ps -a
```

Inspect API logs:

```bash
docker compose --env-file .env.docker logs --tail 100 api
```

Inspect worker logs:

```bash
docker compose --env-file .env.docker logs --tail 100 worker
```

Follow frontend logs:

```bash
docker compose --env-file .env.docker logs -f client
```

Stop the application without removing containers:

```bash
docker compose --env-file .env.docker stop
```

Remove containers and networks while retaining
persistent named volumes:

```bash
docker compose --env-file .env.docker down
```

Do not use `down -v` unless intentionally deleting
the environment and its persistent data.

## Rebuilding After Code Changes

```bash
docker compose --env-file .env.docker build migrate api client

docker compose --env-file .env.docker up -d --no-build --pull never --wait --wait-timeout 180
```

The API and worker share the backend runtime image.

## Verification

Run application verification from a configured
development environment:

```bash
npm run verify
```

Run Docker smoke tests against a healthy Docker stack:

```bash
npm run verify:docker
```

The Docker smoke suite verifies:

- Nginx and frontend availability
- React Router fallback
- API and dependency health
- HTTP error handling
- Authentication enforcement
- Origin validation
- Socket.IO polling
- WebSocket transport handshake
- API and worker readiness
- Background job retry and completion

The background retry probe creates a diagnostic job
and is restricted to non-production environments.

The smoke suite does not replace complete authenticated
browser-level end-to-end testing.

## Continuous Integration

GitHub Actions runs the TaskForge CI workflow on pushes
and pull requests targeting main.

The workflow performs:

1. Repository checkout
2. Dependency installation using lockfiles
3. Frontend linting
4. Backend automated tests
5. Application production builds
6. Dependency vulnerability audits
7. Temporary environment generation
8. Docker Compose validation
9. Application image builds
10. Database migrations
11. Complete stack startup
12. Automated Docker smoke tests
13. Failure diagnostics
14. Temporary infrastructure cleanup

The workflow uses temporary credentials generated
independently for each execution.

GitHub Actions dependencies are pinned to commit SHAs.

The CI environment is disposable and does not use
local or production database credentials.

## Deployment Scope

The current Docker Compose configuration is intended
for local integration testing and CI.

Application images use compiled frontend and backend
builds, but the local runtime uses development mode
to support HTTP testing.

The application is bound to the host loopback interface.

Public production deployment will require HTTPS,
production environment configuration, secure secret
management, backup procedures and operational monitoring.

Continuous deployment is not configured at this stage.