import { Redis } from 'ioredis';

import { env } from './env.js';


type ConnectionRole = 'producer' | 'worker';


export const createQueueRedisConnection = (

    role: ConnectionRole

): Redis => {

    if (!env.REDIS_URL) {

        throw new Error(
            'REDIS_URL is required for background jobs'
        );
    }


    const connection = new Redis(

        env.REDIS_URL,

        {

            lazyConnect: true,

            enableReadyCheck: true,

            enableOfflineQueue: role === 'worker',

            maxRetriesPerRequest:

                role === 'worker' ? null : 1,

            connectTimeout: 3000,

            ...(role === 'producer'

                ? {

                    commandTimeout: 5000,

                    autoResendUnfulfilledCommands: false

                }

                : {}
            ),

            retryStrategy: attempt => {

                if (role === 'producer') {

                    return null;
                }

                return Math.min(

                    attempt * 250,

                    5000
                );
            }
        }
    );


    connection.on('error', () => {

        console.warn(
            `[Queue Redis] ${role} connection unavailable`
        );
    });


    return connection;
};