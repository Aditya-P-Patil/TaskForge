import { z } from 'zod';


export const taskFormSchema = z.object({

    title: z.string()
        .trim()
        .min(2, 'Title must contain at least 2 characters')
        .max(200, 'Title cannot exceed 200 characters'),

    description: z.string()
        .trim()
        .max(5000, 'Description cannot exceed 5000 characters'),

    status: z.enum([
        'TO_DO',
        'IN_PROGRESS',
        'IN_REVIEW',
        'DONE'
    ]),

    priority: z.enum([
        'LOW',
        'MEDIUM',
        'HIGH',
        'URGENT'
    ]),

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


export type TaskFormData =
    z.infer<typeof taskFormSchema>;