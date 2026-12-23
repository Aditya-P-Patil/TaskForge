import { z } from 'zod';

export const projectFormSchema = z.object({

    name: z.string()
        .trim()
        .min(2, 'Enter at least 2 characters')
        .max(100),

    description: z.string()
        .trim()
        .max(2000),

    status: z.enum([
        'PLANNING',
        'ACTIVE',
        'ON_HOLD',
        'COMPLETED',
        'ARCHIVED'
    ]),

    color: z.string()
        .regex(/^#[0-9a-fA-F]{6}$/),

    startDate: z.union([
        z.literal(''),
        z.iso.date()
    ]),

    dueDate: z.union([
        z.literal(''),
        z.iso.date()
    ])

}).refine(
    data =>
        !data.startDate ||
        !data.dueDate ||
        data.dueDate >= data.startDate,
    {
        message: 'Due date cannot be before start date',
        path: ['dueDate']
    }
);

export type ProjectFormData =
    z.infer<typeof projectFormSchema>;