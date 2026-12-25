import assert from 'node:assert/strict';

import { randomUUID } from 'node:crypto';

import { env } from '../config/env.js';

import prisma, {

    connectDatabase,
    disconnectDatabase

} from '../config/database.js';

import {

    generateRefreshToken,
    hashRefreshToken

} from '../utils/token.js';

import {
    hashPassword
} from '../utils/password.js';

import {

    createRefreshToken,
    rotateRefreshToken,
    revokeRefreshToken,
    revokeAllRefreshTokens

} from '../modules/auth/refreshToken.repository.js';


const newHash = () => {

    return hashRefreshToken(
        generateRefreshToken()
    );
};


const futureExpiry = () => {

    return new Date(
        Date.now() + 600000
    );
};


const createSession = async (
    userId: string,
    expiresAt = futureExpiry()
) => {

    const tokenHash = newHash();


    await createRefreshToken({

        userId,

        tokenHash,

        expiresAt
    });


    return tokenHash;
};


const countActiveSessions = async (
    userId: string
) => {

    return prisma.refreshToken.count({

        where: {

            userId,

            revokedAt: null,

            expiresAt: {
                gt: new Date()
            }
        }
    });
};


const main = async () => {

    if (env.NODE_ENV === 'production') {

        throw new Error(
            'Session diagnostics cannot run in production'
        );
    }


    const hostname =
        new URL(env.DATABASE_URL).hostname;


    if (
        !['localhost', '127.0.0.1', '[::1]']
            .includes(hostname)
    ) {

        throw new Error(
            'Session diagnostics require local PostgreSQL'
        );
    }


    const diagnosticUserIds: string[] = [];


    try {

        await connectDatabase();


        const createDiagnosticUser = async () => {

            const user = await prisma.user.create({

                data: {

                    name: 'Session Diagnostic User',

                    email:
                        `session-test-${randomUUID()}@example.invalid`,

                    passwordHash:
                        await hashPassword(randomUUID())
                }
            });


            diagnosticUserIds.push(user.id);

            return user;
        };


        const user = await createDiagnosticUser();

        const otherUser = await createDiagnosticUser();


        console.log(
            'Temporary diagnostic users created'
        );


        // Test 1: Normal refresh-token rotation

        console.log('\n--- Normal rotation ---');


        const original = await createSession(
            user.id
        );

        const replacement = newHash();


        assert.equal(
            await rotateRefreshToken(
                original,
                replacement,
                futureExpiry()
            ),
            user.id
        );


        const oldSession =
            await prisma.refreshToken.findUnique({

                where: {
                    tokenHash: original
                }
            });


        assert.ok(oldSession?.revokedAt);

        assert.equal(
            await countActiveSessions(user.id),
            1
        );


        console.log(
            'PASS: Original token revoked and replacement created'
        );


        // Test 2: Reuse of previously rotated token

        console.log('\n--- Old token reuse ---');


        assert.equal(
            await rotateRefreshToken(
                original,
                newHash(),
                futureExpiry()
            ),
            null
        );


        console.log(
            'PASS: Previously rotated token cannot be reused'
        );


        // Test 3: Expired refresh-token rejection

        console.log('\n--- Expired token ---');


        const expired = await createSession(
            user.id,
            new Date(Date.now() - 60000)
        );


        assert.equal(
            await rotateRefreshToken(
                expired,
                newHash(),
                futureExpiry()
            ),
            null
        );


        console.log(
            'PASS: Expired refresh token rejected'
        );


        // Test 4: Concurrent rotations

        console.log('\n--- Concurrent rotations ---');


        await revokeAllRefreshTokens(user.id);


        const concurrentToken =
            await createSession(user.id);


        const rotations = await Promise.all(

            Array.from(
                { length: 6 },

                () => rotateRefreshToken(
                    concurrentToken,
                    newHash(),
                    futureExpiry()
                )
            )
        );


        const successful = rotations.filter(
            result => result === user.id
        ).length;


        const rejected = rotations.filter(
            result => result === null
        ).length;


        assert.equal(successful, 1);
        assert.equal(rejected, 5);

        assert.equal(
            await countActiveSessions(user.id),
            1
        );


        console.log(`Successful: ${successful}`);

        console.log(`Rejected: ${rejected}`);

        console.log(
            'PASS: Only one concurrent rotation succeeded'
        );


        // Test 5: Transaction rollback

        console.log('\n--- Transaction rollback ---');


        const rollbackToken =
            await createSession(user.id);

        const existingHash =
            await createSession(user.id);


        await assert.rejects(

            rotateRefreshToken(
                rollbackToken,
                existingHash,
                futureExpiry()
            ),

            {
                code: 'P2002'
            }
        );


        const preservedSession =
            await prisma.refreshToken.findUnique({

                where: {
                    tokenHash: rollbackToken
                }
            });


        assert.ok(preservedSession);

        assert.equal(
            preservedSession.revokedAt,
            null
        );


        console.log(
            'PASS: Failed replacement creation rolled back revocation'
        );


        // Test 6: Single session revocation

        console.log('\n--- Single session revocation ---');


        await revokeAllRefreshTokens(user.id);


        const sessionA = await createSession(user.id);

        await createSession(user.id);


        assert.equal(
            (await revokeRefreshToken(sessionA)).count,
            1
        );


        assert.equal(
            (await revokeRefreshToken(sessionA)).count,
            0
        );


        assert.equal(
            await countActiveSessions(user.id),
            1
        );


        console.log(
            'PASS: Individual revocation is isolated and idempotent'
        );


        // Test 7: Refresh versus logout-all

        console.log('\n--- Refresh vs logout-all ---');


        await createSession(otherUser.id);


        for (let attempt = 0; attempt < 5; attempt++) {

            await revokeAllRefreshTokens(user.id);


            const racingToken =
                await createSession(user.id);


            const operations = await Promise.allSettled([

                rotateRefreshToken(
                    racingToken,
                    newHash(),
                    futureExpiry()
                ),

                revokeAllRefreshTokens(user.id)
            ]);


            assert.ok(
                operations.every(
                    result => result.status === 'fulfilled'
                ),
                'Concurrent session operation failed'
            );


            assert.equal(
                await countActiveSessions(user.id),
                0
            );


            assert.equal(
                await countActiveSessions(otherUser.id),
                1
            );


            console.log(
                `PASS: Race attempt ${attempt + 1}`
            );
        }


        console.log(
            'PASS: Concurrent logout-all leaves no active refresh sessions'
        );

        console.log(
            'PASS: Other user sessions remain unaffected'
        );

        // Test 8: Token family preservation

        console.log('\n--- Token family preservation ---');


        await revokeAllRefreshTokens(user.id);


        const familyOriginal =
            await createSession(user.id);

        const familyReplacement = newHash();


        assert.equal(

            await rotateRefreshToken(
                familyOriginal,
                familyReplacement,
                futureExpiry()
            ),

            user.id
        );


        const originalRecord =
            await prisma.refreshToken.findUnique({

                where: {
                    tokenHash: familyOriginal
                }
            });


        const replacementRecord =
            await prisma.refreshToken.findUnique({

                where: {
                    tokenHash: familyReplacement
                }
            });


        assert.ok(originalRecord);
        assert.ok(replacementRecord);


        assert.equal(
            originalRecord.familyId,
            replacementRecord.familyId
        );


        const independentToken =
            await createSession(user.id);


        const independentRecord =
            await prisma.refreshToken.findUnique({

                where: {
                    tokenHash: independentToken
                }
            });


        assert.ok(independentRecord);


        assert.notEqual(
            originalRecord.familyId,
            independentRecord.familyId
        );


        console.log(
            'PASS: Rotation preserves the original session family'
        );

        console.log(
            'PASS: New login creates an independent family'
        );


        // Test 9: Logout using an older family token

        console.log('\n--- Stale token logout ---');


        assert.equal(

            (await revokeRefreshToken(
                familyOriginal
            )).count,

            1
        );


        const revokedReplacement =
            await prisma.refreshToken.findUnique({

                where: {
                    tokenHash: familyReplacement
                }
            });


        assert.ok(revokedReplacement?.revokedAt);


        assert.equal(

            await rotateRefreshToken(
                familyReplacement,
                newHash(),
                futureExpiry()
            ),

            null
        );


        const unaffectedSession =
            await prisma.refreshToken.findUnique({

                where: {
                    tokenHash: independentToken
                }
            });


        assert.ok(unaffectedSession);

        assert.equal(
            unaffectedSession.revokedAt,
            null
        );


        assert.equal(
            await countActiveSessions(user.id),
            1
        );


        console.log(
            'PASS: Old token logout revokes its replacement'
        );

        console.log(
            'PASS: Other device session remains active'
        );


        // Test 10: Refresh versus current-device logout

        console.log('\n--- Refresh vs single logout ---');


        for (let attempt = 0; attempt < 5; attempt++) {

            await revokeAllRefreshTokens(user.id);


            const racingToken =
                await createSession(user.id);


            const untouchedToken =
                await createSession(user.id);


            const racingReplacement = newHash();


            const operations = await Promise.allSettled([

                rotateRefreshToken(
                    racingToken,
                    racingReplacement,
                    futureExpiry()
                ),

                revokeRefreshToken(racingToken)
            ]);


            assert.ok(

                operations.every(
                    result => result.status === 'fulfilled'
                ),

                'Concurrent session operation failed'
            );


            assert.equal(
                await countActiveSessions(user.id),
                1
            );


            const unaffected =
                await prisma.refreshToken.findUnique({

                    where: {
                        tokenHash: untouchedToken
                    }
                });


            assert.ok(unaffected);

            assert.equal(
                unaffected.revokedAt,
                null
            );


            assert.equal(

                await rotateRefreshToken(
                    racingReplacement,
                    newHash(),
                    futureExpiry()
                ),

                null
            );


            console.log(
                `PASS: Single logout race attempt ${attempt + 1}`
            );
        }


        console.log(
            'PASS: Concurrent single logout revokes only its own session family'
        );

        console.log(
            '\nAll refresh-token diagnostics passed!'
        );

    } finally {

        try {

            if (diagnosticUserIds.length > 0) {

                await prisma.user.deleteMany({

                    where: {

                        id: {
                            in: diagnosticUserIds
                        }
                    }
                });

                console.log(
                    'Temporary diagnostic users removed'
                );
            }

        } finally {

            await disconnectDatabase();
        }
    }
};


main().catch(error => {

    console.error(
        'Refresh-token diagnostics failed:',
        error instanceof Error
            ? error.message
            : 'Unknown error'
    );

    process.exitCode = 1;
});