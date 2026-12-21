import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';
import { env } from './env.js';

const adapter = new PrismaPg({
    connectionString: env.DATABASE_URL
});

const prisma = new PrismaClient({
    adapter,
    log: ['warn', 'error']
});

export const connectDatabase = async () => {
    await prisma.$connect();
    await prisma.$queryRaw`SELECT 1`;
    console.log('PostgreSQL connected successfully');
};

export const disconnectDatabase = async () => {
    await prisma.$disconnect();
    console.log('PostgreSQL disconnected');
};

export default prisma;