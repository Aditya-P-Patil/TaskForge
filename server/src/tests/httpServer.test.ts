import test from 'node:test';
import assert from 'node:assert/strict';

import { once } from 'node:events';
import { createConnection } from 'node:net';

import {
    createHttpServer
} from '../config/httpServer.js';


type Options = NonNullable<
    Parameters<typeof createHttpServer>[1]
>;


const withServer = async (
    options: Options,
    run: (port: number) => Promise<void>
) => {

    const server = createHttpServer(
        (_req, res) => {
            res.end('OK');
        },
        options
    );


    const listening = once(server, 'listening');

    server.listen(0, '127.0.0.1');

    await listening;


    try {

        const address = server.address();

        assert.ok(
            address &&
            typeof address !== 'string'
        );

        await run(address.port);

    } finally {

        await new Promise<void>(
            (resolve, reject) => {

                server.close(error => {

                    if (error) {
                        reject(error);
                    } else {
                        resolve();
                    }

                });

                server.closeAllConnections();

            }
        );
    }
};


const rawRequest = (
    port: number,
    request: string
): Promise<string> => {

    return new Promise((resolve, reject) => {

        const socket = createConnection({
            host: '127.0.0.1',
            port
        });

        let response = '';

        socket.setEncoding('utf8');

        socket.setTimeout(5000, () => {

            socket.destroy(
                new Error('No HTTP response received')
            );

        });


        socket.once('connect', () => {
            socket.write(request);
        });


        socket.on('data', chunk => {

            response += chunk;

            if (response.includes('\r\n')) {

                resolve(response);

                socket.destroy();

            }

        });


        socket.once('error', reject);

        socket.once('close', () => {

            reject(
                new Error(
                    'Socket closed before HTTP response'
                )
            );

        });

    });
};


// TEST 1

test(
    'configures production HTTP timeouts',
    () => {

        const server = createHttpServer(
            (_req, res) => res.end()
        );

        assert.equal(
            server.requestTimeout,
            30_000
        );

        assert.equal(
            server.headersTimeout,
            10_000
        );

        assert.equal(
            server.keepAliveTimeout,
            5_000
        );

    }
);


// TEST 2

test(
    'accepts normal HTTP requests',
    async () => {

        await withServer({}, async port => {

            const response = await fetch(
                `http://127.0.0.1:${port}`,
                {
                    signal: AbortSignal.timeout(5000)
                }
            );

            assert.equal(response.status, 200);

            assert.equal(
                await response.text(),
                'OK'
            );

        });

    }
);


// TEST 3

test(
    'rejects oversized HTTP headers',
    async () => {

        await withServer(
            {
                maxHeaderSize: 1024
            },
            async port => {

                const response = await rawRequest(
                    port,
                    'GET / HTTP/1.1\r\n' +
                    'Host: localhost\r\n' +
                    'X-Test: ' +
                    'a'.repeat(2048) +
                    '\r\n\r\n'
                );

                assert.match(
                    response,
                    /^HTTP\/1\.1 431\b/
                );

            }
        );

    }
);


// TEST 4

test(
    'rejects incomplete HTTP headers',
    async () => {

        await withServer(
            {
                headersTimeout: 500,
                requestTimeout: 1500,
                connectionsCheckingInterval: 100
            },
            async port => {

                const response = await rawRequest(
                    port,
                    'GET / HTTP/1.1\r\n' +
                    'Host: localhost\r\n'
                );

                assert.match(
                    response,
                    /^HTTP\/1\.1 408\b/
                );

            }
        );

    }
);