import { rateLimit } from 'express-rate-limit';

export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: 'draft-7',
    legacyHeaders: false,

    message: {
        success: false,
        message: 'Too many requests. Try again later.',
        code: 'RATE_LIMIT_EXCEEDED'
    }
});

export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-7',
    legacyHeaders: false,

    message: {
        success: false,
        message: 'Too many authentication attempts.',
        code: 'AUTH_RATE_LIMIT_EXCEEDED'
    }
});