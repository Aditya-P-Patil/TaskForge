import test from 'node:test';
import assert from 'node:assert/strict';

import { createServer } from 'node:http';
import { once } from 'node:events';

import express from 'express';

import { AppError } from '../utils/AppError.js';

import {
    createLogger
} from '../utils/logger.js';

import {
    createRequestLogger
} from '../middleware/requestLogger.middleware.js';

import {
    createErrorHandler
} from '../middleware/error.middleware.js';

import {
    notFound
} from '../middleware/notFound.middleware.js';


type LogRecord = Record<string, unknown>;


const runScenario = async (

    path: string,

    expectedStatus: number,

    expectedCode: string,

    options: RequestInit = {}

) => {

    const logs: LogRecord[] = [];


    const log = createLogger(line => {

        logs.push(
            JSON.parse(line) as LogRecord
        );
    });


    const app = express();


    app.use(createRequestLogger(log));

    app.use(express.json({
        limit: '100b'
    }));


    app.get('/validation', () => {

        throw new AppError(
            'Validation failed',
            400,
            'VALIDATION_ERROR',
            {
                field: 'name'
            }
        );
    });


    app.get('/unexpected', () => {

        throw Object.assign(

            new Error('private-database-secret'),

            {
                code: 'ECONNREFUSED'
            }
        );
    });


    app.get('/internal', () => {

        throw new AppError(
            'private-internal-secret',
            500,
            'PRIVATE_FAILURE',
            {
                secret: 'private-details-secret'
            }
        );
    });


    app.post('/echo', (_req, res) => {

        res.json({
            success: true
        });
    });


    app.use(notFound);

    app.use(createErrorHandler(log));


    const server = createServer(app);

    server.listen(0, '127.0.0.1');


    try {

        await once(server, 'listening');

        const address = server.address();

        assert.ok(
            address &&
            typeof address !== 'string'
        );


        const headers = new Headers(
            options.headers
        );

        headers.set('Connection', 'close');


        const response = await fetch(

            `http://127.0.0.1:${address.port}${path}`,

            {
                ...options,

                headers,

                signal: AbortSignal.timeout(5000)
            }
        );


        const body =
            await response.json() as LogRecord;


        const requestId =
            response.headers.get('X-Request-Id');


        assert.equal(response.status, expectedStatus);

        assert.equal(body.success, false);

        assert.equal(body.code, expectedCode);

        assert.ok(requestId);

        assert.equal(body.requestId, requestId);

        assert.equal(body.stack, undefined);


        const errorLogs = logs.filter(record =>

            record.event === 'http.error.handled'
        );


        const requestLogs = logs.filter(record =>

            record.event === 'http.request.completed'
        );


        assert.equal(errorLogs.length, 1);

        assert.equal(requestLogs.length, 1);


        const errorLog = errorLogs[0]!;

        const requestLog = requestLogs[0]!;


        assert.equal(
            errorLog.requestId,
            requestId
        );

        assert.equal(
            requestLog.requestId,
            requestId
        );

        assert.equal(
            errorLog.statusCode,
            expectedStatus
        );

        assert.equal(
            errorLog.level,

            expectedStatus >= 500
                ? 'error'
                : 'warn'
        );


        return {
            body,
            logs,
            errorLog
        };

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


test('preserves application validation errors',
    async () => {

        const result = await runScenario(
            '/validation',
            400,
            'VALIDATION_ERROR'
        );


        assert.equal(
            result.body.message,
            'Validation failed'
        );

        assert.deepEqual(
            result.body.details,
            {
                field: 'name'
            }
        );
    }
);


test('protects unexpected internal error information',
    async () => {

        const result = await runScenario(
            '/unexpected',
            500,
            'INTERNAL_ERROR'
        );


        assert.equal(
            result.body.message,
            'Internal server error'
        );

        assert.equal(
            result.errorLog.causeCode,
            'ECONNREFUSED'
        );

        assert.ok(
            !JSON.stringify(result)
                .includes('private-database-secret')
        );
    }
);


test('protects server-side AppError information',
    async () => {

        const result = await runScenario(
            '/internal',
            500,
            'INTERNAL_ERROR'
        );


        assert.equal(
            result.body.message,
            'Internal server error'
        );

        assert.equal(
            result.body.details,
            undefined
        );

        assert.ok(
            !JSON.stringify(result)
                .includes('private-internal-secret')
        );

        assert.ok(
            !JSON.stringify(result)
                .includes('private-details-secret')
        );
    }
);


test('handles malformed JSON requests',
    async () => {

        await runScenario(
            '/echo',
            400,
            'INVALID_JSON',
            {
                method: 'POST',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: '{"invalid":'
            }
        );
    }
);


test('handles oversized request bodies',
    async () => {

        await runScenario(
            '/echo',
            413,
            'PAYLOAD_TOO_LARGE',
            {
                method: 'POST',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify({
                    value: 'a'.repeat(200)
                })
            }
        );
    }
);


test('handles unknown routes without exposing raw paths',
    async () => {

        const result = await runScenario(
            '/unknown/private-path',
            404,
            'ROUTE_NOT_FOUND'
        );


        assert.equal(
            result.body.message,
            'Route not found'
        );

        assert.ok(
            !JSON.stringify(result)
                .includes('private-path')
        );
    }
);