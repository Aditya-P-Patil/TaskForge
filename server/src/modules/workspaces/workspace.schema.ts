import { z } from 'zod';

export const createWorkspaceSchema = z.object({

    name: z.string()
        .trim()
        .min(2, 'Workspace name must contain at least 2 characters')
        .max(100),

    description: z.string()
        .trim()
        .max(500)
        .optional()

}).strict();

export const workspaceIdSchema = z.uuid();

export const updateWorkspaceSchema = z.object({

    name: z.string()
        .trim()
        .min(2, 'Workspace name must contain at least 2 characters')
        .max(100)
        .optional(),

    description: z.string()
        .trim()
        .max(500)
        .nullable()
        .optional()

}).strict().refine(
    data => Object.keys(data).length > 0,
    {
        message: 'At least one field must be provided'
    }
);

export const memberIdSchema = z.uuid();

export const updateMemberRoleSchema = z.object({

    role: z.enum([
        'ADMIN',
        'MANAGER',
        'MEMBER'
    ])

}).strict();