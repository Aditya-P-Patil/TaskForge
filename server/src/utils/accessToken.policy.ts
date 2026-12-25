import jwt from 'jsonwebtoken';


const ISSUER = 'taskforge';

const AUDIENCE = 'taskforge-client';

const USER_ID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;


export const createAccessTokenHelpers = (
    secret: string,
    expiresInSeconds: number
) => {

    const generateAccessToken = (
        userId: string
    ): string => {

        if (!USER_ID_PATTERN.test(userId)) {

            throw new Error(
                'Invalid user ID'
            );
        }


        return jwt.sign(
            { sub: userId },

            secret,

            {

                algorithm: 'HS256',

                expiresIn: expiresInSeconds,

                issuer: ISSUER,

                audience: AUDIENCE
            }
        );
    };


    const verifyAccessTokenClaims = (
        token: string
    ): {
        userId: string;
        expiresAt: number;
    } => {

        const payload = jwt.verify(
            token,

            secret,

            {

                algorithms: ['HS256'],

                issuer: ISSUER,

                audience: AUDIENCE
            }
        );


        if (

            typeof payload === 'string' ||

            typeof payload.sub !== 'string' ||

            !USER_ID_PATTERN.test(payload.sub) ||

            typeof payload.exp !== 'number' ||

            !Number.isSafeInteger(payload.exp) ||

            payload.exp <= 0 ||

            !Number.isSafeInteger(payload.exp * 1000)

        ) {

            throw new Error(
                'Invalid token payload'
            );
        }


        return {

            userId: payload.sub,

            expiresAt: payload.exp * 1000
        };
    };


    const verifyAccessToken = (
        token: string
    ): string => {

        return verifyAccessTokenClaims(token).userId;
    };


    return {

        generateAccessToken,

        verifyAccessTokenClaims,

        verifyAccessToken
    };
};