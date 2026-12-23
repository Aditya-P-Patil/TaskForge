import { z } from 'zod';

export const projectStatusSchema = z.enum([
    'PLANNING',
    'ACTIVE',
    'ON_HOLD',
    'COMPLETED',
    'ARCHIVED'
]);

const projectFields = z.object({

    name: z.string().trim().min(2).max(100),

    description: z.string()
        .trim()
        .max(2000)
        .nullable()
        .optional(),

    status: projectStatusSchema.optional(),

    color: z.string()
        .regex(/^#[0-9a-fA-F]{6}$/, {
            message: 'Invalid hexadecimal color'
        })
        .optional(),

    startDate: z.iso.datetime()
        .nullable()
        .optional(),

    dueDate: z.iso.datetime()
        .nullable()
        .optional()

}).strict();

export const createProjectSchema = projectFields.refine(
    data =>
        !data.startDate ||
        !data.dueDate ||
        new Date(data.dueDate) >= new Date(data.startDate),

    {
        message: 'Due date cannot be before start date',
        path: ['dueDate']
    }
);

export const updateProjectSchema = projectFields
    .partial()
    .refine(
        data => Object.keys(data).length > 0,
        {
            message: 'At least one field must be provided'
        }
    );

export const projectIdSchema = z.uuid();

export const projectQuerySchema = z.object({

    search: z.string()
        .trim()
        .max(100)
        .optional(),

    status: projectStatusSchema.optional(),

    page: z.coerce.number()
        .int()
        .min(1)
        .max(10000)
        .default(1),

    limit: z.coerce.number()
        .int()
        .min(1)
        .max(50)
        .default(10),

    sortBy: z.enum([
        'createdAt',
        'updatedAt',
        'name',
        'dueDate'
    ]).default('createdAt'),

    sortOrder: z.enum([
        'asc',
        'desc'
    ]).default('desc')

}).strict();