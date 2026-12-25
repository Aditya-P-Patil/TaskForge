import { Redis } from 'ioredis';

import { env } from './env.js';


const redis = env.REDIS_URL

    ? new Redis(env.REDIS_URL, {

        lazyConnect: true,

        enableReadyCheck: true,

        enableOfflineQueue: false,

        autoResendUnfulfilledCommands: false,

        maxRetriesPerRequest: 1,

        connectTimeout: 2000,

        commandTimeout: 1000,

        retryStrategy: (attempt) => {

            return Math.min(
                attempt * 250,
                5000
            );
        }

    })

    : null;


let lastErrorLoggedAt = 0;


if (redis) {

    redis.on('ready', () => {

        console.log(
            'Redis connected successfully'
        );
    });


    redis.on('error', () => {

        const now = Date.now();

        if (now - lastErrorLoggedAt >= 10000) {

            lastErrorLoggedAt = now;

            console.warn(
                '[Redis] Connection error. Redis may be unavailable.'
            );
        }
    });
}


export const connectRedis = (): void => {

    if (!redis) {

        console.warn(
            '[Redis] REDIS_URL not configured. Redis disabled.'
        );

        return;
    }


    if (redis.status !== 'wait') {

        return;
    }


    void redis.connect().catch(() => {

        console.warn(
            '[Redis] Initial connection failed. Reconnection will be attempted.'
        );
    });
};


export const disconnectRedis = (): void => {

    if (!redis) return;


    redis.disconnect();


    console.log(
        'Redis connection closed'
    );
};


export const checkRedisHealth =
    async (): Promise<boolean> => {

        if (!redis || redis.status !== 'ready') {

            return false;
        }


        try {

            const response = await redis.ping();

            return response === 'PONG';

        } catch {

            return false;
        }
    };


export default redis;