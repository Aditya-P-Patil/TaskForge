import { Queue } from 'bullmq';

import {
    createQueueRedisConnection
} from '../config/queueRedis.js';

import {
    WORKSPACE_SUMMARY_QUEUE
} from '../jobs/workspaceSummary.types.js';


const run = async () => {

    const jobId = process.argv[2];


    if (!jobId || !/^\d+$/.test(jobId)) {

        throw new Error(
            'Provide a valid numeric job ID'
        );
    }


    const connection =
        createQueueRedisConnection('producer');


    let queue: Queue | undefined;


    try {

        await connection.connect();


        queue = new Queue(

            WORKSPACE_SUMMARY_QUEUE,

            { connection }
        );


        queue.on('error', () => {

            console.error(
                '[Queue] Inspection error'
            );
        });


        const job = await queue.getJob(jobId);


        if (!job) {

            console.log(
                'Job not found or already removed'
            );

            return;
        }


        const state = await job.getState();


        console.log(

            JSON.stringify(

                {

                    jobId: job.id,

                    name: job.name,

                    state,

                    attemptsMade: job.attemptsMade,

                    maxAttempts: job.opts.attempts ?? 1,

                    createdAt:

                        new Date(job.timestamp)
                            .toISOString(),

                    processedAt: job.processedOn

                        ? new Date(job.processedOn)
                            .toISOString()

                        : null,

                    finishedAt: job.finishedOn

                        ? new Date(job.finishedOn)
                            .toISOString()

                        : null,

                    result:

                        state === 'completed'

                            ? job.returnvalue

                            : null,

                    lastFailure: job.failedReason || null
                },

                null,

                2
            )
        );

    } finally {

        try {

            await queue?.close();

        } finally {

            connection.disconnect();
        }
    }
};


run().catch(error => {

    console.error(

        'Failed to inspect job:',

        error.message
    );

    process.exitCode = 1;
});