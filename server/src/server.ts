import 'dotenv/config';
import app from './app.js';

import {
    connectDatabase,
    disconnectDatabase
} from './config/database.js';

const PORT = Number(process.env.PORT) || 5000;

const startServer = async () => {
    try {
        await connectDatabase();

        const server = app.listen(PORT, () => {
            console.log(`TaskForge server running on port ${PORT}`);
        });

        let shuttingDown = false;

        const shutdown = (signal: string) => {
            if (shuttingDown) return;
            shuttingDown = true;

            console.log(`${signal} received. Shutting down...`);

            const timeout = setTimeout(() => {
                process.exit(1);
            }, 10000);

            server.close(async (error) => {
                try {
                    await disconnectDatabase();
                    clearTimeout(timeout);
                    process.exit(error ? 1 : 0);
                } catch (error) {
                    console.error('Shutdown failed:', error);
                    process.exit(1);
                }
            });
        };

        process.on('SIGINT', () => shutdown('SIGINT'));
        process.on('SIGTERM', () => shutdown('SIGTERM'));

    } catch (error) {
        console.error('Failed to start TaskForge:', error);
        await disconnectDatabase().catch(console.error);
        process.exit(1);
    }
};

startServer();