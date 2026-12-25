import test from 'node:test';
import assert from 'node:assert/strict';

import { createServer } from 'node:http';
import { once } from 'node:events';

import express from 'express';

import {
    createLogger
} from '../utils/logger.js';

import {
    createRequestLogger
} from '../middleware/requestLogger.middleware.js';


type LogRecord = Record<string, unknown>;


const withTestServer = async (

    run: (
        baseUrl: string,
        logs: LogRecord[]
    ) => Promise<void>

): Promise<void> => {

    const logs: LogRecord[] = [];


    const testLogger = createLogger(line => {

        logs.push(
            JSON.parse(line) as LogRecord
        );
    });


    const app = express();


    app.use(
        createRequestLogger(testLogger)
    );


    app.get('/success/:id', (req, res) => {

        res.status(200).json({
            success: true
        });
    });


    app.get('/failure', (req, res) => {

        res.status(500).json({
            success: false
        });
    });


    const server = createServer(app);

    server.listen(0, '127.0.0.1');


    try {

        await once(server, 'listening');

        const address = server.address();

        assert.ok(
            address &&
            typeof address !== 'string'
        );


        await run(
            `http://127.0.0.1:${address.port}`,
            logs
        );

    } finally {

        if (server.listening) {

            await new Promise<void>((resolve, reject) => {

                server.close(error => {

                    if (error) {

                        reject(error);
                        return;
                    }

                    resolve();
                });
            });
        }
    }
};


const sendRequest = async (
    url: string,
    headers: Record<string, string> = {}
) => {

    const response = await fetch(url, {

        headers: {
            ...headers,
            Connection: 'close'
        },

        signal: AbortSignal.timeout(5000)
    });


    await response.text();

    return response;
};


test('logs successful requests with request ID and duration',
    async () => {

        await withTestServer(
            async (baseUrl, logs) => {

                const response = await sendRequest(
                    `${baseUrl}/success/123`
                );

                const requestId =
                    response.headers.get('X-Request-Id');


                assert.equal(response.status, 200);

                assert.ok(requestId);

                assert.equal(logs.length, 1);


                const record = logs[0]!;

                assert.equal(
                    record.requestId,
                    requestId
                );

                assert.equal(record.level, 'info');

                assert.equal(record.statusCode, 200);

                assert.equal(
                    record.event,
                    'http.request.completed'
                );

                assert.equal(
                    record.route,
                    '/success/:id'
                );

                assert.ok(
                    typeof record.durationMs === 'number' &&
                    record.durationMs >= 0
                );
            }
        );
    }
);


test('generates unique request IDs',
    async () => {

        await withTestServer(
            async (baseUrl, logs) => {

                const first = await sendRequest(
                    `${baseUrl}/success/123`
                );

                const second = await sendRequest(
                    `${baseUrl}/success/456`
                );


                assert.ok(
                    first.headers.get('X-Request-Id')
                );

                assert.ok(
                    second.headers.get('X-Request-Id')
                );

                assert.notEqual(
                    first.headers.get('X-Request-Id'),
                    second.headers.get('X-Request-Id')
                );

                assert.equal(logs.length, 2);
            }
        );
    }
);


test('uses warning and error log levels for failed requests',
    async () => {

        await withTestServer(
            async (baseUrl, logs) => {

                const notFound = await sendRequest(
                    `${baseUrl}/missing`
                );

                const failure = await sendRequest(
                    `${baseUrl}/failure`
                );


                assert.equal(notFound.status, 404);

                assert.equal(failure.status, 500);

                assert.equal(logs.length, 2);


                assert.equal(logs[0]!.level, 'warn');

                assert.equal(logs[0]!.statusCode, 404);


                assert.equal(logs[1]!.level, 'error');

                assert.equal(logs[1]!.statusCode, 500);
            }
        );
    }
);


test('does not log sensitive request data or trust incoming request IDs',
    async () => {

        await withTestServer(
            async (baseUrl, logs) => {

                const response = await sendRequest(

                    `${baseUrl}/success/private-id?token=secret-query`,

                    {
                        Authorization: 'Bearer secret-token',

                        Cookie: 'refreshToken=secret-cookie',

                        'X-Request-Id': 'untrusted-request-id'
                    }
                );


                assert.equal(response.status, 200);

                assert.equal(logs.length, 1);


                const serializedLogs =
                    JSON.stringify(logs);


                for (const value of [
                    'private-id',
                    'secret-query',
                    'secret-token',
                    'secret-cookie',
                    'untrusted-request-id'
                ]) {

                    assert.ok(
                        !serializedLogs.includes(value)
                    );
                }


                assert.notEqual(

                    response.headers.get('X-Request-Id'),

                    'untrusted-request-id'
                );
            }
        );
    }
);