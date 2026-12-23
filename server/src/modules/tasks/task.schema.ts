import { z } from 'zod';

export const taskStatusSchema = z.enum([
    'TO_DO',
    'IN_PROGRESS',
    'IN_REVIEW',
    'DONE'
]);

export const taskPrioritySchema = z.enum([
    'LOW',
    'MEDIUM',
    'HIGH',
    'URGENT'
]);

const taskFields = z.object({

    title: z.string().trim().min(2).max(200),

    description: z.string()
        .trim()
        .max(5000)
        .nullable()
        .optional(),

    status: taskStatusSchema.optional(),

    priority: taskPrioritySchema.optional(),

    startDate: z.iso.datetime()
        .nullable()
        .optional(),

    dueDate: z.iso.datetime()
        .nullable()
        .optional()

}).strict();


export const createTaskSchema = taskFields.refine(

    data =>
        !data.startDate ||
        !data.dueDate ||
        new Date(data.dueDate) >= new Date(data.startDate),

    {
        message: 'Due date cannot be before start date',
        path: ['dueDate']
    }
);


export const updateTaskSchema = taskFields
    .partial()
    .refine(
        data => Object.keys(data).length > 0,
        {
            message: 'At least one field is required'
        }
    );


export const taskIdSchema = z.uuid();


export const taskQuerySchema = z.object({

    search: z.string().trim().max(200).optional(),

    status: taskStatusSchema.optional(),

    priority: taskPrioritySchema.optional(),

    assigneeId: z.uuid().optional(),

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
        'title',
        'dueDate',
        'priority',
        'position'
    ]).default('createdAt'),

    sortOrder: z.enum([
        'asc',
        'desc'
    ]).default('desc')

}).strict();

export const updateTaskStatusSchema = z.object({

    status: taskStatusSchema

}).strict();


export const assignTaskSchema = z.object({

    assigneeId: z.uuid().nullable()

}).strict();


export const myTaskQuerySchema = taskQuerySchema.omit({
    assigneeId: true
});