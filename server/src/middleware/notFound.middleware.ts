import type { RequestHandler } from 'express';
import { AppError } from '../utils/AppError.js';

export const notFound: RequestHandler = (
    req,
    res,
    next
) => {
    next(
        new AppError(
            `Route ${req.method} ${req.path} not found`,
            404,
            'ROUTE_NOT_FOUND'
        )
    );
};