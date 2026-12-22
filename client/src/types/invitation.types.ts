import type { WorkspaceRole } from './workspace.types';

export type InvitationRole = Exclude<
    WorkspaceRole,
    'OWNER'
>;

export type InvitationStatus =
    | 'PENDING'
    | 'ACCEPTED'
    | 'REVOKED'
    | 'EXPIRED';

export interface Invitation {
    id: string;
    workspaceId: string;
    email: string;
    role: InvitationRole;
    status: InvitationStatus;
    expiresAt: string;
    acceptedAt: string | null;
    createdAt: string;
    invitedById: string;

    invitedBy: {
        id: string;
        name: string;
        avatarUrl: string | null;
    };
}

export interface CreateInvitationInput {
    email: string;
    role: InvitationRole;
}

export interface CreateInvitationResponse {
    success: boolean;
    message: string;

    data: {
        invitation: Invitation;
        invitationLink: string;
    };
}

export interface InvitationsResponse {
    success: boolean;

    data: {
        invitations: Invitation[];
    };
}

export interface RevokeInvitationResponse {
    success: boolean;
    message: string;

    data: {
        invitation: Invitation;
    };
}

export interface AcceptInvitationInput {
    token: string;
}

export interface AcceptInvitationResponse {
    success: boolean;
    message: string;

    data: {
        membership: {
            workspaceId: string;
            role: InvitationRole;
        };
    };
}