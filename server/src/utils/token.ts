import jwt from 'jsonwebtoken';
import { randomBytes, createHash } from 'node:crypto';
import { env } from '../config/env.js';

export const generateAccessToken = (
    userId: string
): string => {
    return jwt.sign(
        { sub: userId },
        env.JWT_ACCESS_SECRET,
        {
            algorithm: 'HS256',
            expiresIn: env.JWT_ACCESS_EXPIRES_IN,
            issuer: 'taskforge',
            audience: 'taskforge-client'
        }
    );
};

export const verifyAccessTokenClaims = (
    token: string
): {
    userId: string;
    expiresAt: number;
} => {

    const payload = jwt.verify(
        token,
        env.JWT_ACCESS_SECRET,
        {
            algorithms: ['HS256'],
            issuer: 'taskforge',
            audience: 'taskforge-client'
        }
    );

    if (
        typeof payload === 'string' ||
        typeof payload.sub !== 'string' ||
        typeof payload.exp !== 'number' ||
        !Number.isFinite(payload.exp)
    ) {

        throw new Error('Invalid token payload');
    }

    return {
        userId: payload.sub,
        expiresAt: payload.exp * 1000
    };
};


export const verifyAccessToken = (
    token: string
): string => {

    return verifyAccessTokenClaims(token).userId;
};

export const generateRefreshToken = (): string => {
    return randomBytes(32).toString('hex');
};

export const hashRefreshToken = (
    token: string
): string => {
    return createHash('sha256')
        .update(token)
        .digest('hex');
};

export const getRefreshTokenExpiry = (): Date => {
    return new Date(
        Date.now() +
        env.REFRESH_TOKEN_EXPIRES_IN * 1000
    );
};

export const generateInvitationToken = (): string => {
    return randomBytes(32).toString('hex');
};

export const hashInvitationToken = (
    token: string
): string => {
    return createHash('sha256')
        .update(token)
        .digest('hex');
};

export const getInvitationExpiry = (): Date => {
    return new Date(
        Date.now() + 7 * 24 * 60 * 60 * 1000
    );
};