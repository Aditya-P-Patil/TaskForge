import { Prisma } from '../../generated/prisma/client.js';

import type {
    RegisterInput,
    LoginInput,
    PublicUser,
    AuthSession
} from './auth.types.js';

import {
    findUserByEmail,
    findUserById,
    createUser
} from '../users/user.repository.js';

import {
    hashPassword,
    comparePassword
} from '../../utils/password.js';

import { AppError } from '../../utils/AppError.js';

import {
    generateAccessToken,
    generateRefreshToken,
    hashRefreshToken,
    getRefreshTokenExpiry
} from '../../utils/token.js';

import {
    createRefreshToken,
    rotateRefreshToken,
    revokeRefreshToken,
    revokeAllRefreshTokens
} from './refreshToken.repository.js';

export const registerUser = async (
    input: RegisterInput
): Promise<PublicUser> => {

    const existingUser = await findUserByEmail(input.email);

    if (existingUser) {
        throw new AppError(
            'Email is already registered',
            409,
            'EMAIL_ALREADY_EXISTS'
        );
    }

    const passwordHash = await hashPassword(
        input.password
    );

    try {
        return await createUser({
            name: input.name,
            email: input.email,
            passwordHash
        });

    } catch (error) {
        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === 'P2002'
        ) {
            throw new AppError(
                'Email is already registered',
                409,
                'EMAIL_ALREADY_EXISTS'
            );
        }

        throw error;
    }
};

export const loginUser = async (
    input: LoginInput
): Promise<AuthSession> => {

    const user = await findUserByEmail(input.email);

    if (!user) {
        throw new AppError(
            'Invalid email or password',
            401,
            'INVALID_CREDENTIALS'
        );
    }

    const passwordMatches = await comparePassword(
        input.password,
        user.passwordHash
    );

    if (!passwordMatches) {
        throw new AppError(
            'Invalid email or password',
            401,
            'INVALID_CREDENTIALS'
        );
    }

    const accessToken = generateAccessToken(user.id);
    const refreshToken = generateRefreshToken();

    await createRefreshToken({
        userId: user.id,
        tokenHash: hashRefreshToken(refreshToken),
        expiresAt: getRefreshTokenExpiry()
    });

    return {
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            avatarUrl: user.avatarUrl,
            createdAt: user.createdAt
        },
        accessToken,
        refreshToken
    };
};

export const refreshSession = async (
    oldRefreshToken: string
): Promise<AuthSession> => {

    const newRefreshToken = generateRefreshToken();

    const userId = await rotateRefreshToken(
        hashRefreshToken(oldRefreshToken),
        hashRefreshToken(newRefreshToken),
        getRefreshTokenExpiry()
    );

    if (!userId) {
        throw new AppError(
            'Invalid or expired refresh token',
            401,
            'INVALID_REFRESH_TOKEN'
        );
    }

    const user = await findUserById(userId);

    if (!user) {
        throw new AppError(
            'User not found',
            401,
            'UNAUTHORIZED'
        );
    }

    return {
        user,
        accessToken: generateAccessToken(userId),
        refreshToken: newRefreshToken
    };
};

export const logoutUser = async (
    refreshToken?: string
) => {
    if (refreshToken) {
        await revokeRefreshToken(
            hashRefreshToken(refreshToken)
        );
    }
};

export const logoutAllSessions = async (
    userId: string
) => {
    await revokeAllRefreshTokens(userId);
};

export const getCurrentUser = async (
    userId: string
): Promise<PublicUser> => {

    const user = await findUserById(userId);

    if (!user) {
        throw new AppError(
            'User not found',
            401,
            'UNAUTHORIZED'
        );
    }

    return user;
};