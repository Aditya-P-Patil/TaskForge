import { isIP } from 'node:net';

import { z } from 'zod';


const isHttpOrigin = (value: string): boolean => {

    try {
        const url = new URL(value);

        return (
            (
                url.protocol === 'http:' ||
                url.protocol === 'https:'
            ) &&
            url.origin === value
        );

    } catch {
        return false;
    }
};


export const envSchema = z.object({

    NODE_ENV: z.enum([
        'development',
        'production',
        'test'
    ]).default('development'),

    PORT: z.coerce.number()
        .int()
        .min(1)
        .max(65535)
        .default(5000),

    WORKER_HEALTH_PORT: z.coerce.number()
        .int()
        .min(1)
        .max(65535)
        .optional(),

    TRUSTED_PROXY_IP: z.string()
        .refine(
            value => isIP(value) !== 0,
            'TRUSTED_PROXY_IP must be a valid IPv4 or IPv6 address'
        )
        .optional(),

    CLIENT_URL: z.url()
        .refine(
            isHttpOrigin,
            'CLIENT_URL must be a valid HTTP or HTTPS origin without a trailing slash or path'
        ),

    DATABASE_URL: z.url()
        .refine(
            value => /^postgres(?:ql)?:\/\//.test(value),
            'DATABASE_URL must use the PostgreSQL protocol'
        ),

    REDIS_URL: z.url()
        .refine(
            value => /^rediss?:\/\//.test(value),
            'Invalid Redis URL protocol'
        )
        .optional(),

    RATE_LIMIT_STORE: z.enum([
        'memory',
        'redis'
    ]).default('memory'),

    SOCKET_REDIS_ADAPTER_ENABLED: z.enum([
        'true',
        'false'
    ])
        .default('false')
        .transform(value => value === 'true'),

    JWT_ACCESS_SECRET: z.string()
        .min(64),

    JWT_ACCESS_EXPIRES_IN: z.coerce.number()
        .int()
        .positive()
        .default(900),

    REFRESH_TOKEN_EXPIRES_IN: z.coerce.number()
        .int()
        .positive()
        .default(604800),

    BCRYPT_SALT_ROUNDS: z.coerce.number()
        .int()
        .min(10)
        .max(14)
        .default(12)

}).superRefine((config, ctx) => {

    if (
        config.SOCKET_REDIS_ADAPTER_ENABLED &&
        !config.REDIS_URL
    ) {
        ctx.addIssue({
            code: 'custom',
            path: ['REDIS_URL'],
            message:
                'REDIS_URL is required when the distributed Socket.IO adapter is enabled'
        });
    }


    if (
        config.NODE_ENV === 'production' &&
        !config.CLIENT_URL.startsWith('https://')
    ) {
        ctx.addIssue({
            code: 'custom',
            path: ['CLIENT_URL'],
            message:
                'Production CLIENT_URL must use HTTPS'
        });
    }

    if (
        config.RATE_LIMIT_STORE === 'redis' &&
        !config.REDIS_URL
    ) {

        ctx.addIssue({
            code: 'custom',

            path: ['REDIS_URL'],

            message:
                'REDIS_URL is required for Redis-backed rate limiting'
        });
    }


    if (
        config.NODE_ENV === 'production' &&
        config.RATE_LIMIT_STORE !== 'redis'
    ) {

        ctx.addIssue({
            code: 'custom',

            path: ['RATE_LIMIT_STORE'],

            message:
                'Production deployments require Redis-backed rate limiting'
        });
    }

    if (

        config.NODE_ENV === 'production' &&

        config.JWT_ACCESS_EXPIRES_IN > 900

    ) {

        ctx.addIssue({

            code: 'custom',

            path: ['JWT_ACCESS_EXPIRES_IN'],

            message:
                'Production access tokens must expire within 900 seconds'
        });
    }
});


export type Environment = z.infer<typeof envSchema>;