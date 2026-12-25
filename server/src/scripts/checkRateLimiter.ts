import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createServer, type Server } from 'node:http';
import { setTimeout as delay } from 'node:timers/promises';

import express from 'express';
import type { Redis } from 'ioredis';

import { env } from '../config/env.js';

import {
    createRateLimitRedisConnection,
    createRateLimitRedisStore
} from '../config/rateLimitRedis.js';

import {
    createRateLimiter
} from '../middleware/rateLimit.middleware.js';

import {
    createRequestLogger
} from '../middleware/requestLogger.middleware.js';

import {
    createErrorHandler
} from '../middleware/error.middleware.js';


type TestNode = {
    server: Server;
    url: string;
};


const silentLogger = () => {};

const TEST_PREFIX =
    `taskforge:ratelimit:diagnostic:${randomUUID()}:`;


const startNode = async (
    connection: Redis,
    prefix: string,
    limit: number,
    windowMs: number
): Promise<TestNode> => {

    const store = createRateLimitRedisStore(
        connection,
        prefix
    );

    const app = express();

    app.use(createRequestLogger(silentLogger));

    app.get(
        '/test',
        createRateLimiter({
            limit,
            windowMs,
            store,
            code: 'TEST_RATE_LIMIT_EXCEEDED',
            message: 'Diagnostic rate limit exceeded'
        }),
        (_req, res) => {
            res.status(200).json({
                success: true
            });
        }
    );

    app.use(createErrorHandler(silentLogger));

    await store.ready;

    const server = createServer(app);

    const listening = once(server, 'listening');

    server.listen(0, '127.0.0.1');

    await listening;

    const address = server.address();

    if (!address || typeof address === 'string') {
        server.close();

        throw new Error(
            'Unable to determine diagnostic server port'
        );
    }

    return {
        server,
        url: `http://127.0.0.1:${address.port}/test`
    };
};


const closeNode = async (
    node: TestNode
): Promise<void> => {

    await new Promise<void>((resolve, reject) => {
        node.server.close(error => {
            if (error) {
                reject(error);
                return;
            }

            resolve();
        });

        node.server.closeAllConnections();
    });
};


const request = async (
    node: TestNode
): Promise<number> => {

    const response = await fetch(node.url, {
        signal: AbortSignal.timeout(5000),
        headers: {
            Connection: 'close'
        }
    });

    const body = await response.json();

    const requestId =
        response.headers.get('x-request-id');

    assert.ok(requestId);

    if (response.status === 200) {

        assert.equal(body.success, true);

    } else if (response.status === 429) {

        assert.equal(body.success, false);

        assert.equal(
            body.code,
            'TEST_RATE_LIMIT_EXCEEDED'
        );

        assert.equal(body.requestId, requestId);

        const retryAfter =
            response.headers.get('retry-after');

        assert.ok(retryAfter);
        assert.ok(Number(retryAfter) > 0);

    } else if (response.status === 503) {

        assert.equal(body.success, false);

        assert.equal(
            body.code,
            'INTERNAL_ERROR'
        );

        assert.equal(
            body.message,
            'Internal server error'
        );

        assert.equal(body.requestId, requestId);

    } else {

        assert.fail(
            `Unexpected HTTP status: ${response.status}`
        );
    }

    return response.status;
};


const withPair = async (
    connectionA: Redis,
    connectionB: Redis,
    name: string,
    limit: number,
    windowMs: number,
    test: (
        a: TestNode,
        b: TestNode,
        prefix: string
    ) => Promise<void>
): Promise<void> => {

    const prefix = `${TEST_PREFIX}${name}:`;

    const nodes: TestNode[] = [];

    try {

        const a = await startNode(
            connectionA,
            prefix,
            limit,
            windowMs
        );

        nodes.push(a);

        const b = await startNode(
            connectionB,
            prefix,
            limit,
            windowMs
        );

        nodes.push(b);

        await test(a, b, prefix);

    } finally {

        await Promise.all(
            nodes.map(closeNode)
        );
    }
};


const main = async () => {

    if (env.NODE_ENV === 'production') {
        throw new Error(
            'Rate limiter diagnostics cannot run in production'
        );
    }

    if (!env.REDIS_URL) {
        throw new Error(
            'REDIS_URL is required'
        );
    }

    const hostname = new URL(env.REDIS_URL).hostname;

    if (
        !['localhost', '127.0.0.1', '[::1]']
            .includes(hostname)
    ) {
        throw new Error(
            'Diagnostics require a local Redis server'
        );
    }

    const connectionA =
        createRateLimitRedisConnection(env.REDIS_URL);

    const connectionB =
        createRateLimitRedisConnection(env.REDIS_URL);

    try {

        await Promise.all([
            connectionA.connect(),
            connectionB.connect()
        ]);

        await Promise.all([
            connectionA.ping(),
            connectionB.ping()
        ]);

        console.log(
            'Two independent Redis connections established'
        );


        // Test 1: Shared quota

        console.log('\n--- Shared quota ---');

        await withPair(
            connectionA,
            connectionB,
            'shared',
            3,
            60000,
            async (a, b) => {

                assert.equal(await request(a), 200);
                assert.equal(await request(b), 200);
                assert.equal(await request(a), 200);
                assert.equal(await request(b), 429);

                console.log(
                    'PASS: Both servers enforce one shared quota'
                );
            }
        );


        // Test 2: Concurrent requests

        console.log('\n--- Concurrent requests ---');

        await withPair(
            connectionA,
            connectionB,
            'concurrent',
            4,
            60000,
            async (a, b) => {

                const statuses = await Promise.all(
                    Array.from(
                        { length: 10 },
                        (_, index) =>
                            request(index % 2 === 0 ? a : b)
                    )
                );

                const allowed = statuses.filter(
                    status => status === 200
                ).length;

                const blocked = statuses.filter(
                    status => status === 429
                ).length;

                assert.equal(allowed, 4);
                assert.equal(blocked, 6);

                console.log(`Allowed: ${allowed}`);
                console.log(`Blocked: ${blocked}`);

                console.log(
                    'PASS: Concurrent requests respect the shared quota'
                );
            }
        );


        // Test 3: Window expiration

        console.log('\n--- Window expiration ---');

        await withPair(
            connectionA,
            connectionB,
            'expiration',
            1,
            5000,
            async (a, b, prefix) => {

                assert.equal(await request(a), 200);
                assert.equal(await request(b), 429);

                const key = `${prefix}127.0.0.1`;

                const ttl = await connectionB.pttl(key);

                assert.ok(ttl > 0);
                assert.ok(ttl <= 5000);

                console.log(`Remaining TTL: ${ttl}ms`);

                const deadline = Date.now() + 7000;

                while (await connectionB.exists(key)) {

                    assert.ok(
                        Date.now() < deadline,
                        'Rate-limit counter did not expire'
                    );

                    await delay(100);
                }

                assert.equal(await request(b), 200);

                console.log(
                    'PASS: Expired window allows new requests'
                );
            }
        );


        // Test 4: Connection failure and recovery

        console.log('\n--- Connection failure ---');

        await withPair(
            connectionA,
            connectionB,
            'recovery',
            3,
            60000,
            async (a, b) => {

                assert.equal(await request(a), 200);

                connectionA.disconnect();

                const deadline = Date.now() + 5000;

                while (connectionA.status !== 'end') {

                    assert.ok(
                        Date.now() < deadline,
                        'Redis connection did not close'
                    );

                    await delay(25);
                }

                assert.equal(await request(a), 503);

                console.log(
                    'PASS: Disconnected server fails closed'
                );

                assert.equal(await request(b), 200);

                console.log(
                    'PASS: Healthy server continues working'
                );


                console.log('\n--- Connection recovery ---');

                await connectionA.connect();
                await connectionA.ping();

                assert.equal(await request(a), 200);
                assert.equal(await request(b), 429);

                console.log(
                    'PASS: Reconnected server preserves the shared quota'
                );
            }
        );

        console.log(
            '\nAll rate limiter diagnostics passed!'
        );

    } finally {

        connectionA.disconnect();
        connectionB.disconnect();

        console.log(
            'Diagnostic Redis connections closed'
        );
    }
};


main().catch(error => {

    console.error(
        'Rate limiter diagnostics failed:',
        error instanceof Error
            ? error.message
            : 'Unknown error'
    );

    process.exitCode = 1;
});