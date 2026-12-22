import type { z } from 'zod';

import type {
    createWorkspaceSchema,
    updateWorkspaceSchema,
    updateMemberRoleSchema
} from './workspace.schema.js';

export type CreateWorkspaceInput =
    z.infer<typeof createWorkspaceSchema>;

export type UpdateWorkspaceInput =
    z.infer<typeof updateWorkspaceSchema>;

export type UpdateMemberRoleInput =
    z.infer<typeof updateMemberRoleSchema>;