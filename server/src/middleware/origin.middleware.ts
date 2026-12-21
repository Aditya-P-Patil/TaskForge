import type { RequestHandler } from 'express';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const allowedOrigin = new URL(env.CLIENT_URL).origin;

export const verifyOrigin: RequestHandler = (
    req,
    res,
    next
) => {
    const origin = req.get('origin');

    if (origin !== allowedOrigin) {
        next(
            new AppError(
                'Request origin is not allowed',
                403,
                'INVALID_ORIGIN'
            )
        );

        return;
    }

    next();
};