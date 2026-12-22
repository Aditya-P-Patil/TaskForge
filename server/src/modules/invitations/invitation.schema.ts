import { z } from 'zod';

export const createInvitationSchema = z.object({

    email: z.email()
        .max(255)
        .transform(email => email.toLowerCase()),

    role: z.enum([
        'ADMIN',
        'MANAGER',
        'MEMBER'
    ]).default('MEMBER')

}).strict();

export const acceptInvitationSchema = z.object({

    token: z.string()
        .regex(
            /^[a-f0-9]{64}$/,
            'Invalid invitation token'
        )

}).strict();

export const invitationIdSchema = z.uuid();