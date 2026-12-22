import api from '../lib/api';

import type {
    CreateWorkspaceInput,
    UpdateWorkspaceInput,
    WorkspaceResponse,
    WorkspacesResponse,
    DeleteWorkspaceResponse,
    WorkspaceMembersResponse,
    RemoveMemberResponse,
    UpdateMemberRoleInput,
    UpdateMemberRoleResponse
} from '../types/workspace.types';

export const getWorkspaces = async () => {

    const response =
        await api.get<WorkspacesResponse>(
            '/workspaces'
        );

    return response.data;
};

export const getWorkspaceById = async (
    workspaceId: string
) => {

    const response =
        await api.get<WorkspaceResponse>(
            `/workspaces/${workspaceId}`
        );

    return response.data;
};

export const createWorkspace = async (
    input: CreateWorkspaceInput
) => {

    const response =
        await api.post<WorkspaceResponse>(
            '/workspaces',
            input
        );

    return response.data;
};

export const updateWorkspace = async (
    workspaceId: string,
    input: UpdateWorkspaceInput
) => {

    const response =
        await api.patch<WorkspaceResponse>(
            `/workspaces/${workspaceId}`,
            input
        );

    return response.data;
};

export const deleteWorkspace = async (
    workspaceId: string
) => {

    const response =
        await api.delete<DeleteWorkspaceResponse>(
            `/workspaces/${workspaceId}`
        );

    return response.data;
};

export const getWorkspaceMembers = async (
    workspaceId: string
) => {

    const response =
        await api.get<WorkspaceMembersResponse>(
            `/workspaces/${workspaceId}/members`
        );

    return response.data;
};

export const removeWorkspaceMember = async (
    workspaceId: string,
    userId: string
) => {

    const response =
        await api.delete<RemoveMemberResponse>(
            `/workspaces/${workspaceId}/members/${userId}`
        );

    return response.data;
};

export const updateWorkspaceMemberRole = async (
    workspaceId: string,
    userId: string,
    input: UpdateMemberRoleInput
) => {

    const response =
        await api.patch<UpdateMemberRoleResponse>(
            `/workspaces/${workspaceId}/members/${userId}/role`,
            input
        );

    return response.data;
};