import type { Response, CookieOptions } from 'express';
import { env } from '../config/env.js';

export const REFRESH_COOKIE_NAME = 'taskforge_refresh';

const cookieOptions: CookieOptions = {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/auth'
};

export const setRefreshTokenCookie = (
    res: Response,
    token: string
) => {
    res.cookie(REFRESH_COOKIE_NAME, token, {
        ...cookieOptions,
        maxAge: env.REFRESH_TOKEN_EXPIRES_IN * 1000
    });
};

export const clearRefreshTokenCookie = (
    res: Response
) => {
    res.clearCookie(
        REFRESH_COOKIE_NAME,
        cookieOptions
    );
};