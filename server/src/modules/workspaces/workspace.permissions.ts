import type {
    WorkspaceRole
} from '../../generated/prisma/client.js';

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

    // Workspace permissions

    WORKSPACE_VIEW: ALL_ROLES,
    WORKSPACE_UPDATE: ADMIN_ROLES,
    WORKSPACE_DELETE: ['OWNER'],

    // Member permissions

    MEMBER_VIEW: ALL_ROLES,
    MEMBER_REMOVE: ADMIN_ROLES,
    MEMBER_ROLE_UPDATE: ADMIN_ROLES,

    // Invitation permissions

    INVITATION_CREATE: ADMIN_ROLES,
    INVITATION_VIEW: ADMIN_ROLES,
    INVITATION_REVOKE: ADMIN_ROLES,

    // Project permissions

    PROJECT_VIEW: ALL_ROLES,
    PROJECT_CREATE: MANAGEMENT_ROLES,
    PROJECT_UPDATE: MANAGEMENT_ROLES,
    PROJECT_DELETE: ADMIN_ROLES,

    // Task permissions

    TASK_VIEW: ALL_ROLES,
    TASK_CREATE: MANAGEMENT_ROLES,
    TASK_UPDATE: MANAGEMENT_ROLES,
    TASK_ASSIGN: MANAGEMENT_ROLES,
    TASK_UPDATE_STATUS: MANAGEMENT_ROLES,
    TASK_UPDATE_ASSIGNED: ALL_ROLES,
    TASK_DELETE: MANAGEMENT_ROLES,

    // Collaboration permissions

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