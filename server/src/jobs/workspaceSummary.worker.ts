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


            console.log(

                `[Worker] Processing job ${job.id} ` +

                `(attempt ${attempt})`
            );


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

        console.log(
            '[Worker] Workspace summary worker ready'
        );
    });


    worker.on('completed', (job, result) => {

        console.log(
            `[Worker] Job ${job.id} completed`
        );

        console.log(
            '[Worker] Result:',
            result
        );
    });


    worker.on('failed', (job, error) => {

        console.error(

            `[Worker] Job ${job?.id ?? 'unknown'} ` +

            `attempt failed: ${error.message}`
        );


        if (job) {

            console.log(

                `[Worker] Attempts made: ${job.attemptsMade}` +

                `/${job.opts.attempts ?? 1}`
            );
        }
    });


    worker.on('error', () => {

        console.error(
            '[Worker] Background worker error'
        );
    });


    let shuttingDown = false;


    const shutdown = async (

        exitCode = 0

    ) => {

        if (shuttingDown) return;

        shuttingDown = true;


        console.log(
            '[Worker] Graceful shutdown started'
        );


        const timeout = setTimeout(() => {

            console.error(
                '[Worker] Shutdown timeout exceeded'
            );

            process.exit(1);

        }, 15000);


        try {

            await worker.close();

            console.log(
                '[Worker] BullMQ worker closed'
            );

        } catch (error) {

            console.error(
                '[Worker] Shutdown failed:',
                error
            );

            exitCode = 1;

        } finally {

            connection.disconnect();


            await disconnectDatabase().catch(error => {

                console.error(error);

                exitCode = 1;
            });


            clearTimeout(timeout);

            process.exitCode = exitCode;
        }
    };


    process.once('SIGINT', () => {

        void shutdown();
    });


    process.once('SIGTERM', () => {

        void shutdown();
    });


    void worker.run().catch(() => {

        console.error(
            '[Worker] Worker execution stopped unexpectedly'
        );

        void shutdown(1);
    });
};


startWorker().catch(async error => {

    console.error(
        '[Worker] Failed to start:',
        error
    );


    await disconnectDatabase()
        .catch(console.error);


    process.exit(1);
});