import type { RequestHandler } from 'express';

import type {
    RegisterInput,
    LoginInput
} from './auth.types.js';

import {
    registerUser,
    loginUser,
    refreshSession,
    logoutUser,
    logoutAllSessions,
    getCurrentUser
} from './auth.service.js';

import {
    REFRESH_COOKIE_NAME,
    setRefreshTokenCookie,
    clearRefreshTokenCookie
} from '../../utils/cookie.js';

import { AppError } from '../../utils/AppError.js';

export const registerController: RequestHandler =
    async (req, res) => {

        const input: RegisterInput = req.body;

        const user = await registerUser(input);

        res.status(201).json({
            success: true,
            message: 'User registered successfully',
            data: {
                user
            }
        });
    };

    export const loginController: RequestHandler =
    async (req, res) => {

        const input: LoginInput = req.body;

        const session = await loginUser(input);

        setRefreshTokenCookie(
            res,
            session.refreshToken
        );

        res.status(200).json({
            success: true,
            message: 'Login successful',
            data: {
                user: session.user,
                accessToken: session.accessToken
            }
        });
    };

export const refreshController: RequestHandler =
    async (req, res) => {

        const refreshToken =
            req.cookies[REFRESH_COOKIE_NAME];

        if (
            typeof refreshToken !== 'string' ||
            !/^[a-f0-9]{64}$/.test(refreshToken)
        ) {
            throw new AppError(
                'Refresh token required',
                401,
                'INVALID_REFRESH_TOKEN'
            );
        }

        const session = await refreshSession(
            refreshToken
        );

        setRefreshTokenCookie(
            res,
            session.refreshToken
        );

        res.status(200).json({
            success: true,
            message: 'Token refreshed successfully',
            data: {
                user: session.user,
                accessToken: session.accessToken
            }
        });
    };

export const logoutController: RequestHandler =
    async (req, res) => {

        const refreshToken =
            req.cookies[REFRESH_COOKIE_NAME];

        await logoutUser(
            typeof refreshToken === 'string'
                ? refreshToken
                : undefined
        );

        clearRefreshTokenCookie(res);

        res.status(200).json({
            success: true,
            message: 'Logout successful'
        });
    };

export const logoutAllController: RequestHandler =
    async (req, res) => {

        if (!req.userId) {
            throw new AppError(
                'Authentication required',
                401,
                'UNAUTHORIZED'
            );
        }

        await logoutAllSessions(req.userId);

        clearRefreshTokenCookie(res);

        res.status(200).json({
            success: true,
            message: 'Logged out from all devices'
        });
    };

export const meController: RequestHandler =
    async (req, res) => {

        if (!req.userId) {
            throw new AppError(
                'Authentication required',
                401,
                'UNAUTHORIZED'
            );
        }

        const user = await getCurrentUser(
            req.userId
        );

        res.status(200).json({
            success: true,
            data: {
                user
            }
        });
    };