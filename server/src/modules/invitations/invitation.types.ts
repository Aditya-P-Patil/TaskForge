import type { z } from 'zod';

import type {
    createInvitationSchema,
    acceptInvitationSchema
} from './invitation.schema.js';

export type CreateInvitationInput =
    z.infer<typeof createInvitationSchema>;

export type AcceptInvitationInput =
    z.infer<typeof acceptInvitationSchema>;