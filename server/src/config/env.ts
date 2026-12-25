import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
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

    CLIENT_URL: z.url(),

    DATABASE_URL: z.string().min(1),

    REDIS_URL: z.url()
        .refine(
            value => /^rediss?:\/\//.test(value),
            'Invalid Redis URL protocol'
        )
        .optional(),

    SOCKET_REDIS_ADAPTER_ENABLED: z.enum([
        'true',
        'false'
    ])
        .default('false')
        .transform(value => value === 'true'),

    JWT_ACCESS_SECRET: z.string().min(64),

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
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
    console.error(
        'Invalid environment configuration:',
        result.error.issues.map(issue => ({
            field: issue.path.join('.'),
            message: issue.message
        }))
    );

    process.exit(1);
}

export const env = result.data;