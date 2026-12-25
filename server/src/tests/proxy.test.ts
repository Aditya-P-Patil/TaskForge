import test from 'node:test';
import assert from 'node:assert/strict';

import { createServer } from 'node:http';
import { once } from 'node:events';

import express from 'express';

import {
    configureTrustProxy
} from '../config/http.js';


type ProxyResponse = {
    ip: string;
    protocol: string;
};


const requestWithForwardedHeaders = async (
    trustedProxyIp?: string
): Promise<ProxyResponse> => {

    const app = express();

    configureTrustProxy(
        app,
        trustedProxyIp
    );

    app.get('/', (req, res) => {

        res.json({
            ip: req.ip,
            protocol: req.protocol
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


        const response = await fetch(

            `http://127.0.0.1:${address.port}/`,

            {
                headers: {
                    'X-Forwarded-For': '203.0.113.10',
                    'X-Forwarded-Proto': 'https',
                    Connection: 'close'
                },

                signal: AbortSignal.timeout(5000)
            }
        );

        assert.equal(response.status, 200);

        return await response.json() as ProxyResponse;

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


test('ignores forwarded headers when proxy trust is disabled',
    async () => {

        const result =
            await requestWithForwardedHeaders();

        assert.equal(result.ip, '127.0.0.1');

        assert.equal(result.protocol, 'http');
    }
);


test('ignores forwarded headers from an untrusted proxy',
    async () => {

        const result =
            await requestWithForwardedHeaders(
                '192.0.2.10'
            );

        assert.equal(result.ip, '127.0.0.1');

        assert.equal(result.protocol, 'http');
    }
);


test('accepts forwarded headers from a trusted proxy',
    async () => {

        const result =
            await requestWithForwardedHeaders(
                '127.0.0.1'
            );

        assert.equal(result.ip, '203.0.113.10');

        assert.equal(result.protocol, 'https');
    }
);