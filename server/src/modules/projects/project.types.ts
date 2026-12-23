import type { z } from 'zod';

import type {
    createProjectSchema,
    updateProjectSchema,
    projectQuerySchema
} from './project.schema.js';

export type CreateProjectInput =
    z.infer<typeof createProjectSchema>;

export type UpdateProjectInput =
    z.infer<typeof updateProjectSchema>;

export type ProjectQuery =
    z.infer<typeof projectQuerySchema>;