import type {
    WorkspaceRole
} from '../../generated/prisma/client.js';

import { AppError } from '../../utils/AppError.js';

import {
    hasPermission,
    type Permission
} from './workspace.permissions.js';

export const requireMembership = <T>(
    membership: T | null
): T => {

    if (!membership) {
        throw new AppError(
            'Workspace not found',
            404,
            'WORKSPACE_NOT_FOUND'
        );
    }

    return membership;
};

export const requireRole = (
    role: WorkspaceRole,
    allowedRoles: readonly WorkspaceRole[]
) => {

    if (!allowedRoles.includes(role)) {
        throw new AppError(
            'You do not have permission to perform this action',
            403,
            'INSUFFICIENT_PERMISSIONS'
        );
    }
};

export const requirePermission = (
    role: WorkspaceRole,
    permission: Permission
) => {

    if (!hasPermission(role, permission)) {
        throw new AppError(
            'You do not have permission to perform this action',
            403,
            'INSUFFICIENT_PERMISSIONS'
        );
    }
};

const canManageTargetRole = (
    actorRole: WorkspaceRole,
    targetRole: WorkspaceRole
): boolean => {

    if (targetRole === 'OWNER') {
        return false;
    }

    if (actorRole === 'OWNER') {
        return true;
    }

    if (actorRole === 'ADMIN') {
        return (
            targetRole === 'MANAGER' ||
            targetRole === 'MEMBER'
        );
    }

    return false;
};

export const canRemoveMember = (
    actorRole: WorkspaceRole,
    targetRole: WorkspaceRole
): boolean => {

    return (
        hasPermission(actorRole, 'MEMBER_REMOVE') &&
        canManageTargetRole(actorRole, targetRole)
    );
};

export const canInviteRole = (
    actorRole: WorkspaceRole,
    targetRole: WorkspaceRole
): boolean => {

    return (
        hasPermission(actorRole, 'INVITATION_CREATE') &&
        canManageTargetRole(actorRole, targetRole)
    );
};

export const canChangeMemberRole = (
    actorRole: WorkspaceRole,
    currentRole: WorkspaceRole,
    newRole: WorkspaceRole
): boolean => {

    return (
        hasPermission(actorRole, 'MEMBER_ROLE_UPDATE') &&
        canManageTargetRole(actorRole, currentRole) &&
        canManageTargetRole(actorRole, newRole)
    );
};