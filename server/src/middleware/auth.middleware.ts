import type { RequestHandler } from 'express';
import { verifyAccessToken } from '../utils/token.js';
import { AppError } from '../utils/AppError.js';

export const authenticate: RequestHandler = (
    req,
    res,
    next
) => {
    const authorization = req.get('authorization');

    if (!authorization?.startsWith('Bearer ')) {
        next(
            new AppError(
                'Authentication required',
                401,
                'UNAUTHORIZED'
            )
        );

        return;
    }

    const token = authorization.slice(7);

    try {
        req.userId = verifyAccessToken(token);
    } catch {
        next(
            new AppError(
                'Invalid or expired access token',
                401,
                'INVALID_ACCESS_TOKEN'
            )
        );

        return;
    }

    next();
};