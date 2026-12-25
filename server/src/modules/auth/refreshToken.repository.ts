import {
    Prisma
} from '../../generated/prisma/client.js';

import prisma from '../../config/database.js';

import {
    AppError
} from '../../utils/AppError.js';


interface CreateRefreshTokenData {

    userId: string;

    tokenHash: string;

    expiresAt: Date;
}


const transactionOptions = {

    isolationLevel:
        Prisma.TransactionIsolationLevel.ReadCommitted
};


const lockUserSessions = async (
    tx: Prisma.TransactionClient,
    userId: string
): Promise<boolean> => {

    const users = await tx.$queryRaw<
        Array<{ id: string }>
    >`

        SELECT id
        FROM "users"
        WHERE id = ${userId}::uuid
        FOR NO KEY UPDATE

    `;


    return users.length === 1;
};


export const createRefreshToken = async (
    data: CreateRefreshTokenData
) => {

    return prisma.$transaction(async tx => {

        const locked = await lockUserSessions(
            tx,
            data.userId
        );


        if (!locked) {

            throw new AppError(
                'User not found',
                401,
                'UNAUTHORIZED'
            );
        }


        return tx.refreshToken.create({
            data
        });

    }, transactionOptions);
};


export const rotateRefreshToken = async (
    oldTokenHash: string,
    newTokenHash: string,
    expiresAt: Date
) => {

    return prisma.$transaction(async tx => {

        const session =
            await tx.refreshToken.findUnique({

                where: {
                    tokenHash: oldTokenHash
                },

                select: {
                    id: true,
                    userId: true,
                    familyId: true
                }
            });


        if (!session) {
            return null;
        }


        const locked = await lockUserSessions(
            tx,
            session.userId
        );


        if (!locked) {
            return null;
        }


        const now = new Date();


        const result =
            await tx.refreshToken.updateMany({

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

                familyId: session.familyId,

                tokenHash: newTokenHash,

                expiresAt
            }
        });


        return session.userId;

    }, transactionOptions);
};


export const revokeRefreshToken = async (
    tokenHash: string
) => {

    return prisma.$transaction(async tx => {

        const session =
            await tx.refreshToken.findUnique({

                where: {
                    tokenHash
                },

                select: {

                    userId: true,

                    familyId: true
                }
            });


        if (!session) {

            return { count: 0 };
        }


        const locked = await lockUserSessions(
            tx,
            session.userId
        );


        if (!locked) {

            return { count: 0 };
        }


        return tx.refreshToken.updateMany({

            where: {

                userId: session.userId,

                familyId: session.familyId,

                revokedAt: null
            },

            data: {
                revokedAt: new Date()
            }
        });

    }, transactionOptions);
};


export const revokeAllRefreshTokens = async (
    userId: string
) => {

    return prisma.$transaction(async tx => {

        const locked = await lockUserSessions(
            tx,
            userId
        );


        if (!locked) {
            return { count: 0 };
        }


        return tx.refreshToken.updateMany({

            where: {

                userId,

                revokedAt: null
            },

            data: {
                revokedAt: new Date()
            }
        });

    }, transactionOptions);
};