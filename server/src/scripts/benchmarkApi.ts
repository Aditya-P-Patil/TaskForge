import { performance } from 'node:perf_hooks';

import { z } from 'zod';

import { env } from '../config/env.js';

import {
    measureOperation,
    summarizeDurations
} from '../utils/benchmark.js';


const BASE_URL = 'http://localhost:5000/api';

const REQUESTS_PER_STAGE = 20;

const CONCURRENCY_LEVELS = [1, 5, 10];

const TIMEOUT_MS = 5000;

const WARMUP_REQUESTS = 3;


type RequestResult = {

    success: boolean;

    status: string;

    durationMs: number;
};


const createRequest = (
    endpoint: string,
    token?: string
) => {

    return async (): Promise<RequestResult> => {

        const measurement =
            await measureOperation(async () => {

                try {

                    const headers: Record<string, string> = {
                        Accept: 'application/json'
                    };

                    if (token) {
                        headers.Authorization =
                            `Bearer ${token}`;
                    }


                    const response = await fetch(
                        `${BASE_URL}${endpoint}`,
                        {
                            method: 'GET',

                            headers,

                            redirect: 'error',

                            signal: AbortSignal.timeout(
                                TIMEOUT_MS
                            )
                        }
                    );


                    const responseText =
                        await response.text();


                    if (response.status !== 200) {

                        return {

                            success: false,

                            status:
                                `HTTP_${response.status}`
                        };
                    }


                    let body: unknown;

                    try {
                        body = JSON.parse(responseText);
                    } catch {

                        return {
                            success: false,
                            status: 'INVALID_JSON'
                        };
                    }


                    const validResponse =

                        typeof body === 'object' &&

                        body !== null &&

                        'success' in body &&

                        body.success === true;


                    return {

                        success: validResponse,

                        status: validResponse
                            ? '200'
                            : 'INVALID_RESPONSE'
                    };

                } catch (error) {

                    return {

                        success: false,

                        status:

                            error instanceof Error &&
                            error.name === 'TimeoutError'

                                ? 'TIMEOUT'
                                : 'NETWORK_ERROR'
                    };
                }
            });


        return {

            ...measurement.result,

            durationMs:
                measurement.durationMs
        };
    };
};


const runStage = async (

    request: () => Promise<RequestResult>,

    concurrency: number

) => {

    const results: RequestResult[] = [];

    let nextRequest = 0;

    let stopped = false;


    const worker = async () => {

        while (!stopped) {

            const index = nextRequest++;

            if (index >= REQUESTS_PER_STAGE) {
                return;
            }


            const result = await request();

            results.push(result);


            if (

                result.status === 'HTTP_429' ||

                result.status === 'HTTP_401' ||

                result.status === 'HTTP_403'

            ) {
                stopped = true;
            }
        }
    };


    const start = performance.now();


    await Promise.all(

        Array.from(
            { length: concurrency },
            () => worker()
        )
    );


    const elapsedSeconds =
        (performance.now() - start) / 1000;


    const successful = results.filter(
        result => result.success
    );


    const failed =
        results.length - successful.length;


    const errorRate =
        (failed / results.length) * 100;


    const successfulStats = successful.length > 0

        ? summarizeDurations(
            successful.map(
                result => result.durationMs
            )
        )

        : null;


    const statuses: Record<string, number> = {};


    for (const result of results) {

        statuses[result.status] =
            (statuses[result.status] ?? 0) + 1;
    }


    console.log(
        `\nResponse statuses at concurrency ${concurrency}:`
    );

    console.table(statuses);


    return {

        concurrency,

        requests: results.length,

        successful: successful.length,

        failed,

        errorRate:
            `${errorRate.toFixed(2)}%`,

        requestsPerSecond:
            (results.length / elapsedSeconds).toFixed(2),

        successfulRps:
            (successful.length / elapsedSeconds).toFixed(2),

        averageMs:
            successfulStats?.averageMs.toFixed(3) ?? 'N/A',

        p50Ms:
            successfulStats?.p50Ms.toFixed(3) ?? 'N/A',

        p95Ms:
            successfulStats?.p95Ms.toFixed(3) ?? 'N/A',

        maxMs:
            successfulStats?.maximumMs.toFixed(3) ?? 'N/A'
    };
};


const run = async () => {

    if (env.NODE_ENV === 'production') {

        throw new Error(
            'API benchmarks are restricted to non-production environments'
        );
    }


    const mode = z.enum([
        'health',
        'workspace'
    ]).parse(process.argv[2]);


    let endpoint: string;

    let token: string | undefined;


    if (mode === 'health') {

        endpoint = '/health';

    } else {

        const workspaceId = z.string()
            .uuid()
            .parse(process.argv[3]);


        endpoint =
            `/workspaces/${workspaceId}`;


        token =
            process.env.BENCHMARK_ACCESS_TOKEN;


        if (!token) {

            throw new Error(
                'BENCHMARK_ACCESS_TOKEN is required'
            );
        }
    }


    const request =
        createRequest(endpoint, token);


    console.log(
        '\n--- TaskForge API Load Benchmark ---'
    );

    console.log(
        `Endpoint: ${endpoint}`
    );

    console.log(
        `Requests per stage: ${REQUESTS_PER_STAGE}`
    );


    console.log('\nWarming up...');


    for (
        let i = 0;
        i < WARMUP_REQUESTS;
        i++
    ) {

        const result = await request();

        if (!result.success) {

            throw new Error(
                `Warm-up failed: ${result.status}`
            );
        }
    }


    const summaries = [];


    for (const concurrency of CONCURRENCY_LEVELS) {

        console.log(
            `\n--- Concurrency: ${concurrency} ---`
        );


        const summary = await runStage(
            request,
            concurrency
        );


        summaries.push(summary);


        if (summary.failed > 0) {

            console.warn(
                'Failures detected. Stopping before increasing concurrency.'
            );

            break;
        }
    }


    console.log('\n--- Benchmark Results ---');

    console.table(summaries);


    if (
        summaries.length !== CONCURRENCY_LEVELS.length ||

        summaries.some(
            summary => summary.failed > 0
        )
    ) {

        throw new Error(
            'Benchmark completed with failures'
        );
    }


    console.log(
        '\nPASS: All API load testing scenarios completed successfully'
    );
};


run().catch(error => {

    console.error(
        'API benchmark failed:',

        error instanceof Error
            ? error.message
            : 'Unknown error'
    );

    process.exitCode = 1;
});