import test from 'node:test';
import assert from 'node:assert/strict';

import { randomUUID } from 'node:crypto';

import jwt, {
    type SignOptions
} from 'jsonwebtoken';

import {

    createAccessTokenHelpers

} from '../utils/accessToken.policy.js';


const SECRET = 'a'.repeat(64);

const WRONG_SECRET = 'b'.repeat(64);

const USER_ID = randomUUID();


const {

    generateAccessToken,

    verifyAccessTokenClaims,

    verifyAccessToken

} = createAccessTokenHelpers(
    SECRET,
    900
);


const signTestToken = (
    options: SignOptions = {},
    secret: string = SECRET,
    subject: string = USER_ID
) => {

    return jwt.sign(

        { sub: subject },

        secret,

        {

            algorithm: 'HS256',

            issuer: 'taskforge',

            audience: 'taskforge-client',

            expiresIn: 900,

            ...options
        }
    );
};


test(
    'generates and verifies a valid access token',
    () => {

        const token =
            generateAccessToken(USER_ID);


        const claims =
            verifyAccessTokenClaims(token);


        assert.equal(
            claims.userId,
            USER_ID
        );

        assert.equal(
            verifyAccessToken(token),
            USER_ID
        );

        assert.ok(
            claims.expiresAt > Date.now()
        );

        assert.ok(
            claims.expiresAt <=
                Date.now() + 900000
        );
    }
);


test(
    'rejects expired access tokens',
    () => {

        const token = signTestToken({

            expiresIn: -60
        });


        assert.throws(

            () => verifyAccessToken(token),

            jwt.TokenExpiredError
        );
    }
);


test(
    'rejects tokens signed with another secret',
    () => {

        const token = signTestToken(
            {},
            WRONG_SECRET
        );


        assert.throws(
            () => verifyAccessToken(token)
        );
    }
);


test(
    'rejects tampered token payloads',
    () => {

        const token =
            generateAccessToken(USER_ID);


        const [header, payload, signature] =
            token.split('.');


        const decoded = JSON.parse(

            Buffer.from(
                payload,
                'base64url'
            ).toString('utf8')
        );


        decoded.sub = randomUUID();


        const modifiedPayload =
            Buffer.from(

                JSON.stringify(decoded)

            ).toString('base64url');


        const tampered =
            `${header}.${modifiedPayload}.${signature}`;


        assert.throws(
            () => verifyAccessToken(tampered)
        );
    }
);


test(
    'rejects unexpected signing algorithms',
    () => {

        const token = signTestToken({

            algorithm: 'HS384'
        });


        assert.throws(
            () => verifyAccessToken(token)
        );
    }
);


test(
    'rejects tokens with an incorrect issuer',
    () => {

        const token = signTestToken({

            issuer: 'another-service'
        });


        assert.throws(
            () => verifyAccessToken(token)
        );
    }
);


test(
    'rejects tokens with an incorrect audience',
    () => {

        const token = signTestToken({

            audience: 'another-client'
        });


        assert.throws(
            () => verifyAccessToken(token)
        );
    }
);


test(
    'rejects tokens without expiration',
    () => {

        const token = jwt.sign(

            { sub: USER_ID },

            SECRET,

            {

                algorithm: 'HS256',

                issuer: 'taskforge',

                audience: 'taskforge-client'
            }
        );


        assert.throws(
            () => verifyAccessToken(token)
        );
    }
);


test(
    'rejects invalid user ID claims',
    () => {

        for (const invalidId of [

            '',

            'invalid-user',

            '12345'

        ]) {

            const token = signTestToken(
                {},
                SECRET,
                invalidId
            );


            assert.throws(
                () => verifyAccessToken(token)
            );


            assert.throws(
                () => generateAccessToken(invalidId)
            );
        }
    }
);


test(
    'rejects malformed access tokens',
    () => {

        for (const token of [

            '',

            'invalid-token',

            'abc.def.ghi'

        ]) {

            assert.throws(
                () => verifyAccessToken(token)
            );
        }
    }
);


test(
    'rejects tokens that are not yet valid',
    () => {

        const token = signTestToken({

            notBefore: 60
        });


        assert.throws(

            () => verifyAccessToken(token),

            jwt.NotBeforeError
        );
    }
);