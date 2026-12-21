import type { ErrorRequestHandler } from 'express';
import { AppError } from '../utils/AppError.js';
import { env } from '../config/env.js';

export const errorHandler: ErrorRequestHandler = (
    error,
    req,
    res,
    next
) => {
    if (res.headersSent) {
        next(error);
        return;
    }

    if (error instanceof AppError) {
        res.status(error.statusCode).json({
            success: false,
            message: error.message,
            code: error.code,
            ...(error.details !== undefined && {
                details: error.details
            })
        });

        return;
    }

    if (
        error instanceof SyntaxError &&
        'status' in error &&
        error.status === 400
    ) {
        res.status(400).json({
            success: false,
            message: 'Invalid JSON request body',
            code: 'INVALID_JSON'
        });

        return;
    }

    console.error('Unhandled error:', error);

    res.status(500).json({
        success: false,
        message: 'Internal server error',
        code: 'INTERNAL_ERROR',

        ...(env.NODE_ENV === 'development' && {
            stack: error instanceof Error
                ? error.stack
                : undefined
        })
    });
};