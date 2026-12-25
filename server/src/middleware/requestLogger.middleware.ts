import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';

import type { RequestHandler } from 'express';

import {
    logger,
    type Logger,
    type LogLevel
} from '../utils/logger.js';


export const createRequestLogger = (
    log: Logger = logger
): RequestHandler => {

    return (req, res, next) => {

        const requestId = randomUUID();

        const startTime = performance.now();

        let logged = false;


        res.locals.requestId = requestId;

        res.setHeader(
            'X-Request-Id',
            requestId
        );


        const writeRequestLog = (
            aborted: boolean
        ) => {

            if (logged) return;

            logged = true;

            const durationMs = Number(
                (
                    performance.now() - startTime
                ).toFixed(3)
            );


            const statusCode = aborted
                ? null
                : res.statusCode;


            const route =
                typeof req.route?.path === 'string'
                    ? req.route.path
                    : null;


            let level: LogLevel = 'info';


            if (aborted) {

                level = 'warn';

            } else if (
                statusCode !== null &&
                statusCode >= 500
            ) {

                level = 'error';

            } else if (
                statusCode !== null &&
                statusCode >= 400
            ) {

                level = 'warn';
            }


            log(
                level,

                aborted
                    ? 'http.request.aborted'
                    : 'http.request.completed',

                {
                    requestId,

                    method: req.method,

                    route,

                    statusCode,

                    durationMs
                }
            );
        };


        res.once('finish', () => {

            writeRequestLog(false);
        });


        res.once('close', () => {

            if (!res.writableFinished) {

                writeRequestLog(true);
            }
        });


        next();
    };
};


export const requestLogger =
    createRequestLogger();