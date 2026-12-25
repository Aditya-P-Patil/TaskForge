import test from 'node:test';
import assert from 'node:assert/strict';

import { once } from 'node:events';

import { createServer } from 'node:http';

import { setTimeout as delay }
    from 'node:timers/promises';

import express from 'express';

import {

    createHealthRouter

} from '../modules/health/health.policy.js';


type Options = Parameters<
    typeof createHealthRouter
>[0];


type ProbeResult = {

    status: number;

    body: {
        status: string;
    };

    cacheControl: string | null;
};


const withHealthApp = async (

    options: Options,

    run: (
        request: (
            path: string
        ) => Promise<ProbeResult>
    ) => Promise<void>

) => {

    const app = express();


    app.use(
        '/health',
        createHealthRouter(options)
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


        await run(async path => {

            const response = await fetch(

                `http://127.0.0.1:${address.port}/health/${path}`,

                {

                    signal:
                        AbortSignal.timeout(5000)
                }
            );


            return {

                status: response.status,

                body: await response.json(),

                cacheControl:
                    response.headers.get(
                        'cache-control'
                    )
            };
        });

    } finally {

        await new Promise<void>((resolve, reject) => {

            server.close(error => {

                if (error) {

                    reject(error);

                } else {

                    resolve();
                }
            });


            server.closeAllConnections();
        });
    }
};


test(
    'liveness does not depend on infrastructure',
    async () => {

        let calls = 0;


        await withHealthApp({

            isAcceptingTraffic: () => false,

            checks: [

                () => {

                    calls++;

                    return false;
                }
            ]

        }, async request => {

            const result = await request('live');


            assert.equal(result.status, 200);

            assert.equal(
                result.body.status,
                'alive'
            );

            assert.equal(calls, 0);

            assert.equal(
                result.cacheControl,
                'no-store'
            );
        });
    }
);


test(
    'rejects readiness before startup completes',
    async () => {

        await withHealthApp({

            isAcceptingTraffic: () => false,

            checks: [() => true]

        }, async request => {

            const result = await request('ready');


            assert.equal(result.status, 503);

            assert.equal(
                result.body.status,
                'not_ready'
            );
        });
    }
);


test(
    'reports readiness when all dependencies are healthy',
    async () => {

        await withHealthApp({

            isAcceptingTraffic: () => true,

            checks: [
                () => true,
                async () => true
            ]

        }, async request => {

            const result = await request('ready');


            assert.equal(result.status, 200);

            assert.equal(
                result.body.status,
                'ready'
            );

            assert.equal(
                result.cacheControl,
                'no-store'
            );
        });
    }
);


test(
    'rejects readiness when a dependency is unavailable',
    async () => {

        await withHealthApp({

            isAcceptingTraffic: () => true,

            checks: [
                () => true,
                () => false
            ]

        }, async request => {

            assert.equal(
                (await request('ready')).status,
                503
            );

            assert.equal(
                (await request('live')).status,
                200
            );
        });
    }
);


test(
    'handles dependency exceptions safely',
    async () => {

        await withHealthApp({

            isAcceptingTraffic: () => true,

            checks: [

                () => {

                    throw new Error(
                        'Diagnostic internal error'
                    );
                }
            ]

        }, async request => {

            const result = await request('ready');


            assert.equal(result.status, 503);

            assert.deepEqual(result.body, {

                status: 'not_ready'
            });
        });
    }
);


test(
    'bounds slow probes and shares the pending check',
    async () => {

        let calls = 0;


        let resolveCheck:
            (value: boolean) => void = () => {};


        const pending = new Promise<boolean>(
            resolve => {

                resolveCheck = resolve;
            }
        );


        await withHealthApp({

            isAcceptingTraffic: () => true,

            timeoutMs: 50,

            checks: [

                () => {

                    calls++;

                    return calls === 1
                        ? pending
                        : true;
                }
            ]

        }, async request => {

            try {

                const first = await request('ready');

                assert.equal(first.status, 503);


                const second = await request('ready');

                assert.equal(second.status, 503);


                assert.equal(calls, 1);

            } finally {

                resolveCheck(true);
            }


            await delay(0);


            const recovered = await request('ready');


            assert.equal(recovered.status, 200);

            assert.equal(calls, 2);
        });
    }
);


test(
    'rejects readiness when shutdown begins during a probe',
    async () => {

        let acceptingTraffic = true;


        await withHealthApp({

            isAcceptingTraffic:
                () => acceptingTraffic,

            checks: [

                async () => {

                    acceptingTraffic = false;

                    return true;
                }
            ]

        }, async request => {

            const result = await request('ready');


            assert.equal(result.status, 503);

            assert.equal(
                result.body.status,
                'not_ready'
            );
        });
    }
);