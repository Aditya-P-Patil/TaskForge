import express from 'express';

import prisma from '../config/database.js';

import {
    createHttpServer
} from '../config/httpServer.js';

import {
    createHealthRouter
} from '../modules/health/health.policy.js';

import {

    Worker,

    UnrecoverableError

} from 'bullmq';

import {

    connectDatabase,

    disconnectDatabase

} from '../config/database.js';

import {
    createQueueRedisConnection
} from '../config/queueRedis.js';

import {

    WORKSPACE_SUMMARY_QUEUE,

    WORKSPACE_SUMMARY_JOB,

    RETRY_PROBE_JOB,

    retryProbeJobSchema,

    type WorkspaceSummaryJobData,

    type WorkspaceSummaryResult,

    type RetryProbeJobData,

    type RetryProbeResult

} from './workspaceSummary.types.js';

import {
    processWorkspaceSummary
} from './workspaceSummary.processor.js';

import { env } from '../config/env.js';

import {
    logger,
    exitLogger
} from '../utils/logger.js';

import {
    getSafeErrorCode
} from '../utils/safeErrorCode.js';

const startWorker = async () => {

    await connectDatabase();


    const connection =
        createQueueRedisConnection('worker');


    const worker = new Worker<

        WorkspaceSummaryJobData | RetryProbeJobData,

        WorkspaceSummaryResult | RetryProbeResult

    >(

        WORKSPACE_SUMMARY_QUEUE,

        async job => {

            const attempt = job.attemptsMade + 1;


            logger('info', 'worker.job.processing', {

                jobId: job.id ?? null,

                jobName: job.name,

                attempt,

                maxAttempts: job.opts.attempts ?? 1

            });


            if (job.name === RETRY_PROBE_JOB) {

                if (env.NODE_ENV === 'production') {

                    throw new UnrecoverableError(
                        'Retry probes are disabled in production'
                    );
                }


                const parsed =
                    retryProbeJobSchema.safeParse(

                        job.data
                    );


                if (!parsed.success) {

                    throw new UnrecoverableError(
                        'Invalid retry probe payload'
                    );
                }


                const { failures } = parsed.data;


                if (job.attemptsMade < failures) {

                    throw new Error(

                        `Simulated temporary failure ` +

                        `on attempt ${attempt}`
                    );
                }


                return {

                    attempt,

                    simulatedFailures: failures,

                    successful: true
                };
            }


            if (job.name !== WORKSPACE_SUMMARY_JOB) {

                throw new UnrecoverableError(
                    'Unsupported job type'
                );
            }


            return processWorkspaceSummary(
                job.data
            );
        },

        {

            connection,

            concurrency: 2,

            autorun: false
        }
    );


    worker.on('ready', () => {

        logger('info', 'worker.ready', {

            queue: WORKSPACE_SUMMARY_QUEUE,

            concurrency: 2

        });

    });


    worker.on('completed', job => {

        logger('info', 'worker.job.completed', {

            jobId: job.id ?? null,

            jobName: job.name,

            attemptsMade: job.attemptsMade

        });

    });


    worker.on('failed', (job, error) => {

        logger('warn', 'worker.job.failed', {

            jobId: job?.id ?? null,

            jobName: job?.name ?? null,

            attemptsMade: job?.attemptsMade ?? 0,

            maxAttempts: job?.opts.attempts ?? 1,

            errorCode: getSafeErrorCode(error)

        });

    });


    worker.on('error', error => {

        logger('error', 'worker.error', {

            errorCode: getSafeErrorCode(error)

        });

    });


    let shuttingDown = false;

    const healthApp = express();

    healthApp.disable('x-powered-by');

    healthApp.use('/health', createHealthRouter({

        isAcceptingTraffic: () =>
            !shuttingDown &&
            worker.isRunning() &&
            !worker.isPaused(),

        checks: [

            async () => {

                await prisma.$queryRaw`SELECT 1`;

                return true;
            },

            async () => {

                if (connection.status !== 'ready') {
                    return false;
                }

                const response = await connection.ping();

                return (
                    response === 'PONG' &&
                    connection.status === 'ready'
                );
            }
        ],

        timeoutMs: 2000
    }));


    const healthServer =
        env.WORKER_HEALTH_PORT !== undefined
            ? createHttpServer(healthApp)
            : undefined;


    const shutdown = async (
        exitCode = 0
    ) => {

        if (shuttingDown) return;

        shuttingDown = true;

        healthServer?.close();

        healthServer?.closeAllConnections();


        logger('info', 'worker.shutdown.started');


        const timeout = setTimeout(() => {

            exitLogger(
                'error',
                'worker.shutdown.timeout',
                {
                    exitCode: 1
                }
            );

            process.exit(1);

        }, 15_000);


        try {

            await worker.close();

            logger('info', 'worker.closed');

        } catch (error) {

            logger('error', 'worker.shutdown.failed', {

                errorCode: getSafeErrorCode(error)

            });

            exitCode = 1;

        } finally {

            connection.disconnect();


            await disconnectDatabase().catch(error => {

                logger(
                    'error',
                    'worker.database.disconnect_failed',
                    {
                        errorCode: getSafeErrorCode(error)
                    }
                );

                exitCode = 1;

            });


            clearTimeout(timeout);


            logger('info', 'worker.shutdown.completed', {

                exitCode

            });


            process.exitCode = exitCode;

        }

    };


    process.once('SIGINT', () => {

        void shutdown();

    });


    process.once('SIGTERM', () => {

        void shutdown();

    });

    const workerHealthPort = env.WORKER_HEALTH_PORT;

    if (healthServer && workerHealthPort !== undefined) {
        healthServer.on('error', error => {
            logger('error', 'worker.health.failed', {
                errorCode: getSafeErrorCode(error)
            });

            void shutdown(1);
        });

        healthServer.listen(
            workerHealthPort,
            '127.0.0.1',
            () => {
                logger('info', 'worker.health.started', {
                    port: workerHealthPort
                });
            }
        );
    }

    void worker.run().catch(error => {

        logger('error', 'worker.execution.failed', {

            errorCode: getSafeErrorCode(error)

        });

        void shutdown(1);

    });

};


startWorker().catch(async error => {

    exitLogger('error', 'worker.startup.failed', {

        errorCode: getSafeErrorCode(error)

    });


    await disconnectDatabase().catch(error => {

        exitLogger(
            'error',
            'worker.database.disconnect_failed',
            {
                errorCode: getSafeErrorCode(error)
            }
        );

    });


    process.exit(1);

});