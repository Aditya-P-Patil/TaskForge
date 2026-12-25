import { createServer } from 'node:http';

import app from './app.js';

import {
    connectDatabase,
    disconnectDatabase
} from './config/database.js';

import {
    connectRedis,
    disconnectRedis
} from './config/redis.js';

import {
    createSocketRedisAdapter
} from './config/socketRedis.js';

import { env } from './config/env.js';

import {
    createSocketServer
} from './realtime/socket.js';


const PORT = env.PORT;


type SocketRedisConnection = Awaited<
    ReturnType<typeof createSocketRedisAdapter>
>;


const startServer = async () => {

    let socketRedis:
        SocketRedisConnection | undefined;

    let io:
        ReturnType<typeof createSocketServer>
        | undefined;


    try {

        await connectDatabase();

        connectRedis();


        if (env.SOCKET_REDIS_ADAPTER_ENABLED) {

            socketRedis =
                await createSocketRedisAdapter();
        }


        const server = createServer(app);


        const socketServer = createSocketServer(
            server,
            socketRedis?.adapter
        );

        io = socketServer;


        let shuttingDown = false;


        if (socketRedis) {

            await socketRedis.verifyConnections();


            socketRedis.watchHealth(() => {

                if (shuttingDown) return;

                console.error(
                    '[Server] Required Redis adapter unavailable'
                );

                console.error(
                    '[Server] Exiting to prevent incomplete distributed operation'
                );

                process.exit(1);
            });
        }


        await new Promise<void>((resolve, reject) => {

            server.once('error', reject);

            server.listen(PORT, () => {

                server.off('error', reject);

                resolve();
            });
        });


        console.log(
            `TaskForge server running on port ${PORT}`
        );

        console.log(
            'Socket.IO server initialized'
        );


        const shutdown = async (
            signal: string
        ) => {

            if (shuttingDown) return;

            shuttingDown = true;


            console.log(
                `${signal} received. Shutting down...`
            );


            const timeout = setTimeout(() => {
                process.exit(1);
            }, 10000);


            let exitCode = 0;


            try {

                await socketServer.close();

                console.log(
                    'Socket.IO server closed'
                );

            } catch (error) {

                console.error(
                    'Socket.IO shutdown failed:',
                    error
                );

                exitCode = 1;

            } finally {

                socketRedis?.close();

                disconnectRedis();

                try {

                    await disconnectDatabase();

                } catch (error) {

                    console.error(
                        'Database shutdown failed:',
                        error
                    );

                    exitCode = 1;
                }

                clearTimeout(timeout);

                process.exit(exitCode);
            }
        };


        process.once('SIGINT', () => {
            void shutdown('SIGINT');
        });


        process.once('SIGTERM', () => {
            void shutdown('SIGTERM');
        });

    } catch (error) {

        console.error(
            'Failed to start TaskForge:',
            error
        );


        if (io) {
            await io.close().catch(console.error);
        }


        socketRedis?.close();

        disconnectRedis();


        await disconnectDatabase()
            .catch(console.error);


        process.exit(1);
    }
};


startServer();