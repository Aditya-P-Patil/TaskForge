import { Router } from 'express';

import {
    createWorkspaceController,
    getWorkspacesController,
    getWorkspaceController,
    updateWorkspaceController,
    deleteWorkspaceController,
    getWorkspaceMembersController,
    removeWorkspaceMemberController,
    updateMemberRoleController
} from './workspace.controller.js';

import {
    createWorkspaceSchema,
    updateWorkspaceSchema,
    updateMemberRoleSchema
} from './workspace.schema.js';

import {
    authenticate
} from '../../middleware/auth.middleware.js';

import {
    validate
} from '../../middleware/validate.middleware.js';

import {
    createInvitationController,
    getInvitationsController,
    revokeInvitationController
} from '../invitations/invitation.controller.js';

import {
    createInvitationSchema
} from '../invitations/invitation.schema.js';

const router = Router();

router.use(authenticate);

router.post(
    '/',
    validate(createWorkspaceSchema),
    createWorkspaceController
);

router.get(
    '/',
    getWorkspacesController
);

router.get(
    '/:id',
    getWorkspaceController
);

router.patch(
    '/:id',
    validate(updateWorkspaceSchema),
    updateWorkspaceController
);

router.delete(
    '/:id',
    deleteWorkspaceController
);

router.get(
    '/:id/members',
    getWorkspaceMembersController
);

router.delete(
    '/:id/members/:userId',
    removeWorkspaceMemberController
);

router.patch(
    '/:id/members/:userId/role',
    validate(updateMemberRoleSchema),
    updateMemberRoleController
);

router.post(
    '/:id/invitations',
    validate(createInvitationSchema),
    createInvitationController
);

router.get(
    '/:id/invitations',
    getInvitationsController
);

router.delete(
    '/:id/invitations/:invitationId',
    revokeInvitationController
);

export default router;