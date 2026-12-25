import test from 'node:test';
import assert from 'node:assert/strict';

import { envSchema } from '../config/env.schema.js';


const validEnv = {
    NODE_ENV: 'development',
    PORT: '5000',
    CLIENT_URL: 'http://localhost:5173',
    DATABASE_URL:
        'postgresql://test:test@localhost:5432/taskforge',
    JWT_ACCESS_SECRET: 'a'.repeat(64)
};


test('accepts valid development configuration', () => {

    const result = envSchema.parse(validEnv);

    assert.equal(result.NODE_ENV, 'development');
    assert.equal(result.PORT, 5000);
    assert.equal(
        result.SOCKET_REDIS_ADAPTER_ENABLED,
        false
    );
});


test('rejects invalid port', () => {

    const result = envSchema.safeParse({
        ...validEnv,
        PORT: '70000'
    });

    assert.equal(result.success, false);
});


test('rejects short JWT secret', () => {

    const result = envSchema.safeParse({
        ...validEnv,
        JWT_ACCESS_SECRET: 'short-secret'
    });

    assert.equal(result.success, false);
});


test('rejects unsupported database protocol', () => {

    const result = envSchema.safeParse({
        ...validEnv,
        DATABASE_URL:
            'mysql://test:test@localhost:3306/taskforge'
    });

    assert.equal(result.success, false);
});


test('rejects frontend URL containing a path', () => {

    const result = envSchema.safeParse({
        ...validEnv,
        CLIENT_URL: 'http://localhost:5173/dashboard'
    });

    assert.equal(result.success, false);
});


test('rejects invalid distributed adapter flag', () => {

    const result = envSchema.safeParse({
        ...validEnv,
        SOCKET_REDIS_ADAPTER_ENABLED: 'yes'
    });

    assert.equal(result.success, false);
});


test('rejects distributed mode without Redis', () => {

    const result = envSchema.safeParse({
        ...validEnv,
        SOCKET_REDIS_ADAPTER_ENABLED: 'true'
    });

    assert.equal(result.success, false);
});


test('accepts distributed mode with Redis', () => {

    const result = envSchema.parse({
        ...validEnv,
        SOCKET_REDIS_ADAPTER_ENABLED: 'true',
        REDIS_URL: 'redis://127.0.0.1:6379'
    });

    assert.equal(
        result.SOCKET_REDIS_ADAPTER_ENABLED,
        true
    );

    assert.equal(
        result.REDIS_URL,
        'redis://127.0.0.1:6379'
    );
});


test('rejects invalid Redis protocol', () => {

    const result = envSchema.safeParse({
        ...validEnv,
        REDIS_URL: 'http://localhost:6379'
    });

    assert.equal(result.success, false);
});


test('rejects HTTP frontend in production', () => {

    const result = envSchema.safeParse({
        ...validEnv,
        NODE_ENV: 'production'
    });

    assert.equal(result.success, false);
});


test('accepts valid production configuration', () => {

    const result = envSchema.parse({

        ...validEnv,

        NODE_ENV: 'production',

        CLIENT_URL: 'https://taskforge.example.com',

        RATE_LIMIT_STORE: 'redis',

        REDIS_URL: 'redis://127.0.0.1:6379'
    });

    assert.equal(result.NODE_ENV, 'production');

    assert.equal(
        result.CLIENT_URL,
        'https://taskforge.example.com'
    );
});

test('proxy trust is disabled by default', () => {

    const result = envSchema.parse(validEnv);

    assert.equal(
        result.TRUSTED_PROXY_IP,
        undefined
    );
});


test('accepts a valid trusted proxy IP', () => {

    const result = envSchema.parse({
        ...validEnv,
        TRUSTED_PROXY_IP: '172.20.0.10'
    });

    assert.equal(
        result.TRUSTED_PROXY_IP,
        '172.20.0.10'
    );
});


test('rejects invalid trusted proxy configuration', () => {

    for (const value of [
        'true',
        'invalid-ip',
        '999.999.999.999'
    ]) {

        const result = envSchema.safeParse({
            ...validEnv,
            TRUSTED_PROXY_IP: value
        });

        assert.equal(result.success, false);
    }
});

test('defaults to memory-based rate limiting', () => {

    const result = envSchema.parse(validEnv);

    assert.equal(
        result.RATE_LIMIT_STORE,
        'memory'
    );
});


test('rejects Redis rate limiting without a Redis URL', () => {

    const result = envSchema.safeParse({

        ...validEnv,

        RATE_LIMIT_STORE: 'redis'
    });

    assert.equal(
        result.success,
        false
    );
});


test('rejects memory rate limiting in production', () => {

    const result = envSchema.safeParse({

        ...validEnv,

        NODE_ENV: 'production',

        CLIENT_URL:
            'https://taskforge.example.com',

        RATE_LIMIT_STORE: 'memory'
    });

    assert.equal(
        result.success,
        false
    );
});

test(
    'rejects excessive access token lifetime in production',
    () => {

        const result = envSchema.safeParse({

            ...validEnv,

            NODE_ENV: 'production',

            CLIENT_URL: 'https://taskforge.example.com',

            RATE_LIMIT_STORE: 'redis',

            REDIS_URL: 'redis://127.0.0.1:6379',

            JWT_ACCESS_EXPIRES_IN: '3600'
        });


        assert.equal(result.success, false);


        if (!result.success) {

            assert.ok(

                result.error.issues.some(

                    issue =>
                        issue.path.includes(
                            'JWT_ACCESS_EXPIRES_IN'
                        )
                )
            );
        }
    }
);


test(
    'accepts the maximum production access token lifetime',
    () => {

        const result = envSchema.parse({

            ...validEnv,

            NODE_ENV: 'production',

            CLIENT_URL: 'https://taskforge.example.com',

            RATE_LIMIT_STORE: 'redis',

            REDIS_URL: 'redis://127.0.0.1:6379',

            JWT_ACCESS_EXPIRES_IN: '900'
        });


        assert.equal(
            result.JWT_ACCESS_EXPIRES_IN,
            900
        );
    }
);