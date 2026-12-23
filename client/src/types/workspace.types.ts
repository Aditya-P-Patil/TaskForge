export type WorkspaceRole =
    | 'OWNER'
    | 'ADMIN'
    | 'MANAGER'
    | 'MEMBER';

export interface WorkspaceOwner {
    id: string;
    name: string;
    avatarUrl: string | null;
}

export interface Workspace {
    id: string;
    name: string;
    description: string | null;
    ownerId: string;
    createdAt: string;
    updatedAt: string;

    owner: WorkspaceOwner;

    role: WorkspaceRole;
    joinedAt?: string;
    taskCount?: number;

    _count: {
        members: number;
        projects: number;
    };
}

export interface CreateWorkspaceInput {
    name: string;
    description?: string;
}

export interface UpdateWorkspaceInput {
    name?: string;
    description?: string | null;
}

export interface WorkspacesResponse {
    success: boolean;
    data: {
        workspaces: Workspace[];
    };
}

export interface WorkspaceResponse {
    success: boolean;
    message?: string;
    data: {
        workspace: Workspace;
    };
}

export interface DeleteWorkspaceResponse {
    success: boolean;
    message: string;
}

export interface WorkspaceMember {
    id: string;
    userId: string;
    role: WorkspaceRole;
    joinedAt: string;

    user: {
        id: string;
        name: string;
        email: string;
        avatarUrl: string | null;
    };
}

export interface WorkspaceMembersResponse {
    success: boolean;
    data: {
        members: WorkspaceMember[];
    };
}

export interface RemoveMemberResponse {
    success: boolean;
    message: string;
}

export type AssignableWorkspaceRole =
    Exclude<WorkspaceRole, 'OWNER'>;

export interface UpdateMemberRoleInput {
    role: AssignableWorkspaceRole;
}

export interface UpdateMemberRoleResponse {
    success: boolean;
    message: string;
    data: {
        member: WorkspaceMember;
    };
}