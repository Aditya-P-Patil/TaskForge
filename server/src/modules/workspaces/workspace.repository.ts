import prisma from '../../config/database.js';

import type {
    Prisma,
    WorkspaceRole
} from '../../generated/prisma/client.js';

import type {
    CreateWorkspaceInput,
    UpdateWorkspaceInput
} from './workspace.types.js';

const workspaceSelect = {
    id: true,
    name: true,
    description: true,
    ownerId: true,
    createdAt: true,
    updatedAt: true,

    owner: {
        select: {
            id: true,
            name: true,
            avatarUrl: true
        }
    },

    _count: {
        select: {
            members: true,
            projects: true
        }
    }
} as const;

export const createWorkspace = async (
    userId: string,
    input: CreateWorkspaceInput
) => {

    return prisma.workspace.create({

        data: {
            name: input.name,
            description: input.description,
            ownerId: userId,

            members: {
                create: {
                    userId,
                    role: 'OWNER'
                }
            }
        },

        select: workspaceSelect
    });
};

export const findUserWorkspaces = async (
    userId: string
) => {

    return prisma.workspaceMember.findMany({

        where: {
            userId
        },

        select: {
            role: true,
            joinedAt: true,

            workspace: {
                select: workspaceSelect
            }
        },

        orderBy: {
            joinedAt: 'desc'
        }
    });
};

export const findWorkspaceForUser = async (
    workspaceId: string,
    userId: string,
    db: Prisma.TransactionClient = prisma
) => {

    return db.workspaceMember.findUnique({

        where: {
            workspaceId_userId: {
                workspaceId,
                userId
            }
        },

        select: {
            role: true,
            joinedAt: true,

            workspace: {

                select: {

                    ...workspaceSelect,

                    taskCountRevision: true
                }
            }
        }
    });
};

export const withWorkspaceTransaction = async <T>(
    workspaceId: string,
    operation: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> => {

    return prisma.$transaction(async tx => {

        await tx.$queryRaw`
            SELECT id
            FROM workspaces
            WHERE id = ${workspaceId}::uuid
            FOR UPDATE
        `;

        return operation(tx);
    });
};

export const findMembership = async (
    workspaceId: string,
    userId: string,
    db: Prisma.TransactionClient = prisma
) => {

    return db.workspaceMember.findUnique({
        where: {
            workspaceId_userId: {
                workspaceId,
                userId
            }
        }
    });
};

export const updateWorkspace = async (
    workspaceId: string,
    input: UpdateWorkspaceInput,
    db: Prisma.TransactionClient
) => {

    return db.workspace.update({
        where: {
            id: workspaceId
        },

        data: input,

        select: workspaceSelect
    });
};

export const deleteWorkspace = async (
    workspaceId: string,
    db: Prisma.TransactionClient
) => {

    return db.workspace.delete({
        where: {
            id: workspaceId
        },

        select: {
            id: true
        }
    });
};

export const findWorkspaceMembers = async (
    workspaceId: string,
    db: Prisma.TransactionClient
) => {

    return db.workspaceMember.findMany({

        where: {
            workspaceId
        },

        select: {
            id: true,
            userId: true,
            role: true,
            joinedAt: true,

            user: {
                select: {
                    id: true,
                    name: true,
                    email: true,
                    avatarUrl: true
                }
            }
        },

        orderBy: [
            { role: 'asc' },
            { joinedAt: 'asc' }
        ]
    });
};

export const deleteWorkspaceMember = async (
    workspaceId: string,
    userId: string,
    db: Prisma.TransactionClient
) => {

    await db.task.updateMany({

        where: {
            assigneeId: userId,

            project: {
                workspaceId
            }
        },

        data: {
            assigneeId: null
        }
    });

    return db.workspaceMember.delete({

        where: {
            workspaceId_userId: {
                workspaceId,
                userId
            }
        },

        select: {
            id: true,
            userId: true
        }
    });
};

export const updateWorkspaceMemberRole = async (
    workspaceId: string,
    userId: string,
    role: WorkspaceRole,
    db: Prisma.TransactionClient
) => {

    return db.workspaceMember.update({

        where: {
            workspaceId_userId: {
                workspaceId,
                userId
            }
        },

        data: {
            role
        },

        select: {
            id: true,
            userId: true,
            role: true,
            joinedAt: true,

            user: {
                select: {
                    id: true,
                    name: true,
                    email: true,
                    avatarUrl: true
                }
            }
        }
    });
};

export const countWorkspaceTasks = async (
    workspaceId: string,
    db: Prisma.TransactionClient = prisma
) => {

    return db.task.count({

        where: {

            project: {
                workspaceId
            }

        }

    });
};

export const bumpWorkspaceTaskCountRevision = async (

    workspaceId: string,

    db: Prisma.TransactionClient

): Promise<void> => {

    await db.$executeRaw`

        UPDATE workspaces

        SET task_count_revision = gen_random_uuid()

        WHERE id = ${workspaceId}::uuid

    `;
};