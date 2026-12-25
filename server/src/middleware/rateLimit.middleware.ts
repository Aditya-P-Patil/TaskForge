import {
    rateLimit,
    type Store
} from 'express-rate-limit';

import type {
    RequestHandler
} from 'express';

import type { Redis } from 'ioredis';

import { env } from '../config/env.js';

import {
    createRateLimitRedisConnection,
    createRateLimitRedisStore
} from '../config/rateLimitRedis.js';

import { logger } from '../utils/logger.js';

import { AppError } from '../utils/AppError.js';


const WINDOW_MS = 15 * 60 * 1000;


type LimiterOptions = {
    limit: number;
    code: string;
    message: string;
    store?: Store;
    windowMs?: number;
};


export const createRateLimiter = (
    options: LimiterOptions
) => {

    const limiter = rateLimit({

        windowMs: options.windowMs ?? WINDOW_MS,

        limit: options.limit,

        standardHeaders: 'draft-7',

        legacyHeaders: false,

        passOnStoreError: false,

        ...(options.store && {
            store: options.store
        }),


        handler: (_req, res) => {

            const requestId =
                typeof res.locals.requestId === 'string'
                    ? res.locals.requestId
                    : null;


            logger(
                'warn',
                'http.rate_limit.exceeded',
                {
                    requestId,

                    code: options.code
                }
            );


            res.status(429).json({

                success: false,

                message: options.message,

                code: options.code,

                requestId
            });
        }
    });


    const middleware: RequestHandler = (

        req,

        res,

        next

    ) => {

        return limiter(
            req,
            res,
            error => {

                if (error) {

                    next(
                        new AppError(
                            'Rate limiting unavailable',
                            503,
                            'RATE_LIMIT_UNAVAILABLE'
                        )
                    );

                    return;
                }

                next();
            }
        );
    };


    return middleware;
};


let redisConnection: Redis | undefined;

let configuredApiLimiter:
    RequestHandler | undefined;

let configuredAuthLimiter:
    RequestHandler | undefined;


export const initializeRateLimiters = async () => {

    if (
        configuredApiLimiter &&
        configuredAuthLimiter
    ) {

        return;
    }


    let apiStore;

    let authStore;


    if (env.RATE_LIMIT_STORE === 'redis') {

        if (!env.REDIS_URL) {

            throw new Error(
                'Redis URL is required for rate limiting'
            );
        }


        redisConnection =
            createRateLimitRedisConnection(
                env.REDIS_URL
            );


        await redisConnection.connect();

        await redisConnection.ping();


        apiStore = createRateLimitRedisStore(

            redisConnection,

            'taskforge:ratelimit:v1:api:'
        );


        authStore = createRateLimitRedisStore(

            redisConnection,

            'taskforge:ratelimit:v1:auth:'
        );
    }


    const api = createRateLimiter({

        limit: 300,

        code: 'RATE_LIMIT_EXCEEDED',

        message:
            'Too many requests. Try again later.',

        ...(apiStore && {
            store: apiStore
        })
    });


    const auth = createRateLimiter({

        limit: 20,

        code: 'AUTH_RATE_LIMIT_EXCEEDED',

        message:
            'Too many authentication attempts.',

        ...(authStore && {
            store: authStore
        })
    });


    if (apiStore && authStore) {

        await Promise.all([
            apiStore.ready,
            authStore.ready
        ]);
    }


    configuredApiLimiter = api;

    configuredAuthLimiter = auth;


    logger(
        'info',
        'rate_limit.initialized',
        {
            store: env.RATE_LIMIT_STORE
        }
    );
};


export const closeRateLimiters = (): void => {

    configuredApiLimiter = undefined;

    configuredAuthLimiter = undefined;


    if (!redisConnection) return;


    redisConnection.disconnect();

    redisConnection = undefined;


    logger(
        'info',
        'redis.rate_limit.disconnected'
    );
};


export const apiLimiter: RequestHandler = (

    req,

    res,

    next

) => {

    if (!configuredApiLimiter) {

        next(
            new AppError(
                'Rate limiting unavailable',
                503,
                'RATE_LIMIT_UNAVAILABLE'
            )
        );

        return;
    }


    return configuredApiLimiter(
        req,
        res,
        next
    );
};


export const authLimiter: RequestHandler = (

    req,

    res,

    next

) => {

    if (!configuredAuthLimiter) {

        next(
            new AppError(
                'Rate limiting unavailable',
                503,
                'RATE_LIMIT_UNAVAILABLE'
            )
        );

        return;
    }


    return configuredAuthLimiter(
        req,
        res,
        next
    );
};

export const checkRateLimiterHealth =
    async (): Promise<boolean> => {

        if (

            !configuredApiLimiter ||

            !configuredAuthLimiter

        ) {

            return false;
        }


        if (env.RATE_LIMIT_STORE === 'memory') {

            return true;
        }


        const connection = redisConnection;


        if (

            !connection ||

            connection.status !== 'ready'

        ) {

            return false;
        }


        try {

            const response =
                await connection.ping();


            return (

                response === 'PONG' &&

                connection.status === 'ready' &&

                redisConnection === connection
            );

        } catch {

            return false;
        }
    };