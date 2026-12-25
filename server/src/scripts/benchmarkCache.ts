import assert from 'node:assert/strict';

import { randomUUID } from 'node:crypto';

import {
    setTimeout as delay
} from 'node:timers/promises';

import { z } from 'zod';

import prisma, {
    connectDatabase,
    disconnectDatabase
} from '../config/database.js';

import {
    connectRedis,
    disconnectRedis,
    checkRedisHealth
} from '../config/redis.js';

import { env } from '../config/env.js';

import {
    cacheAside,
    invalidateCache
} from '../services/cache.service.js';

import {
    cacheKeys
} from '../utils/cacheKeys.js';

import {
    measureOperation,
    summarizeDurations
} from '../utils/benchmark.js';

import * as workspaceRepository
    from '../modules/workspaces/workspace.repository.js';


const ITERATIONS = 100;

const WARMUP_ITERATIONS = 10;

const TTL_SECONDS = 300;


const waitForRedis = async (): Promise<void> => {

    for (let attempt = 0; attempt < 30; attempt++) {

        if (await checkRedisHealth()) {
            return;
        }

        await delay(250);
    }

    throw new Error(
        'Redis must be running before benchmarking'
    );
};


const run = async () => {

    if (env.NODE_ENV === 'production') {
        throw new Error(
            'Performance benchmark is restricted to non-production environments'
        );
    }


    const workspaceId = z.string()
        .uuid()
        .parse(process.argv[2]);


    const key = cacheKeys.test(
        `benchmark:${randomUUID()}`
    );


    try {

        await connectDatabase();

        connectRedis();

        await waitForRedis();


        const workspace =
            await prisma.workspace.findUnique({

                where: {
                    id: workspaceId
                },

                select: {
                    id: true
                }
            });


        assert.ok(
            workspace,
            'Workspace does not exist'
        );


        const databaseOperation = () =>

            workspaceRepository.countWorkspaceTasks(
                workspaceId
            );


        let cacheDatabaseCalls = 0;


        const cachedOperation = () => {

            return cacheAside({

                key,

                ttlSeconds: TTL_SECONDS,

                schema:
                    z.number().int().nonnegative(),

                loader: async () => {

                    cacheDatabaseCalls++;

                    return databaseOperation();
                }
            });
        };


        const expectedCount =
            await databaseOperation();


        console.log(
            '\n--- TaskForge Cache Benchmark ---'
        );

        console.log(
            `Workspace: ${workspaceId}`
        );

        console.log(
            `Current task count: ${expectedCount}`
        );

        console.log(
            `Iterations per mode: ${ITERATIONS}`
        );


        // Warm up PostgreSQL.

        for (
            let i = 0;
            i < WARMUP_ITERATIONS;
            i++
        ) {

            assert.equal(
                await databaseOperation(),
                expectedCount
            );
        }


        // Measure the initial cache miss.

        const cold =
            await measureOperation(
                cachedOperation
            );


        assert.equal(
            cold.result,
            expectedCount
        );

        assert.equal(
            cacheDatabaseCalls,
            1
        );


        console.log(
            `Cold cache latency: ` +
            `${cold.durationMs.toFixed(3)} ms`
        );


        // Warm up Redis cache access.

        for (
            let i = 0;
            i < WARMUP_ITERATIONS;
            i++
        ) {

            assert.equal(
                await cachedOperation(),
                expectedCount
            );
        }


        assert.equal(
            cacheDatabaseCalls,
            1,
            'Cache was not populated correctly'
        );


        const databaseDurations: number[] = [];

        const cacheDurations: number[] = [];


        const loaderCallsBefore =
            cacheDatabaseCalls;


        console.log(
            '\nRunning benchmark...'
        );


        // Alternate measurements to reduce ordering bias.

        for (
            let i = 0;
            i < ITERATIONS;
            i++
        ) {

            const databaseMeasurement =
                await measureOperation(
                    databaseOperation
                );


            assert.equal(
                databaseMeasurement.result,
                expectedCount,
                'Task count changed during benchmark'
            );


            databaseDurations.push(
                databaseMeasurement.durationMs
            );


            const cacheMeasurement =
                await measureOperation(
                    cachedOperation
                );


            assert.equal(
                cacheMeasurement.result,
                expectedCount
            );


            cacheDurations.push(
                cacheMeasurement.durationMs
            );
        }


        const databaseStats =
            summarizeDurations(
                databaseDurations
            );

        const cacheStats =
            summarizeDurations(
                cacheDurations
            );


        const cacheMisses =
            cacheDatabaseCalls -
            loaderCallsBefore;


        const cacheHits =
            ITERATIONS - cacheMisses;


        const hitRate =
            (cacheHits / ITERATIONS) * 100;


        const speedup =
            databaseStats.averageMs /
            cacheStats.averageMs;


        console.table([

            {
                mode: 'PostgreSQL only',

                samples:
                    databaseStats.samples,

                averageMs:
                    databaseStats.averageMs.toFixed(3),

                minimumMs:
                    databaseStats.minimumMs.toFixed(3),

                maximumMs:
                    databaseStats.maximumMs.toFixed(3),

                p50Ms:
                    databaseStats.p50Ms.toFixed(3),

                p95Ms:
                    databaseStats.p95Ms.toFixed(3),

                dbCalls: ITERATIONS
            },

            {
                mode: 'Redis warm cache',

                samples:
                    cacheStats.samples,

                averageMs:
                    cacheStats.averageMs.toFixed(3),

                minimumMs:
                    cacheStats.minimumMs.toFixed(3),

                maximumMs:
                    cacheStats.maximumMs.toFixed(3),

                p50Ms:
                    cacheStats.p50Ms.toFixed(3),

                p95Ms:
                    cacheStats.p95Ms.toFixed(3),

                dbCalls: cacheMisses
            }
        ]);


        console.log(
            `\nCache hits: ${cacheHits}/${ITERATIONS}`
        );

        console.log(
            `Cache hit rate: ${hitRate.toFixed(2)}%`
        );

        console.log(
            `Average latency speedup: ${speedup.toFixed(2)}x`
        );


        assert.equal(
            cacheMisses,
            0,
            'Expected no database queries during warm-cache measurements'
        );


        console.log(
            '\nPASS: Warm cache avoided database queries'
        );

        console.log(
            'PASS: Cached and uncached results matched'
        );


    } finally {

        await invalidateCache(key);

        disconnectRedis();

        await disconnectDatabase();
    }
};


run().catch(error => {

    console.error(
        'Cache benchmark failed:',
        error
    );

    process.exitCode = 1;
});