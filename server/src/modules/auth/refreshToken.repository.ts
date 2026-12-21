import prisma from '../../config/database.js';

interface CreateRefreshTokenData {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
}

export const createRefreshToken = async (
    data: CreateRefreshTokenData
) => {
    return prisma.refreshToken.create({
        data
    });
};

export const rotateRefreshToken = async (
    oldTokenHash: string,
    newTokenHash: string,
    expiresAt: Date
) => {
    return prisma.$transaction(async (tx) => {
        const now = new Date();

        const session = await tx.refreshToken.findUnique({
            where: {
                tokenHash: oldTokenHash
            }
        });

        if (!session) {
            return null;
        }

        const result = await tx.refreshToken.updateMany({
            where: {
                id: session.id,
                revokedAt: null,
                expiresAt: {
                    gt: now
                }
            },
            data: {
                revokedAt: now
            }
        });

        if (result.count !== 1) {
            return null;
        }

        await tx.refreshToken.create({
            data: {
                userId: session.userId,
                tokenHash: newTokenHash,
                expiresAt
            }
        });

        return session.userId;
    });
};

export const revokeRefreshToken = async (
    tokenHash: string
) => {
    return prisma.refreshToken.updateMany({
        where: {
            tokenHash,
            revokedAt: null
        },
        data: {
            revokedAt: new Date()
        }
    });
};

export const revokeAllRefreshTokens = async (
    userId: string
) => {
    return prisma.refreshToken.updateMany({
        where: {
            userId,
            revokedAt: null
        },
        data: {
            revokedAt: new Date()
        }
    });
};