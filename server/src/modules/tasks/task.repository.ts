import prisma from '../../config/database.js';

import type {
    Prisma,
    TaskStatus
} from '../../generated/prisma/client.js';

import type {
    CreateTaskInput,
    UpdateTaskInput,
    TaskQuery,
    MyTaskQuery
} from './task.types.js';


const taskSelect = {

    id: true,
    projectId: true,
    createdById: true,
    assigneeId: true,

    title: true,
    description: true,

    status: true,
    priority: true,
    position: true,

    startDate: true,
    dueDate: true,
    completedAt: true,

    createdAt: true,
    updatedAt: true,

    createdBy: {
        select: {
            id: true,
            name: true,
            avatarUrl: true
        }
    },

    assignee: {
        select: {
            id: true,
            name: true,
            avatarUrl: true
        }
    }

} as const;


export const getNextPosition = async (
    projectId: string,
    status: TaskStatus,
    db: Prisma.TransactionClient
) => {

    const result = await db.task.aggregate({

        where: {
            projectId,
            status
        },

        _max: {
            position: true
        }
    });

    return (result._max.position ?? 0) + 1000;
};


export const createTask = async (
    projectId: string,
    userId: string,
    input: CreateTaskInput,
    position: number,
    completedAt: Date | null,
    db: Prisma.TransactionClient
) => {

    return db.task.create({

        data: {
            ...input,
            projectId,
            createdById: userId,
            position,
            completedAt
        },

        select: taskSelect
    });
};


export const findProjectTasks = async (
    projectId: string,
    query: TaskQuery,
    db: Prisma.TransactionClient
) => {

    const where: Prisma.TaskWhereInput = {
        projectId
    };

    if (query.status) {
        where.status = query.status;
    }

    if (query.priority) {
        where.priority = query.priority;
    }

    if (query.assigneeId) {
        where.assigneeId = query.assigneeId;
    }

    if (query.search) {

        where.OR = [
            {
                title: {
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

    const orderBy: Prisma.TaskOrderByWithRelationInput =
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

    const [tasks, total] = await Promise.all([

        db.task.findMany({

            where,

            select: taskSelect,

            orderBy: [
                orderBy,
                { id: 'asc' }
            ],

            skip: (query.page - 1) * query.limit,

            take: query.limit
        }),

        db.task.count({ where })

    ]);

    return {

        tasks,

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


export const findTaskById = async (
    projectId: string,
    taskId: string,
    db: Prisma.TransactionClient
) => {

    return db.task.findFirst({

        where: {
            id: taskId,
            projectId
        },

        select: taskSelect
    });
};


type TaskUpdateData = UpdateTaskInput & {
    position?: number;
    completedAt?: Date | null;
};


export const updateTask = async (
    projectId: string,
    taskId: string,
    input: TaskUpdateData,
    db: Prisma.TransactionClient
) => {

    return db.task.update({

        where: {
            id: taskId,
            projectId
        },

        data: input,

        select: taskSelect
    });
};


export const deleteTask = async (
    projectId: string,
    taskId: string,
    db: Prisma.TransactionClient
) => {

    return db.task.delete({

        where: {
            id: taskId,
            projectId
        },

        select: {
            id: true
        }
    });
};

export const assignTask = async (
    projectId: string,
    taskId: string,
    assigneeId: string | null,
    db: Prisma.TransactionClient
) => {

    return db.task.update({

        where: {
            id: taskId,
            projectId
        },

        data: {
            assigneeId
        },

        select: taskSelect
    });
};


export const findMyTasks = async (
    userId: string,
    query: MyTaskQuery
) => {

    const where: Prisma.TaskWhereInput = {

        assigneeId: userId,

        project: {
            workspace: {
                members: {
                    some: {
                        userId
                    }
                }
            }
        }
    };

    if (query.status) {
        where.status = query.status;
    }

    if (query.priority) {
        where.priority = query.priority;
    }

    if (query.search) {

        where.OR = [
            {
                title: {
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

    const orderBy: Prisma.TaskOrderByWithRelationInput =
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

    return prisma.$transaction(async tx => {

        const [tasks, total] = await Promise.all([

            tx.task.findMany({

                where,

                select: {

                    ...taskSelect,

                    project: {
                        select: {
                            id: true,
                            name: true,
                            color: true,

                            workspace: {
                                select: {
                                    id: true,
                                    name: true
                                }
                            }
                        }
                    }
                },

                orderBy: [
                    orderBy,
                    { id: 'asc' }
                ],

                skip: (query.page - 1) * query.limit,

                take: query.limit
            }),

            tx.task.count({ where })

        ]);

        return {

            tasks,

            pagination: {
                page: query.page,
                limit: query.limit,
                total,
                totalPages: Math.ceil(
                    total / query.limit
                )
            }
        };

    }, {
        isolationLevel: 'RepeatableRead'
    });
};


export const getTaskStats = async (
    projectId: string,
    db: Prisma.TransactionClient
) => {

    const now = new Date();

    const [
        statusGroups,
        priorityGroups,
        overdue,
        unassigned
    ] = await Promise.all([

        db.task.groupBy({

            by: ['status'],

            where: {
                projectId
            },

            _count: {
                _all: true
            }
        }),

        db.task.groupBy({

            by: ['priority'],

            where: {
                projectId
            },

            _count: {
                _all: true
            }
        }),

        db.task.count({

            where: {
                projectId,

                status: {
                    not: 'DONE'
                },

                dueDate: {
                    lt: now
                }
            }
        }),

        db.task.count({

            where: {
                projectId,
                assigneeId: null
            }
        })

    ]);

    const byStatus = {
        TO_DO: 0,
        IN_PROGRESS: 0,
        IN_REVIEW: 0,
        DONE: 0
    };

    const byPriority = {
        LOW: 0,
        MEDIUM: 0,
        HIGH: 0,
        URGENT: 0
    };

    for (const group of statusGroups) {

        byStatus[group.status] =
            group._count._all;
    }

    for (const group of priorityGroups) {

        byPriority[group.priority] =
            group._count._all;
    }

    const total = Object.values(byStatus)
        .reduce((sum, count) => sum + count, 0);

    const completed = byStatus.DONE;

    const completionPercentage =
        total === 0
            ? 0
            : Math.round(
                completed / total * 100
            );

    return {

        total,
        completed,
        overdue,
        unassigned,
        completionPercentage,
        byStatus,
        byPriority
    };
};