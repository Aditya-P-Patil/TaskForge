import { Queue } from 'bullmq';

import { parseArgs } from 'node:util';

import { env } from '../config/env.js';

import {
    createQueueRedisConnection
} from '../config/queueRedis.js';

import {

    WORKSPACE_SUMMARY_QUEUE,

    WORKSPACE_SUMMARY_JOB,

    RETRY_PROBE_JOB,

    retryProbeJobSchema,

    workspaceSummaryJobSchema

} from '../jobs/workspaceSummary.types.js';


const parseInteger = (

    value: string,

    maximum: number

): number => {

    if (!/^\d+$/.test(value)) {

        throw new Error(
            'Expected a non-negative integer'
        );
    }


    const result = Number(value);


    if (

        !Number.isSafeInteger(result) ||

        result > maximum

    ) {

        throw new Error(
            `Value must not exceed ${maximum}`
        );
    }


    return result;
};


const run = async () => {

    const { values, positionals } = parseArgs({

        args: process.argv.slice(2),

        options: {

            'delay-ms': {

                type: 'string'
            },

            'retry-probe': {

                type: 'string'
            }
        },

        allowPositionals: true,

        strict: true
    });


    const delay = parseInteger(

        values['delay-ms'] ?? '0',

        600000
    );


    let jobName: string;

    let jobData: {

        workspaceId: string

    } | {

        failures: number
    };


    if (values['retry-probe'] !== undefined) {

        if (env.NODE_ENV === 'production') {

            throw new Error(
                'Retry probes are disabled in production'
            );
        }


        if (positionals.length !== 0) {

            throw new Error(
                'Do not provide a workspace ID for retry probes'
            );
        }


        const failures = parseInteger(

            values['retry-probe'],

            3
        );


        jobName = RETRY_PROBE_JOB;

        jobData = retryProbeJobSchema.parse({

            failures
        });

    } else {

        if (positionals.length !== 1) {

            throw new Error(
                'Provide exactly one workspace UUID'
            );
        }


        const parsed =

            workspaceSummaryJobSchema.safeParse({

                workspaceId: positionals[0]
            });


        if (!parsed.success) {

            throw new Error(
                'Provide a valid workspace UUID'
            );
        }


        jobName = WORKSPACE_SUMMARY_JOB;

        jobData = parsed.data;
    }


    const connection =
        createQueueRedisConnection('producer');


    let queue: Queue | undefined;


    try {

        await connection.connect();


        queue = new Queue(

            WORKSPACE_SUMMARY_QUEUE,

            {

                connection,

                defaultJobOptions: {

                    attempts: 3,

                    backoff: {

                        type: 'exponential',

                        delay: 1000
                    },

                    removeOnComplete: {

                        age: 3600,

                        count: 100
                    },

                    removeOnFail: {

                        age: 86400,

                        count: 100
                    }
                }
            }
        );


        queue.on('error', () => {

            console.error(
                '[Queue] Producer error'
            );
        });


        const job = await queue.add(

            jobName,

            jobData,

            { delay }
        );


        console.log(
            `Job queued successfully: ${job.id}`
        );

        console.log(
            `Queue: ${WORKSPACE_SUMMARY_QUEUE}`
        );

        console.log(
            `Job type: ${jobName}`
        );

        console.log(
            `Initial delay: ${delay}ms`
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

        'Failed to enqueue job:',

        error.message
    );

    process.exitCode = 1;
});