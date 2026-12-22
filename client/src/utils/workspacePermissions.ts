import type {
    WorkspaceRole
} from '../types/workspace.types';

export const canManageWorkspace = (
    role: WorkspaceRole
): boolean => {

    return role === 'OWNER' ||
           role === 'ADMIN';
};

export const canRemoveMember = (
    actorRole: WorkspaceRole,
    targetRole: WorkspaceRole,
    actorId: string,
    targetId: string
): boolean => {

    if (actorId === targetId)
        return false;

    if (targetRole === 'OWNER')
        return false;

    if (actorRole === 'OWNER')
        return true;

    if (actorRole === 'ADMIN') {

        return targetRole === 'MANAGER' ||
               targetRole === 'MEMBER';
    }

    return false;
};

export const canInviteRole = (
    actorRole: WorkspaceRole,
    targetRole: WorkspaceRole
): boolean => {

    if (targetRole === 'OWNER')
        return false;

    if (actorRole === 'OWNER')
        return true;

    if (actorRole === 'ADMIN') {

        return targetRole === 'MANAGER' ||
               targetRole === 'MEMBER';
    }

    return false;
};