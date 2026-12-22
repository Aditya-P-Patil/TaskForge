import prisma from '../../config/database.js';

import type {
    Prisma,
    WorkspaceRole
} from '../../generated/prisma/client.js';

const invitationSelect = {

    id: true,
    workspaceId: true,
    email: true,
    role: true,
    status: true,
    expiresAt: true,
    acceptedAt: true,
    createdAt: true,
    invitedById: true,

    invitedBy: {
        select: {
            id: true,
            name: true,
            avatarUrl: true
        }
    }

} as const;

interface CreateInvitationData {
    workspaceId: string;
    invitedById: string;
    email: string;
    role: WorkspaceRole;
    tokenHash: string;
    expiresAt: Date;
}

export const createInvitation = async (
    data: CreateInvitationData,
    db: Prisma.TransactionClient
) => {

    return db.invitation.create({
        data,
        select: invitationSelect
    });
};

export const findActiveInvitation = async (
    workspaceId: string,
    email: string,
    db: Prisma.TransactionClient
) => {

    return db.invitation.findFirst({
        where: {
            workspaceId,
            email,
            status: 'PENDING',
            expiresAt: {
                gt: new Date()
            }
        },
        select: invitationSelect
    });
};

export const findWorkspaceInvitations = async (
    workspaceId: string,
    db: Prisma.TransactionClient
) => {

    return db.invitation.findMany({
        where: {
            workspaceId
        },
        select: invitationSelect,
        orderBy: {
            createdAt: 'desc'
        }
    });
};

export const findInvitationById = async (
    workspaceId: string,
    invitationId: string,
    db: Prisma.TransactionClient
) => {

    return db.invitation.findFirst({
        where: {
            id: invitationId,
            workspaceId
        },
        select: invitationSelect
    });
};

export const findInvitationByToken = async (
    tokenHash: string,
    db: Prisma.TransactionClient = prisma
) => {

    return db.invitation.findUnique({
        where: {
            tokenHash
        },
        select: invitationSelect
    });
};

export const expirePendingInvitations = async (
    workspaceId: string,
    db: Prisma.TransactionClient
) => {

    return db.invitation.updateMany({
        where: {
            workspaceId,
            status: 'PENDING',
            expiresAt: {
                lte: new Date()
            }
        },
        data: {
            status: 'EXPIRED'
        }
    });
};

export const findUserByEmail = async (
    email: string,
    db: Prisma.TransactionClient
) => {

    return db.user.findUnique({
        where: { email },
        select: {
            id: true,
            email: true
        }
    });
};

export const findUserById = async (
    id: string,
    db: Prisma.TransactionClient
) => {

    return db.user.findUnique({
        where: { id },
        select: {
            id: true,
            email: true
        }
    });
};

export const createMembership = async (
    workspaceId: string,
    userId: string,
    role: WorkspaceRole,
    db: Prisma.TransactionClient
) => {

    return db.workspaceMember.create({
        data: {
            workspaceId,
            userId,
            role
        },
        select: {
            id: true,
            workspaceId: true,
            userId: true,
            role: true,
            joinedAt: true,

            workspace: {
                select: {
                    id: true,
                    name: true
                }
            }
        }
    });
};

export const markInvitationAccepted = async (
    invitationId: string,
    db: Prisma.TransactionClient
) => {

    const now = new Date();

    return db.invitation.updateMany({
        where: {
            id: invitationId,
            status: 'PENDING',
            expiresAt: {
                gt: now
            }
        },
        data: {
            status: 'ACCEPTED',
            acceptedAt: now
        }
    });
};

export const revokeInvitation = async (
    invitationId: string,
    db: Prisma.TransactionClient
) => {

    return db.invitation.update({
        where: {
            id: invitationId
        },
        data: {
            status: 'REVOKED'
        },
        select: invitationSelect
    });
};