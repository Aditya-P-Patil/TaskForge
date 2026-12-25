import { createServer } from 'node:http';

import { randomUUID } from 'node:crypto';

import {
    setTimeout as delay
} from 'node:timers/promises';

import { Server } from 'socket.io';

import {
    createSocketRedisAdapter
} from '../config/socketRedis.js';

import { z } from 'zod';

import {
    registerClusterEvent
} from '../realtime/clusterEvents.js';

type AdapterConnection = Awaited<
    ReturnType<typeof createSocketRedisAdapter>
>;


const checkCommunication = async (
    sender: Server,
    senderName: string,
    expectedResponse: string
) => {
    for (let attempt = 1; attempt <= 5; attempt++) {

        const responses =
            await sender.serverSideEmitWithAck(
                'diagnostic:ping',
                senderName
            );

        if (
            responses.length === 1 &&
            responses[0] === expectedResponse
        ) {
            console.log(
                `PASS: ${senderName} received ${expectedResponse}`
            );

            return;
        }

        await delay(250);
    }

    throw new Error(
        `Inter-server communication failed for ${senderName}`
    );
};


const run = async () => {

    const key =
        `taskforge:socket:diagnostic:${randomUUID()}`;

    let connectionA: AdapterConnection | undefined;

    let connectionB: AdapterConnection | undefined;

    let serverA: Server | undefined;

    let serverB: Server | undefined;


    try {
        connectionA =
            await createSocketRedisAdapter(key);

        connectionB =
            await createSocketRedisAdapter(key);


        serverA = new Server(createServer(), {
            adapter: connectionA.adapter,
            serveClient: false
        });

        serverB = new Server(createServer(), {
            adapter: connectionB.adapter,
            serveClient: false
        });


        serverA.on(
            'diagnostic:ping',
            (
                sender: string,
                acknowledge: (response: string) => void
            ) => {
                console.log(
                    `[Server A] Received ping from ${sender}`
                );

                acknowledge('PONG_FROM_A');
            }
        );


        serverB.on(
            'diagnostic:ping',
            (
                sender: string,
                acknowledge: (response: string) => void
            ) => {
                console.log(
                    `[Server B] Received ping from ${sender}`
                );

                acknowledge('PONG_FROM_B');
            }
        );


        console.log('\n--- Server A to Server B ---');

        await checkCommunication(
            serverA,
            'Server A',
            'PONG_FROM_B'
        );


        console.log('\n--- Server B to Server A ---');

        await checkCommunication(
            serverB,
            'Server B',
            'PONG_FROM_A'
        );

        console.log('\n--- Distributed event relay ---');

        const relaySchema = z.object({
            id: z.string().min(1)
        }).strict();

        const receivedA: string[] = [];

        const receivedB: string[] = [];

        const publishA = registerClusterEvent(
            serverA,
            'diagnostic:relay',
            relaySchema,

            async payload => {
                receivedA.push(payload.id);

                console.log(
                    `[Server A] Processed ${payload.id}`
                );
            },

            true
        );

        const publishB = registerClusterEvent(
            serverB,
            'diagnostic:relay',
            relaySchema,

            async payload => {
                receivedB.push(payload.id);

                console.log(
                    `[Server B] Processed ${payload.id}`
                );
            },

            true
        );

        await publishA({
            id: 'event-from-A'
        });

        await publishB({
            id: 'event-from-B'
        });

        const expected = [
            'event-from-A',
            'event-from-B'
        ];

        if (
            JSON.stringify(receivedA) !==
            JSON.stringify(expected) ||

            JSON.stringify(receivedB) !==
            JSON.stringify(expected)
        ) {
            throw new Error(
                'Distributed event relay test failed'
            );
        }

        console.log(
            'PASS: Both servers processed both events exactly once'
        );

        console.log('\n--- Invalid payload test ---');

        const invalidResponses =
            await serverA.serverSideEmitWithAck(
                'diagnostic:relay',
                { id: 123 }
            );

        if (
            invalidResponses.length !== 1 ||
            invalidResponses[0] !== false ||
            receivedA.length !== 2 ||
            receivedB.length !== 2
        ) {
            throw new Error(
                'Invalid payload validation test failed'
            );
        }

        console.log(
            'PASS: Invalid remote payload rejected'
        );

        console.log(
            '\nAll Socket.IO adapter tests passed!'
        );

    } finally {
        try {
            await Promise.all([
                serverA?.close(),
                serverB?.close()
            ]);

        } finally {
            connectionA?.close();
            connectionB?.close();
        }

        console.log(
            'Socket.IO diagnostic connections closed'
        );
    }
};


run().catch(error => {
    console.error(
        'Socket.IO adapter test failed:',
        error instanceof Error
            ? error.message
            : 'Unknown error'
    );

    process.exitCode = 1;
});