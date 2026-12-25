import type {
    ErrorRequestHandler
} from 'express';

import { AppError } from '../utils/AppError.js';

import {
    logger,
    type Logger
} from '../utils/logger.js';

import {
    getSafeErrorCode
} from '../utils/safeErrorCode.js';


export const createErrorHandler = (
    log: Logger = logger
): ErrorRequestHandler => {

    return (error, req, res, next) => {

        const requestId =
            typeof res.locals.requestId === 'string'
                ? res.locals.requestId
                : null;


        if (res.headersSent) {

            log(
                'error',
                'http.error.after_headers',
                {
                    requestId,

                    causeCode:
                        getSafeErrorCode(error)
                }
            );


            next(
                new Error('Response already started')
            );

            return;
        }


        let statusCode = 500;

        let code = 'INTERNAL_ERROR';

        let message = 'Internal server error';

        let category = 'unexpected_error';

        let details: unknown;


        if (
            error instanceof AppError &&
            Number.isInteger(error.statusCode) &&
            error.statusCode >= 400 &&
            error.statusCode <= 599
        ) {

            statusCode = error.statusCode;

            category = 'application_error';


            if (statusCode < 500) {

                code = error.code;

                message = error.message;

                details = error.details;
            }

        } else if (

            error instanceof SyntaxError &&
            'status' in error &&
            error.status === 400

        ) {

            statusCode = 400;

            code = 'INVALID_JSON';

            message = 'Invalid JSON request body';

            category = 'invalid_json';

        } else if (

            error instanceof Error &&
            'type' in error &&
            error.type === 'entity.too.large' &&
            'status' in error &&
            error.status === 413

        ) {

            statusCode = 413;

            code = 'PAYLOAD_TOO_LARGE';

            message = 'Request body is too large';

            category = 'payload_too_large';
        }


        const logCode =
            /^[A-Z][A-Z0-9_]{0,63}$/.test(code)
                ? code
                : 'APPLICATION_ERROR';


        log(

            statusCode >= 500
                ? 'error'
                : 'warn',

            'http.error.handled',

            {
                requestId,

                method: req.method,

                statusCode,

                category,

                code: logCode,

                causeCode:
                    getSafeErrorCode(error)
            }
        );


        res.status(statusCode).json({

            success: false,

            message,

            code,

            requestId,

            ...(details !== undefined && {
                details
            })
        });
    };
};


export const errorHandler =
    createErrorHandler();