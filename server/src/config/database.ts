import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
    throw new Error('DATABASE_URL is not configured');
}

const adapter = new PrismaPg({
    connectionString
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