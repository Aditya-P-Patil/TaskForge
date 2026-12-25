import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';

import express from 'express';

import {
    createRefreshCookieHelpers,
    REFRESH_COOKIE_NAME
} from '../utils/cookie.policy.js';

import {
    preventAuthCaching
} from '../middleware/authNoStore.middleware.js';


const TEST_TOKEN = 'a'.repeat(64);

const EXPIRY_SECONDS = 3600;


const makeRequest = async (
    isProduction: boolean,
    action: 'set' | 'clear' | 'error'
) => {

    const {
        setRefreshTokenCookie,
        clearRefreshTokenCookie
    } = createRefreshCookieHelpers(
        isProduction,
        EXPIRY_SECONDS
    );


    const app = express();

    app.use('/api/auth', preventAuthCaching);


    app.post('/api/auth/test', (_req, res) => {

        if (action === 'error') {

            res.status(401).json({
                success: false
            });

            return;
        }


        if (action === 'set') {

            setRefreshTokenCookie(
                res,
                TEST_TOKEN
            );

        } else {

            clearRefreshTokenCookie(res);
        }


        res.status(200).json({
            success: true
        });
    });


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
                method: 'POST',

                signal: AbortSignal.timeout(5000)
            }
        );


        await response.json();


        return {
            status: response.status,

            cookie: response.headers.get('set-cookie'),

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


test(
    'sets a protected refresh cookie in development',
    async () => {

        const result = await makeRequest(
            false,
            'set'
        );


        assert.equal(result.status, 200);

        const cookie = result.cookie;

        assert.ok(cookie);


        assert.ok(
            cookie.startsWith(
                `${REFRESH_COOKIE_NAME}=${TEST_TOKEN}`
            )
        );

        assert.match(cookie, /;\s*HttpOnly/i);

        assert.match(cookie, /;\s*SameSite=Lax/i);

        assert.match(cookie, /;\s*Path=\/api\/auth(?:;|$)/i);

        assert.match(cookie, /;\s*Max-Age=3600(?:;|$)/i);

        assert.doesNotMatch(cookie, /;\s*Secure(?:;|$)/i);

        assert.doesNotMatch(cookie, /;\s*Domain=/i);

        assert.equal(
            result.cacheControl,
            'no-store'
        );
    }
);


test(
    'requires Secure cookies in production',
    async () => {

        const result = await makeRequest(
            true,
            'set'
        );


        assert.equal(result.status, 200);

        const cookie = result.cookie;

        assert.ok(cookie);

        assert.match(cookie, /;\s*Secure(?:;|$)/i);

        assert.match(cookie, /;\s*HttpOnly/i);

        assert.match(cookie, /;\s*SameSite=Lax/i);

        assert.match(cookie, /;\s*Path=\/api\/auth(?:;|$)/i);

        assert.doesNotMatch(cookie, /;\s*Domain=/i);

        assert.equal(
            result.cacheControl,
            'no-store'
        );
    }
);


test(
    'clears the refresh cookie in development',
    async () => {

        const result = await makeRequest(
            false,
            'clear'
        );


        assert.equal(result.status, 200);

        const cookie = result.cookie;

        assert.ok(cookie);

        assert.ok(
            cookie.startsWith(
                `${REFRESH_COOKIE_NAME}=;`
            )
        );

        assert.match(cookie, /Expires=Thu, 01 Jan 1970/i);

        assert.match(cookie, /;\s*Path=\/api\/auth(?:;|$)/i);

        assert.match(cookie, /;\s*HttpOnly/i);

        assert.match(cookie, /;\s*SameSite=Lax/i);

        assert.doesNotMatch(cookie, /;\s*Secure(?:;|$)/i);

        assert.equal(
            result.cacheControl,
            'no-store'
        );
    }
);


test(
    'clears the refresh cookie securely in production',
    async () => {

        const result = await makeRequest(
            true,
            'clear'
        );


        assert.equal(result.status, 200);

        const cookie = result.cookie;

        assert.ok(cookie);

        assert.ok(
            cookie.startsWith(
                `${REFRESH_COOKIE_NAME}=;`
            )
        );

        assert.match(cookie, /Expires=Thu, 01 Jan 1970/i);

        assert.match(cookie, /;\s*Path=\/api\/auth(?:;|$)/i);

        assert.match(cookie, /;\s*Secure(?:;|$)/i);

        assert.match(cookie, /;\s*HttpOnly/i);

        assert.match(cookie, /;\s*SameSite=Lax/i);

        assert.equal(
            result.cacheControl,
            'no-store'
        );
    }
);


test(
    'prevents caching of authentication errors',
    async () => {

        const result = await makeRequest(
            false,
            'error'
        );


        assert.equal(result.status, 401);

        assert.equal(
            result.cacheControl,
            'no-store'
        );

        assert.equal(result.cookie, null);
    }
);