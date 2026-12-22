import api from '../lib/api';

import type {
    CreateInvitationInput,
    CreateInvitationResponse,
    InvitationsResponse,
    RevokeInvitationResponse,
    AcceptInvitationInput,
    AcceptInvitationResponse
} from '../types/invitation.types';

export const createInvitation = async (
    workspaceId: string,
    input: CreateInvitationInput
) => {

    const response =
        await api.post<CreateInvitationResponse>(
            `/workspaces/${workspaceId}/invitations`,
            input
        );

    return response.data;
};

export const getWorkspaceInvitations = async (
    workspaceId: string
) => {

    const response =
        await api.get<InvitationsResponse>(
            `/workspaces/${workspaceId}/invitations`
        );

    return response.data;
};

export const revokeInvitation = async (
    workspaceId: string,
    invitationId: string
) => {

    const response =
        await api.delete<RevokeInvitationResponse>(
            `/workspaces/${workspaceId}/invitations/${invitationId}`
        );

    return response.data;
};

export const acceptInvitation = async (
    input: AcceptInvitationInput
) => {

    const response =
        await api.post<AcceptInvitationResponse>(
            '/invitations/accept',
            input
        );

    return response.data;
};