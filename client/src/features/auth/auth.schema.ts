import { z } from 'zod';

const passwordSchema = z.string()
    .min(8, 'Password must contain at least 8 characters')
    .refine(
        password =>
            new TextEncoder().encode(password).length <= 72,
        'Password must not exceed 72 bytes'
    );

export const loginSchema = z.object({
    email: z.string()
        .trim()
        .email('Enter a valid email address')
        .max(255),

    password: z.string()
        .min(1, 'Password is required')
        .refine(
            password =>
                new TextEncoder().encode(password).length <= 72,
            'Password must not exceed 72 bytes'
        )
});

export const registerSchema = z.object({
    name: z.string()
        .trim()
        .min(2, 'Name must contain at least 2 characters')
        .max(100),

    email: z.string()
        .trim()
        .email('Enter a valid email address')
        .max(255),

    password: passwordSchema,

    confirmPassword: z.string()
        .min(1, 'Please confirm your password')

}).refine(
    data => data.password === data.confirmPassword,
    {
        message: 'Passwords do not match',
        path: ['confirmPassword']
    }
);

export type LoginFormData =
    z.infer<typeof loginSchema>;

export type RegisterFormData =
    z.infer<typeof registerSchema>;