import {
    createHttpServer
} from './config/httpServer.js';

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

import {
    logger,
    exitLogger
} from './utils/logger.js';

import {
    getSafeErrorCode
} from './utils/safeErrorCode.js';

import {
    initializeRateLimiters,
    closeRateLimiters
} from './middleware/rateLimit.middleware.js';

import {
    markServerReady,
    markServerNotReady
} from './modules/health/health.routes.js';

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

    let startupStage = 'initialization';


    try {

        logger('info', 'server.starting', {

            port: PORT,

            environment: env.NODE_ENV,

            distributedMode:
                env.SOCKET_REDIS_ADAPTER_ENABLED
        });


        startupStage = 'database_connection';

        await connectDatabase();


        startupStage = 'cache_initialization';

        connectRedis();

        startupStage = 'rate_limit_initialization';

        await initializeRateLimiters();


        if (env.SOCKET_REDIS_ADAPTER_ENABLED) {

            startupStage = 'redis_adapter_connection';

            socketRedis =
                await createSocketRedisAdapter();
        }


        startupStage = 'socket_initialization';

        const server = createHttpServer(app);

        const socketServer = createSocketServer(
            server,
            socketRedis?.adapter
        );

        io = socketServer;


        let shuttingDown = false;


        if (socketRedis) {

            startupStage = 'redis_adapter_verification';

            await socketRedis.verifyConnections();


            socketRedis.watchHealth(() => {

                if (shuttingDown) return;

                markServerNotReady();

                exitLogger(
                    'error',
                    'server.distributed_adapter_unavailable',
                    {
                        action: 'terminate_process',

                        exitCode: 1
                    }
                );

                process.exit(1);
            });
        }


        startupStage = 'http_listen';


        await new Promise<void>((resolve, reject) => {

            server.once('error', reject);

            server.listen(PORT, () => {

                server.off('error', reject);

                resolve();
            });
        });

        markServerReady(
            socketRedis?.verifyConnections
        );

        logger('info', 'server.started', {

            port: PORT,

            environment: env.NODE_ENV,

            distributedMode:
                env.SOCKET_REDIS_ADAPTER_ENABLED
        });


        logger('info', 'socket.initialized', {

            distributedMode:
                env.SOCKET_REDIS_ADAPTER_ENABLED
        });


        const shutdown = async (
            signal: string
        ) => {

            if (shuttingDown) return;

            shuttingDown = true;

            markServerNotReady();


            logger('info', 'server.shutdown.started', {

                signal
            });


            const timeout = setTimeout(() => {

                exitLogger(
                    'error',
                    'server.shutdown.timeout',
                    {
                        exitCode: 1
                    }
                );

                process.exit(1);

            }, 10000);


            let exitCode = 0;


            try {

                await socketServer.close();

                logger('info', 'socket.closed');

            } catch {

                logger(
                    'error',
                    'socket.shutdown_failed'
                );

                exitCode = 1;

            } finally {

                socketRedis?.close();

                closeRateLimiters();

                disconnectRedis();


                try {

                    await disconnectDatabase();

                } catch {

                    logger(
                        'error',
                        'database.shutdown_failed'
                    );

                    exitCode = 1;
                }


                clearTimeout(timeout);


                exitLogger(

                    exitCode === 0
                        ? 'info'
                        : 'error',

                    'server.shutdown.completed',

                    {
                        signal,
                        exitCode
                    }
                );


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

        markServerNotReady();

        logger('error', 'server.startup_failed', {

            stage: startupStage,

            causeCode:
                getSafeErrorCode(error)
        });


        if (io) {

            await io.close().catch(() => {

                logger(
                    'error',
                    'socket.shutdown_failed'
                );
            });
        }


        socketRedis?.close();

        closeRateLimiters();

        disconnectRedis();


        await disconnectDatabase()
            .catch(() => {

                logger(
                    'error',
                    'database.shutdown_failed'
                );
            });


        exitLogger('error', 'server.terminated', {

            stage: startupStage,

            causeCode:
                getSafeErrorCode(error),

            exitCode: 1
        });


        process.exit(1);
    }
};


startServer();