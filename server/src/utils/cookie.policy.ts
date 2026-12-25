import type {
    Response,
    CookieOptions
} from 'express';

export const REFRESH_COOKIE_NAME =
    'taskforge_refresh';

export const createRefreshCookieHelpers = (
    isProduction: boolean,
    expiresInSeconds: number
) => {

    const cookieOptions: CookieOptions = {

        httpOnly: true,

        secure: isProduction,

        sameSite: 'lax',

        path: '/api/auth'
    };

    const setRefreshTokenCookie = (
        res: Response,
        token: string
    ): void => {

        res.cookie(REFRESH_COOKIE_NAME, token, {
            ...cookieOptions,

            maxAge: expiresInSeconds * 1000
        });
    };

    const clearRefreshTokenCookie = (
        res: Response
    ): void => {

        res.clearCookie(
            REFRESH_COOKIE_NAME,
            cookieOptions
        );
    };

    return {
        setRefreshTokenCookie,
        clearRefreshTokenCookie
    };
};