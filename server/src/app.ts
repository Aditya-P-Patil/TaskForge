import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';

import prisma from './config/database.js';
import {
    checkRedisHealth
} from './config/redis.js';
import { env } from './config/env.js';

import { errorHandler } from './middleware/error.middleware.js';
import { notFound } from './middleware/notFound.middleware.js';
import { apiLimiter } from './middleware/rateLimit.middleware.js';

import authRoutes from './modules/auth/auth.routes.js';

import workspaceRoutes from './modules/workspaces/workspace.routes.js';

import invitationRoutes from './modules/invitations/invitation.routes.js';

import projectRoutes from './modules/projects/project.routes.js';

import taskRoutes from './modules/tasks/task.routes.js';

import myTaskRoutes from './modules/tasks/myTask.routes.js';

import chatRoutes from './modules/chat/chat.routes.js';

import healthRoutes from './modules/health/health.routes.js';

import {
    configureTrustProxy
} from './config/http.js';

import {
    requestLogger
} from './middleware/requestLogger.middleware.js';

import { logger } from './utils/logger.js';

const app = express();

configureTrustProxy(
    app,
    env.TRUSTED_PROXY_IP
);

app.disable('x-powered-by');

app.use(requestLogger);

app.use(helmet());

app.use(cors({
    origin: env.CLIENT_URL,
    credentials: true,
    exposedHeaders: ['X-Request-Id']
}));

app.use('/health', healthRoutes);

app.use('/api', apiLimiter);

app.use(express.json({
    limit: '100kb'
}));

app.use(cookieParser());

app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'TaskForge API is running',
        timestamp: new Date().toISOString()
    });
});

app.get('/api/health/db', async (req, res) => {
    try {
        await prisma.$queryRaw`SELECT 1`;

        res.status(200).json({
            success: true,
            message: 'Database connection is healthy',
            timestamp: new Date().toISOString()
        });

    } catch {

        logger(
            'error',
            'database.health.failed',
            {
                requestId:
                    typeof res.locals.requestId === 'string'
                        ? res.locals.requestId
                        : null
            }
        );

        res.status(503).json({
            success: false,
            message: 'Database connection unavailable',
            timestamp: new Date().toISOString()
        });
    }
});

app.get('/api/health/redis', async (req, res) => {

    res.setHeader(
        'Cache-Control',
        'no-store'
    );

    const healthy = await checkRedisHealth();

    if (healthy) {

        res.status(200).json({

            success: true,

            message: 'Redis connection is healthy',

            timestamp: new Date().toISOString()
        });

        return;
    }

    res.status(503).json({

        success: false,

        message: 'Redis connection unavailable',

        timestamp: new Date().toISOString()
    });
});

app.use('/api/auth', authRoutes);

app.use(
    '/api/workspaces/:workspaceId/projects/:projectId/tasks',
    taskRoutes
);

app.use('/api/tasks', myTaskRoutes);

app.use(
    '/api/workspaces/:id/projects',
    projectRoutes
);

app.use(
    '/api/workspaces/:workspaceId/chat',
    chatRoutes
);

app.use('/api/workspaces', workspaceRoutes);

app.use('/api/invitations', invitationRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;