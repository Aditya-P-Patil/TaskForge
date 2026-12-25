import { Redis } from 'ioredis';

import {
    RedisStore,
    type RedisReply
} from 'rate-limit-redis';

import { logger } from '../utils/logger.js';


export const createRateLimitRedisConnection = (
    redisUrl: string
) => {

    const connection = new Redis(redisUrl, {

        lazyConnect: true,

        enableReadyCheck: true,

        enableOfflineQueue: false,

        autoResendUnfulfilledCommands: false,

        maxRetriesPerRequest: 1,

        connectTimeout: 3000,

        commandTimeout: 1500,

        retryStrategy: attempt => {

            return Math.min(
                attempt * 250,
                5000
            );
        }
    });


    let lastErrorLoggedAt = 0;


    connection.on('ready', () => {

        logger(
            'info',
            'redis.rate_limit.connected'
        );
    });


    connection.on('error', () => {

        const now = Date.now();

        if (
            now - lastErrorLoggedAt >= 10000
        ) {

            lastErrorLoggedAt = now;

            logger(
                'error',
                'redis.rate_limit.connection_error'
            );
        }
    });


    return connection;
};


class ReadyRedisStore extends RedisStore {

    public ready: Promise<void> =
        Promise.resolve();


    override init(
        options: Parameters<RedisStore['init']>[0]
    ): Promise<void> {

        this.ready = super.init(options);

        return this.ready;
    }
}


export const createRateLimitRedisStore = (

    connection: Redis,

    prefix: string

) => {

    return new ReadyRedisStore({

        prefix,

        sendCommand: async (
            ...args: string[]
        ) => {

            const [command, ...commandArgs] =
                args;

            if (!command) {

                throw new Error(
                    'Redis command is required'
                );
            }

            return await connection.call(
                command,
                ...commandArgs
            ) as RedisReply;
        }
    });
};