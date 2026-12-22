import { z } from 'zod';

export const createInvitationSchema = z.object({

    email: z.string()
        .trim()
        .email('Enter a valid email address')
        .max(255)
        .transform(email => email.toLowerCase()),

    role: z.enum([
        'ADMIN',
        'MANAGER',
        'MEMBER'
    ])

});

export type InvitationFormData =
    z.infer<typeof createInvitationSchema>;