import { AppError } from '../../utils/AppError.js';

import * as taskRepository
    from './task.repository.js';

import * as projectRepository
    from '../projects/project.repository.js';

import * as workspaceRepository
    from '../workspaces/workspace.repository.js';

import {
    requireMembership,
    requirePermission
} from '../workspaces/workspace.authorization.js';

import {
    hasPermission,
    type Permission
} from '../workspaces/workspace.permissions.js';

import type {
    Prisma,
    WorkspaceRole
} from '../../generated/prisma/client.js';

import type {
    CreateTaskInput,
    UpdateTaskInput,
    TaskQuery,
    AssignTaskInput,
    UpdateTaskStatusInput,
    MyTaskQuery
} from './task.types.js';

import {
    publishTaskChange,
    type TaskChangeKind
} from '../../realtime/task.events.js';


const withTaskPermission = async <T>(
    workspaceId: string,
    projectId: string,
    userId: string,
    permission: Permission,
    operation: (
        tx: Prisma.TransactionClient,
        role: WorkspaceRole
    ) => Promise<T>
): Promise<T> => {

    return workspaceRepository.withWorkspaceTransaction(

        workspaceId,

        async tx => {

            const membership = requireMembership(
                await workspaceRepository.findMembership(
                    workspaceId,
                    userId,
                    tx
                )
            );

            requirePermission(
                membership.role,
                permission
            );

            const project =
                await projectRepository.findProjectById(
                    workspaceId,
                    projectId,
                    tx
                );

            if (!project) {

                throw new AppError(
                    'Project not found',
                    404,
                    'PROJECT_NOT_FOUND'
                );
            }

            return operation(
                tx,
                membership.role
            );
        }
    );
};

const withTaskMutation = async <
    T extends {
        id: string;
        assigneeId?: string | null;
    }
>(

    workspaceId: string,

    projectId: string,

    userId: string,

    permission: Permission,

    kind: TaskChangeKind,

    existingTaskId: string | null,

    operation: (
        tx: Prisma.TransactionClient,
        role: WorkspaceRole
    ) => Promise<T>

): Promise<T> => {

    const { result, affectedUserIds } =

        await withTaskPermission(

            workspaceId,
            projectId,
            userId,
            permission,

            async (tx, role) => {

                const previousTask =
                    existingTaskId

                        ? await taskRepository.findTaskById(
                            projectId,
                            existingTaskId,
                            tx
                        )

                        : null;

                const result =
                    await operation(tx, role);

                if (

                    kind === 'CREATED' ||

                    kind === 'DELETED'

                ) {

                    await workspaceRepository
                        .bumpWorkspaceTaskCountRevision(

                            workspaceId,

                            tx
                        );
                }

                const affectedUsers =
                    new Set<string>();

                if (previousTask?.assigneeId) {

                    affectedUsers.add(
                        previousTask.assigneeId
                    );
                }

                if (result.assigneeId) {

                    affectedUsers.add(
                        result.assigneeId
                    );
                }

                return {
                    result,
                    affectedUserIds: [...affectedUsers]
                };
            }
        );

    void publishTaskChange(

        workspaceId,
        projectId,
        result.id,
        kind,
        affectedUserIds

    );

    return result;
};

const requireTask = <T>(
    task: T | null
): T => {

    if (!task) {

        throw new AppError(
            'Task not found',
            404,
            'TASK_NOT_FOUND'
        );
    }

    return task;
};


const validateDates = (
    startDate: Date | null,
    dueDate: Date | null
) => {

    if (
        startDate &&
        dueDate &&
        dueDate < startDate
    ) {

        throw new AppError(
            'Due date cannot be before start date',
            400,
            'INVALID_TASK_DATES'
        );
    }
};


export const createTask = async (
    workspaceId: string,
    projectId: string,
    userId: string,
    input: CreateTaskInput
) => {

    return withTaskMutation(

        workspaceId,
        projectId,
        userId,
        'TASK_CREATE',
        'CREATED',
        null,

        async tx => {

            const status =
                input.status ?? 'TO_DO';

            const position =
                await taskRepository.getNextPosition(
                    projectId,
                    status,
                    tx
                );

            const completedAt =
                status === 'DONE'
                    ? new Date()
                    : null;

            return taskRepository.createTask(
                projectId,
                userId,
                input,
                position,
                completedAt,
                tx
            );
        }
    );
};


export const getProjectTasks = async (
    workspaceId: string,
    projectId: string,
    userId: string,
    query: TaskQuery
) => {

    return withTaskPermission(

        workspaceId,
        projectId,
        userId,
        'TASK_VIEW',

        tx => taskRepository.findProjectTasks(
            projectId,
            query,
            tx
        )
    );
};


export const getTask = async (
    workspaceId: string,
    projectId: string,
    taskId: string,
    userId: string
) => {

    return withTaskPermission(

        workspaceId,
        projectId,
        userId,
        'TASK_VIEW',

        async tx => {

            return requireTask(
                await taskRepository.findTaskById(
                    projectId,
                    taskId,
                    tx
                )
            );
        }
    );
};


export const updateTask = async (
    workspaceId: string,
    projectId: string,
    taskId: string,
    userId: string,
    input: UpdateTaskInput
) => {

    return withTaskMutation(

        workspaceId,
        projectId,
        userId,
        'TASK_UPDATE',
        'UPDATED',
        taskId,

        async tx => {

            const task = requireTask(
                await taskRepository.findTaskById(
                    projectId,
                    taskId,
                    tx
                )
            );

            const startDate =
                input.startDate === undefined
                    ? task.startDate
                    : input.startDate === null
                        ? null
                        : new Date(input.startDate);

            const dueDate =
                input.dueDate === undefined
                    ? task.dueDate
                    : input.dueDate === null
                        ? null
                        : new Date(input.dueDate);

            validateDates(startDate, dueDate);

            let position = task.position;

            let completedAt = task.completedAt;

            if (
                input.status &&
                input.status !== task.status
            ) {

                position =
                    await taskRepository.getNextPosition(
                        projectId,
                        input.status,
                        tx
                    );

                completedAt =
                    input.status === 'DONE'
                        ? new Date()
                        : null;
            }

            return taskRepository.updateTask(

                projectId,

                taskId,

                {
                    ...input,
                    position,
                    completedAt
                },

                tx
            );
        }
    );
};


export const deleteTask = async (
    workspaceId: string,
    projectId: string,
    taskId: string,
    userId: string
) => {

    return withTaskMutation(

        workspaceId,
        projectId,
        userId,
        'TASK_DELETE',
        'DELETED',
        taskId,

        async tx => {

            requireTask(
                await taskRepository.findTaskById(
                    projectId,
                    taskId,
                    tx
                )
            );

            return taskRepository.deleteTask(
                projectId,
                taskId,
                tx
            );
        }
    );
};

export const assignTask = async (
    workspaceId: string,
    projectId: string,
    taskId: string,
    userId: string,
    input: AssignTaskInput
) => {

    return withTaskMutation(

        workspaceId,
        projectId,
        userId,
        'TASK_ASSIGN',
        'ASSIGNMENT_CHANGED',
        taskId,

        async tx => {

            requireTask(
                await taskRepository.findTaskById(
                    projectId,
                    taskId,
                    tx
                )
            );

            if (input.assigneeId !== null) {

                const membership =
                    await workspaceRepository.findMembership(
                        workspaceId,
                        input.assigneeId,
                        tx
                    );

                if (!membership) {

                    throw new AppError(
                        'Assignee must be a workspace member',
                        400,
                        'INVALID_ASSIGNEE'
                    );
                }
            }

            return taskRepository.assignTask(
                projectId,
                taskId,
                input.assigneeId,
                tx
            );
        }
    );
};


export const updateTaskStatus = async (
    workspaceId: string,
    projectId: string,
    taskId: string,
    userId: string,
    input: UpdateTaskStatusInput
) => {

    return withTaskMutation(

        workspaceId,
        projectId,
        userId,
        'TASK_UPDATE_ASSIGNED',
        'STATUS_CHANGED',
        taskId,

        async (tx, role) => {

            const task = requireTask(
                await taskRepository.findTaskById(
                    projectId,
                    taskId,
                    tx
                )
            );

            const canUpdateAnyTask =
                hasPermission(
                    role,
                    'TASK_UPDATE_STATUS'
                );

            const isAssigned =
                task.assigneeId === userId;

            if (
                !canUpdateAnyTask &&
                !isAssigned
            ) {

                throw new AppError(
                    'You can only update your assigned tasks',
                    403,
                    'INSUFFICIENT_PERMISSIONS'
                );
            }

            if (task.status === input.status) {
                return task;
            }

            const position =
                await taskRepository.getNextPosition(
                    projectId,
                    input.status,
                    tx
                );

            const completedAt =
                input.status === 'DONE'
                    ? new Date()
                    : null;

            return taskRepository.updateTask(

                projectId,

                taskId,

                {
                    status: input.status,
                    position,
                    completedAt
                },

                tx
            );
        }
    );
};


export const getMyTasks = async (
    userId: string,
    query: MyTaskQuery
) => {

    return taskRepository.findMyTasks(
        userId,
        query
    );
};


export const getTaskStats = async (
    workspaceId: string,
    projectId: string,
    userId: string
) => {

    return withTaskPermission(

        workspaceId,
        projectId,
        userId,
        'TASK_VIEW',

        tx => taskRepository.getTaskStats(
            projectId,
            tx
        )
    );
};