# TaskForge Redis Infrastructure

## Overview

TaskForge uses Redis to support caching, asynchronous
background jobs and distributed real-time communication.

PostgreSQL remains the primary source of truth.

## Infrastructure Components

- Redis 7.4 running through Docker Compose
- ioredis connection management
- Cache-aside architecture
- TTL-based cache expiration
- Revision-based cache keys
- BullMQ background job processing
- Automatic job retries with exponential backoff
- Socket.IO Redis adapter
- Distributed event propagation
- Infrastructure health monitoring

## Failure Handling

### Cache Failure

When Redis is unavailable, cache-aside operations fall back
to PostgreSQL. Invalid cached data is replaced with fresh
database results.

### Background Jobs

BullMQ supports delayed execution, retry attempts,
job inspection and background processing.

Redis AOF persistence and Docker volumes allow queued
jobs to survive controlled container restarts.

### Distributed Socket.IO

Distributed-mode servers require a healthy Redis adapter.

If the required adapter becomes unavailable, the server
terminates to prevent incomplete distributed operation.

Redis Pub/Sub does not guarantee durable event delivery.
Production deployments require appropriate process
supervision and connection routing.

## Local Setup

Start Redis:

    docker compose -f compose.redis.yaml up -d

Check Redis:

    docker compose -f compose.redis.yaml exec redis redis-cli ping

Start the application:

    npm run dev

Start the background worker:

    npm run jobs:worker --prefix server

## Diagnostics

Cache verification:

    npm run cache:check --prefix server

Offline cache verification (with local Redis stopped):

    npm run cache:check --prefix server -- --offline

Socket.IO adapter verification:

    npm run socket:check --prefix server

Combined infrastructure verification:

    npm run infra:check --prefix server

## Performance Benchmarks

Cache benchmark:

    npm run perf:cache --prefix server -- "&lt;workspaceId&gt;"

API health benchmark:

    npm run perf:api --prefix server -- health

Benchmarks measure latency, throughput and error rates
in the local development environment.

## Production Considerations

- Secure Redis connections and credentials
- Process supervision and automatic restarts
- Load balancing and sticky sessions for HTTP polling
- Resource monitoring and capacity planning
- Database and Redis backup strategies
