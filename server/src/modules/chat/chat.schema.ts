import { z } from 'zod';


export const sendMessageSchema = z.object({

    content: z.string()
        .trim()
        .min(1, 'Message cannot be empty')
        .max(4000, 'Message cannot exceed 4000 characters')
        .refine(
            value => !value.includes('\u0000'),
            'Message contains invalid characters'
        ),

    clientMessageId: z.string()
        .uuid()
        .transform(value => value.toLowerCase())

}).strict();


export const messageHistoryQuerySchema = z.object({

    limit: z.string()
        .regex(/^\d{1,3}$/)
        .transform(Number)
        .pipe(
            z.number()
                .int()
                .min(1)
                .max(100)
        )
        .optional(),

    cursor: z.string()
        .uuid()
        .transform(value => value.toLowerCase())
        .optional()

}).strict();