import type {
    Prisma
} from '../../generated/prisma/client.js';

import type {
    CreateProjectInput,
    UpdateProjectInput,
    ProjectQuery
} from './project.types.js';

const projectSelect = {

    id: true,
    workspaceId: true,
    createdById: true,
    name: true,
    description: true,
    status: true,
    color: true,
    startDate: true,
    dueDate: true,
    createdAt: true,
    updatedAt: true,

    createdBy: {
        select: {
            id: true,
            name: true,
            avatarUrl: true
        }
    }

} as const;

export const createProject = async (
    workspaceId: string,
    userId: string,
    input: CreateProjectInput,
    db: Prisma.TransactionClient
) => {

    return db.project.create({

        data: {
            ...input,
            workspaceId,
            createdById: userId
        },

        select: projectSelect
    });
};

export const findWorkspaceProjects = async (
    workspaceId: string,
    query: ProjectQuery,
    db: Prisma.TransactionClient
) => {

    const where: Prisma.ProjectWhereInput = {
        workspaceId
    };

    if (query.status) {
        where.status = query.status;
    }

    if (query.search) {

        where.OR = [
            {
                name: {
                    contains: query.search,
                    mode: 'insensitive'
                }
            },
            {
                description: {
                    contains: query.search,
                    mode: 'insensitive'
                }
            }
        ];
    }

    const orderBy: Prisma.ProjectOrderByWithRelationInput =
        query.sortBy === 'dueDate'
            ? {
                dueDate: {
                    sort: query.sortOrder,
                    nulls: 'last'
                }
            }
            : {
                [query.sortBy]: query.sortOrder
            };

    const [projects, total] = await Promise.all([

        db.project.findMany({

            where,

            select: projectSelect,

            orderBy: [
                orderBy,
                { id: 'asc' }
            ],

            skip: (query.page - 1) * query.limit,

            take: query.limit
        }),

        db.project.count({ where })

    ]);

    return {
        projects,

        pagination: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages: Math.ceil(
                total / query.limit
            )
        }
    };
};

export const findProjectById = async (
    workspaceId: string,
    projectId: string,
    db: Prisma.TransactionClient
) => {

    return db.project.findFirst({

        where: {
            id: projectId,
            workspaceId
        },

        select: projectSelect
    });
};

export const updateProject = async (
    workspaceId: string,
    projectId: string,
    input: UpdateProjectInput,
    db: Prisma.TransactionClient
) => {

    return db.project.update({

        where: {
            id: projectId,
            workspaceId
        },

        data: input,

        select: projectSelect
    });
};

export const deleteProject = async (
    workspaceId: string,
    projectId: string,
    db: Prisma.TransactionClient
) => {

    return db.project.delete({

        where: {
            id: projectId,
            workspaceId
        },

        select: {
            id: true
        }
    });
};