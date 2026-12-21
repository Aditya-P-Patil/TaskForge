import { z } from 'zod';

export const registerSchema = z.object({
    name: z.string()
        .trim()
        .min(2, 'Name must contain at least 2 characters')
        .max(100),

    email: z.email()
        .max(255)
        .transform(email => email.toLowerCase()),

    password: z.string()
        .min(8, 'Password must contain at least 8 characters')
        .refine(
            password => Buffer.byteLength(password, 'utf8') <= 72,
            'Password must not exceed 72 bytes'
        )
}).strict();

export const loginSchema = z.object({
    email: z.email()
        .max(255)
        .transform(email => email.toLowerCase()),

    password: z.string()
        .min(1)
        .refine(
            password => Buffer.byteLength(password, 'utf8') <= 72,
            'Password must not exceed 72 bytes'
        )
}).strict();