import prisma from '../../config/database.js';

import { env } from '../../config/env.js';

import {

    checkRateLimiterHealth

} from '../../middleware/rateLimit.middleware.js';

import {

    createHealthRouter

} from './health.policy.js';


let acceptingTraffic = false;


let verifySocketConnections:

    (() => Promise<void>)

    | undefined;


export const markServerReady = (

    socketCheck?: () => Promise<void>

): void => {

    verifySocketConnections = socketCheck;

    acceptingTraffic = true;
};


export const markServerNotReady = (): void => {

    acceptingTraffic = false;

    verifySocketConnections = undefined;
};


const checkDatabase = async (): Promise<boolean> => {

    await prisma.$queryRaw`SELECT 1`;

    return true;
};


const checkSocketAdapter =
    async (): Promise<boolean> => {

        if (!env.SOCKET_REDIS_ADAPTER_ENABLED) {

            return true;
        }


        if (!verifySocketConnections) {

            return false;
        }


        await verifySocketConnections();

        return true;
    };


const healthRoutes = createHealthRouter({

    isAcceptingTraffic:
        () => acceptingTraffic,

    checks: [

        checkDatabase,

        checkRateLimiterHealth,

        checkSocketAdapter
    ],

    timeoutMs: 2000
});


export default healthRoutes;