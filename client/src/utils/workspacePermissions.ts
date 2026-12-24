import type {
    WorkspaceRole
} from '../types/workspace.types';

const ALL_ROLES = [
    'OWNER',
    'ADMIN',
    'MANAGER',
    'MEMBER'
] as const;

const ADMIN_ROLES = [
    'OWNER',
    'ADMIN'
] as const;

const MANAGEMENT_ROLES = [
    'OWNER',
    'ADMIN',
    'MANAGER'
] as const;

export const PERMISSIONS = {

    WORKSPACE_VIEW: ALL_ROLES,
    WORKSPACE_UPDATE: ADMIN_ROLES,
    WORKSPACE_DELETE: ['OWNER'],

    MEMBER_VIEW: ALL_ROLES,
    MEMBER_REMOVE: ADMIN_ROLES,
    MEMBER_ROLE_UPDATE: ADMIN_ROLES,

    INVITATION_CREATE: ADMIN_ROLES,
    INVITATION_VIEW: ADMIN_ROLES,
    INVITATION_REVOKE: ADMIN_ROLES,

    PROJECT_VIEW: ALL_ROLES,
    PROJECT_CREATE: MANAGEMENT_ROLES,
    PROJECT_UPDATE: MANAGEMENT_ROLES,
    PROJECT_DELETE: ADMIN_ROLES,

    TASK_VIEW: ALL_ROLES,
    TASK_CREATE: MANAGEMENT_ROLES,
    TASK_UPDATE: MANAGEMENT_ROLES,
    TASK_ASSIGN: MANAGEMENT_ROLES,
    TASK_UPDATE_STATUS: MANAGEMENT_ROLES,
    TASK_UPDATE_ASSIGNED: ALL_ROLES,
    TASK_DELETE: MANAGEMENT_ROLES,

    MESSAGE_VIEW: ALL_ROLES,
    MESSAGE_SEND: ALL_ROLES,
    COMMENT_CREATE: ALL_ROLES,
    ATTACHMENT_UPLOAD: ALL_ROLES

} as const satisfies Record<
    string,
    readonly WorkspaceRole[]
>;

export type Permission = keyof typeof PERMISSIONS;

export const hasPermission = (
    role: WorkspaceRole,
    permission: Permission
): boolean => {

    const allowedRoles: readonly WorkspaceRole[] =
        PERMISSIONS[permission];

    return allowedRoles.includes(role);
};

export const canManageWorkspace = (
    role: WorkspaceRole
): boolean => {

    return hasPermission(role, 'WORKSPACE_UPDATE');
};

const canManageTargetRole = (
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

export const canRemoveMember = (
    actorRole: WorkspaceRole,
    targetRole: WorkspaceRole,
    actorId: string,
    targetId: string
): boolean => {

    return (
        actorId !== targetId &&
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
    newRole: WorkspaceRole,
    actorId: string,
    targetId: string
): boolean => {

    return (
        actorId !== targetId &&
        hasPermission(actorRole, 'MEMBER_ROLE_UPDATE') &&
        canManageTargetRole(actorRole, currentRole) &&
        canManageTargetRole(actorRole, newRole)
    );
};

export const getAssignableRoles = (
    actorRole: WorkspaceRole
): Exclude<WorkspaceRole, 'OWNER'>[] => {

    if (actorRole === 'OWNER')
        return ['ADMIN', 'MANAGER', 'MEMBER'];

    if (actorRole === 'ADMIN')
        return ['MANAGER', 'MEMBER'];

    return [];
};

export const canUpdateTaskStatus = (
    role: WorkspaceRole,
    assigneeId: string | null,
    userId: string
): boolean => {

    return (
        hasPermission(role, 'TASK_UPDATE_STATUS') ||

        (
            hasPermission(role, 'TASK_UPDATE_ASSIGNED') &&
            assigneeId === userId
        )
    );

};