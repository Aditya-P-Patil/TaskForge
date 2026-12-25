import assert from 'node:assert/strict';

import { randomUUID } from 'node:crypto';

import { setTimeout as delay }
    from 'node:timers/promises';

import { z } from 'zod';

import prisma, {

    connectDatabase,

    disconnectDatabase

} from '../config/database.js';

import redis, {

    connectRedis,

    disconnectRedis,

    checkRedisHealth

} from '../config/redis.js';

import {

    cacheAside,

    invalidateCache

} from '../services/cache.service.js';

import {
    cacheKeys
} from '../utils/cacheKeys.js';


const key = cacheKeys.test(
    randomUUID()
);

const TTL_SECONDS = 30;


const waitForRedis = async () => {

    for (let attempt = 0; attempt < 30; attempt++) {

        if (await checkRedisHealth()) {

            return true;
        }

        await delay(250);
    }


    return false;
};


const run = async () => {

    const offlineMode =
        process.argv.includes('--offline');


    try {

        await connectDatabase();

        connectRedis();


        if (!offlineMode) {

            assert.equal(

                await waitForRedis(),

                true,

                'Redis must be running for this test'
            );

        } else {

            assert.equal(
                await waitForRedis(),
                false,
                'Stop Redis before running offline test'
            );
        }


        let databaseCalls = 0;


        const loader = async () => {

            databaseCalls++;

            console.log(
                `PostgreSQL query executed: ${databaseCalls}`
            );

            return prisma.task.count();
        };


        const getTaskCount = () => {

            return cacheAside({

                key,

                ttlSeconds: TTL_SECONDS,

                schema: z.number().int().nonnegative(),

                loader
            });
        };


        console.log('\n--- First request ---');

        const first = await getTaskCount();

        assert.equal(databaseCalls, 1);


        console.log('\n--- Second request ---');

        const second = await getTaskCount();


        if (offlineMode) {

            assert.equal(databaseCalls, 2);

            assert.equal(
                await checkRedisHealth(),
                false,
                'Redis must remain unavailable during offline testing'
            );

            console.log(
                'PASS: PostgreSQL fallback works'
            );

            return;
        }


        assert.equal(databaseCalls, 1);

        assert.equal(first, second);

        console.log(
            'PASS: Cache hit avoided database query'
        );


        assert.ok(redis);


        const remainingTTL =
            await redis.ttl(key);


        assert.ok(

            remainingTTL > 0 &&

            remainingTTL <= TTL_SECONDS,

            'Invalid cache TTL'
        );


        console.log(
            `PASS: Cache TTL = ${remainingTTL}s`
        );


        console.log('\n--- Cache invalidation ---');


        assert.equal(

            await invalidateCache(key),

            true
        );


        await getTaskCount();


        assert.equal(databaseCalls, 2);


        console.log(
            'PASS: Invalidated cache fetched fresh data'
        );

        console.log('\n--- Corrupted JSON recovery ---');

        await redis.set(
            key,
            '{invalid-json',
            'EX',
            TTL_SECONDS
        );

        const recoveredFromInvalidJson =
            await getTaskCount();

        assert.equal(databaseCalls, 3);

        assert.ok(
            Number.isInteger(recoveredFromInvalidJson) &&
            recoveredFromInvalidJson >= 0
        );

        assert.equal(
            await redis.get(key),
            JSON.stringify(recoveredFromInvalidJson)
        );

        console.log(
            'PASS: Corrupted JSON replaced with valid database data'
        );


        console.log('\n--- Invalid cache schema recovery ---');

        await redis.set(
            key,
            JSON.stringify({
                invalid: true
            }),
            'EX',
            TTL_SECONDS
        );

        const recoveredFromInvalidSchema =
            await getTaskCount();

        assert.equal(databaseCalls, 4);

        assert.ok(
            Number.isInteger(recoveredFromInvalidSchema) &&
            recoveredFromInvalidSchema >= 0
        );

        assert.equal(
            await redis.get(key),
            JSON.stringify(recoveredFromInvalidSchema)
        );

        console.log(
            'PASS: Invalid cached data replaced with valid database data'
        );


        console.log('\nAll cache tests passed!');

    } finally {

        await invalidateCache(key);

        disconnectRedis();

        await disconnectDatabase();
    }
};


run().catch(error => {

    console.error(
        'Cache verification failed:',
        error
    );

    process.exitCode = 1;
});