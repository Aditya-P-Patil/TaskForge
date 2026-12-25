import test from 'node:test';
import assert from 'node:assert/strict';

import { once } from 'node:events';
import { createServer } from 'node:http';

import express from 'express';

import {
    createOriginVerifier
} from '../middleware/origin.policy.js';

import {
    createErrorHandler
} from '../middleware/error.middleware.js';

import {
    createRequestLogger
} from '../middleware/requestLogger.middleware.js';

import {
    preventAuthCaching
} from '../middleware/authNoStore.middleware.js';


const ALLOWED_ORIGIN =
    'https://app.taskforge.example';


const silentLogger = () => {};


const makeRequest = async (
    method: string,
    headers: Record<string, string> = {}
) => {

    const app = express();

    let controllerReached = false;


    app.use(
        createRequestLogger(silentLogger)
    );


    app.use(
        '/api/auth',
        preventAuthCaching,
        createOriginVerifier(ALLOWED_ORIGIN)
    );


    app.use('/api/auth', (_req, res) => {

        controllerReached = true;

        res.status(200).json({
            success: true
        });
    });


    app.use(
        createErrorHandler(silentLogger)
    );


    const server = createServer(app);

    const listening = once(server, 'listening');

    server.listen(0, '127.0.0.1');

    await listening;


    try {

        const address = server.address();

        assert.ok(
            address &&
            typeof address !== 'string'
        );


        const response = await fetch(
            `http://127.0.0.1:${address.port}/api/auth/test`,
            {
                method,
                headers,

                signal: AbortSignal.timeout(5000)
            }
        );


        const body = method === 'HEAD'
            ? null
            : await response.json();


        return {

            status: response.status,

            body,

            controllerReached,

            requestId:
                response.headers.get('x-request-id'),

            cacheControl:
                response.headers.get('cache-control')
        };

    } finally {

        await new Promise<void>((resolve, reject) => {

            server.close(error => {

                if (error) {
                    reject(error);
                    return;
                }

                resolve();
            });

            server.closeAllConnections();
        });
    }
};


const assertRejected = (
    result: Awaited<ReturnType<typeof makeRequest>>
) => {

    assert.equal(result.status, 403);

    assert.equal(result.body.success, false);

    assert.equal(
        result.body.code,
        'INVALID_ORIGIN'
    );

    assert.equal(
        result.controllerReached,
        false
    );

    assert.ok(result.requestId);

    assert.equal(
        result.body.requestId,
        result.requestId
    );

    assert.equal(
        result.cacheControl,
        'no-store'
    );
};


test(
    'accepts the exact trusted origin',
    async () => {

        const result = await makeRequest('POST', {
            Origin: ALLOWED_ORIGIN
        });

        assert.equal(result.status, 200);

        assert.equal(
            result.controllerReached,
            true
        );
    }
);


test(
    'rejects requests without an origin',
    async () => {

        assertRejected(
            await makeRequest('POST')
        );
    }
);


test(
    'rejects null origins',
    async () => {

        assertRejected(
            await makeRequest('POST', {
                Origin: 'null'
            })
        );
    }
);


test(
    'rejects untrusted origins',
    async () => {

        assertRejected(
            await makeRequest('POST', {
                Origin: 'https://untrusted.example'
            })
        );
    }
);


test(
    'rejects similar-looking domains',
    async () => {

        assertRejected(
            await makeRequest('POST', {
                Origin:
                    'https://app.taskforge.example.untrusted.example'
            })
        );
    }
);


test(
    'rejects origins with a different scheme',
    async () => {

        assertRejected(
            await makeRequest('POST', {
                Origin:
                    'http://app.taskforge.example'
            })
        );
    }
);


test(
    'rejects origins with a different port',
    async () => {

        assertRejected(
            await makeRequest('POST', {
                Origin:
                    'https://app.taskforge.example:8443'
            })
        );
    }
);


test(
    'rejects combined origin values',
    async () => {

        assertRejected(
            await makeRequest('POST', {
                Origin:
                    `${ALLOWED_ORIGIN}, https://untrusted.example`
            })
        );
    }
);


test(
    'does not substitute Referer for a missing Origin',
    async () => {

        assertRejected(
            await makeRequest('POST', {
                Referer: `${ALLOWED_ORIGIN}/dashboard`
            })
        );
    }
);


test(
    'allows safe HTTP methods without an origin',
    async () => {

        for (const method of [
            'GET',
            'HEAD',
            'OPTIONS'
        ]) {

            const result = await makeRequest(method);

            assert.equal(result.status, 200);

            assert.equal(
                result.controllerReached,
                true
            );
        }
    }
);


test(
    'protects other state-changing HTTP methods',
    async () => {

        for (const method of [
            'PUT',
            'PATCH',
            'DELETE'
        ]) {

            assertRejected(
                await makeRequest(method)
            );

            const trusted = await makeRequest(
                method,
                {
                    Origin: ALLOWED_ORIGIN
                }
            );

            assert.equal(trusted.status, 200);
        }
    }
);