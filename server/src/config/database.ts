import { PrismaPg } from '@prisma/adapter-pg';

import {
    PrismaClient
} from '../generated/prisma/client.js';

import { env } from './env.js';

import { logger } from '../utils/logger.js';


const adapter = new PrismaPg({

    connectionString: env.DATABASE_URL
});


const prisma = new PrismaClient({

    adapter,

    log: [
        {
            emit: 'event',
            level: 'warn'
        },
        {
            emit: 'event',
            level: 'error'
        }
    ]
});


prisma.$on('warn', () => {

    logger(
        'warn',
        'database.prisma.warning'
    );
});


prisma.$on('error', () => {

    logger(
        'error',
        'database.prisma.error'
    );
});


export const connectDatabase = async () => {

    await prisma.$connect();

    await prisma.$queryRaw`SELECT 1`;


    logger(
        'info',
        'database.connected'
    );
};


export const disconnectDatabase = async () => {

    await prisma.$disconnect();


    logger(
        'info',
        'database.disconnected'
    );
};


export default prisma;