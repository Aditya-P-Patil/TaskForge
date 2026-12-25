import { Redis } from 'ioredis';

import { createAdapter } from '@socket.io/redis-adapter';

import { env } from './env.js';

import { logger } from '../utils/logger.js';

export const createSocketRedisAdapter = async (
    key = 'taskforge:socket:v1'
) => {

    if (!env.REDIS_URL) {
        throw new Error(
            'REDIS_URL is required for distributed Socket.IO'
        );
    }

    const redisUrl = env.REDIS_URL;


    const createConnection = (
        role: 'publisher' | 'subscriber'
    ) => {

        const connection = new Redis(redisUrl, {

            lazyConnect: true,

            enableReadyCheck: true,

            enableOfflineQueue: false,

            autoResendUnfulfilledCommands: false,

            maxRetriesPerRequest: 1,

            connectTimeout: 3000,

            commandTimeout: 3000,

            retryStrategy: () => null
        });


        connection.on('error', () => {

            logger(
                'error',
                'redis.socket.connection_error',
                {
                    role
                }
            );
        });

        return connection;
    };


    const pubClient =
        createConnection('publisher');

    const subClient =
        createConnection('subscriber');


    let closing = false;

    let failureReported = false;

    let heartbeatRunning = false;

    let heartbeatTimer:
        ReturnType<typeof setInterval> | undefined;


    const isReady = () =>

        pubClient.status === 'ready' &&
        subClient.status === 'ready';


    const verifyConnections = async (): Promise<void> => {

        if (!isReady()) {
            throw new Error(
                'Socket.IO Redis connections unavailable'
            );
        }


        await Promise.all([
            pubClient.ping(),
            subClient.ping()
        ]);


        if (!isReady()) {
            throw new Error(
                'Socket.IO Redis connections lost'
            );
        }
    };


    const watchHealth = (
        onUnavailable: () => void
    ): void => {

        const reportFailure = () => {

            if (closing || failureReported) {
                return;
            }

            failureReported = true;

            if (heartbeatTimer !== undefined) {
                clearInterval(heartbeatTimer);
            }

            logger(
                'error',
                'redis.socket.unavailable'
            );

            onUnavailable();
        };


        pubClient.on('close', reportFailure);

        subClient.on('close', reportFailure);

        pubClient.on('end', reportFailure);

        subClient.on('end', reportFailure);


        if (!isReady()) {
            reportFailure();
            return;
        }


        heartbeatTimer = setInterval(async () => {

            if (
                closing ||
                failureReported ||
                heartbeatRunning
            ) {
                return;
            }

            heartbeatRunning = true;

            try {

                await verifyConnections();

            } catch {

                reportFailure();

            } finally {

                heartbeatRunning = false;
            }

        }, 3000);


        heartbeatTimer.unref();
    };


    const close = () => {

        closing = true;

        if (heartbeatTimer !== undefined) {
            clearInterval(heartbeatTimer);
        }

        pubClient.disconnect();

        subClient.disconnect();

        logger(
            'info',
            'redis.socket.disconnected'
        );
    };


    try {

        const results = await Promise.allSettled([
            pubClient.connect(),
            subClient.connect()
        ]);


        if (
            results.some(
                result => result.status === 'rejected'
            )
        ) {
            throw new Error(
                'Unable to establish Socket.IO Redis connections'
            );
        }


        const adapter = createAdapter(
            pubClient,
            subClient,
            {
                key,

                requestsTimeout: 2000,

                publishOnSpecificResponseChannel: true
            }
        );


        logger(
            'info',
            'redis.socket.connected'
        );


        return {
            adapter,
            close,
            isReady,
            verifyConnections,
            watchHealth
        };

    } catch (error) {

        close();

        throw error;
    }
};