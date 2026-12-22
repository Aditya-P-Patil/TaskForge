import { z } from 'zod';

export const createWorkspaceSchema = z.object({

    name: z.string()
        .trim()
        .min(2, 'Name must contain at least 2 characters')
        .max(100, 'Name cannot exceed 100 characters'),

    description: z.string()
        .trim()
        .max(500, 'Description cannot exceed 500 characters')

});

export type CreateWorkspaceFormData =
    z.infer<typeof createWorkspaceSchema>;

export const updateWorkspaceSchema =
    createWorkspaceSchema;

export type UpdateWorkspaceFormData =
    z.infer<typeof updateWorkspaceSchema>;