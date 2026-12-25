import { Redis } from 'ioredis';

import { env } from './env.js';

import { logger } from '../utils/logger.js';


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

        logger(
            'info',
            'redis.cache.connected'
        );
    });


    redis.on('error', () => {

        const now = Date.now();

        if (now - lastErrorLoggedAt >= 10000) {

            lastErrorLoggedAt = now;

            logger(
                'warn',
                'redis.cache.connection_error'
            );
        }
    });
}


export const connectRedis = (): void => {

    if (!redis) {

        logger(
            'warn',
            'redis.cache.disabled'
        );

        return;
    }


    if (redis.status !== 'wait') {

        return;
    }


    void redis.connect().catch(() => {

        logger(
            'warn',
            'redis.cache.initial_connection_failed',
            {
                reconnecting: true
            }
        );
    });
};


export const disconnectRedis = (): void => {

    if (!redis) return;


    redis.disconnect();


    logger(
        'info',
        'redis.cache.disconnected'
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