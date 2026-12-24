import { createServer } from 'node:http';

import app from './app.js';

import {
    connectDatabase,
    disconnectDatabase
} from './config/database.js';

import { env } from './config/env.js';

import {
    createSocketServer
} from './realtime/socket.js';

const PORT = env.PORT;

const startServer = async () => {

    try {

        await connectDatabase();

        const server = createServer(app);

        const io = createSocketServer(server);

        server.listen(PORT, () => {

            console.log(
                `TaskForge server running on port ${PORT}`
            );

            console.log(
                'Socket.IO server initialized'
            );
        });

        let shuttingDown = false;

        const shutdown = (signal: string) => {

            if (shuttingDown) return;

            shuttingDown = true;

            console.log(
                `${signal} received. Shutting down...`
            );

            const timeout = setTimeout(() => {
                process.exit(1);
            }, 10000);

            io.close(async error => {

                try {

                    await disconnectDatabase();

                    clearTimeout(timeout);

                    process.exit(error ? 1 : 0);

                } catch (error) {

                    console.error(
                        'Shutdown failed:',
                        error
                    );

                    process.exit(1);
                }
            });
        };

        process.on(
            'SIGINT',
            () => shutdown('SIGINT')
        );

        process.on(
            'SIGTERM',
            () => shutdown('SIGTERM')
        );

    } catch (error) {

        console.error(
            'Failed to start TaskForge:',
            error
        );

        await disconnectDatabase()
            .catch(console.error);

        process.exit(1);
    }
};

startServer();