import type { z } from 'zod';

import type {
    createTaskSchema,
    updateTaskSchema,
    taskQuerySchema,
    updateTaskStatusSchema,
    assignTaskSchema,
    myTaskQuerySchema
} from './task.schema.js';


export type CreateTaskInput =
    z.infer<typeof createTaskSchema>;

export type UpdateTaskInput =
    z.infer<typeof updateTaskSchema>;

export type TaskQuery =
    z.infer<typeof taskQuerySchema>;

export type UpdateTaskStatusInput =
    z.infer<typeof updateTaskStatusSchema>;

export type AssignTaskInput =
    z.infer<typeof assignTaskSchema>;

export type MyTaskQuery =
    z.infer<typeof myTaskQuerySchema>;