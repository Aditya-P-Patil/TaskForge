import type {
    Request,
    Response
} from 'express';

import { AppError } from '../../utils/AppError.js';

import * as taskService
    from './task.service.js';

import {
    taskIdSchema,
    taskQuerySchema,
    myTaskQuerySchema
} from './task.schema.js';


const getUserId = (req: Request): string => {

    if (!req.userId) {

        throw new AppError(
            'Unauthorized',
            401,
            'UNAUTHORIZED'
        );
    }

    return req.userId;
};


const parseId = (
    value: unknown,
    field: string
): string => {

    const result = taskIdSchema.safeParse(value);

    if (!result.success) {

        throw new AppError(
            `Invalid ${field}`,
            400,
            'INVALID_ID'
        );
    }

    return result.data;
};


const getContext = (req: Request) => ({

    workspaceId: parseId(
        req.params.workspaceId,
        'workspace ID'
    ),

    projectId: parseId(
        req.params.projectId,
        'project ID'
    ),

    userId: getUserId(req)
});


export const createTaskController = async (
    req: Request,
    res: Response
) => {

    const {
        workspaceId,
        projectId,
        userId
    } = getContext(req);

    const task = await taskService.createTask(
        workspaceId,
        projectId,
        userId,
        req.body
    );

    res.status(201).json({

        success: true,

        message: 'Task created successfully',

        data: { task }
    });
};


export const getProjectTasksController = async (
    req: Request,
    res: Response
) => {

    const {
        workspaceId,
        projectId,
        userId
    } = getContext(req);

    const query =
        taskQuerySchema.safeParse(req.query);

    if (!query.success) {

        throw new AppError(
            'Invalid task query',
            400,
            'VALIDATION_ERROR',

            query.error.issues.map(issue => ({
                field: issue.path.join('.'),
                message: issue.message
            }))
        );
    }

    const data = await taskService.getProjectTasks(
        workspaceId,
        projectId,
        userId,
        query.data
    );

    res.status(200).json({

        success: true,

        message: 'Tasks retrieved successfully',

        data
    });
};


export const getTaskController = async (
    req: Request,
    res: Response
) => {

    const {
        workspaceId,
        projectId,
        userId
    } = getContext(req);

    const taskId = parseId(
        req.params.taskId,
        'task ID'
    );

    const task = await taskService.getTask(
        workspaceId,
        projectId,
        taskId,
        userId
    );

    res.status(200).json({

        success: true,

        message: 'Task retrieved successfully',

        data: { task }
    });
};


export const updateTaskController = async (
    req: Request,
    res: Response
) => {

    const {
        workspaceId,
        projectId,
        userId
    } = getContext(req);

    const taskId = parseId(
        req.params.taskId,
        'task ID'
    );

    const task = await taskService.updateTask(
        workspaceId,
        projectId,
        taskId,
        userId,
        req.body
    );

    res.status(200).json({

        success: true,

        message: 'Task updated successfully',

        data: { task }
    });
};


export const deleteTaskController = async (
    req: Request,
    res: Response
) => {

    const {
        workspaceId,
        projectId,
        userId
    } = getContext(req);

    const taskId = parseId(
        req.params.taskId,
        'task ID'
    );

    const task = await taskService.deleteTask(
        workspaceId,
        projectId,
        taskId,
        userId
    );

    res.status(200).json({

        success: true,

        message: 'Task deleted successfully',

        data: { task }
    });
};

export const assignTaskController = async (
    req: Request,
    res: Response
) => {

    const {
        workspaceId,
        projectId,
        userId
    } = getContext(req);

    const taskId = parseId(
        req.params.taskId,
        'task ID'
    );

    const task = await taskService.assignTask(
        workspaceId,
        projectId,
        taskId,
        userId,
        req.body
    );

    res.status(200).json({

        success: true,

        message: task.assigneeId
            ? 'Task assigned successfully'
            : 'Task unassigned successfully',

        data: { task }
    });
};


export const updateTaskStatusController = async (
    req: Request,
    res: Response
) => {

    const {
        workspaceId,
        projectId,
        userId
    } = getContext(req);

    const taskId = parseId(
        req.params.taskId,
        'task ID'
    );

    const task = await taskService.updateTaskStatus(
        workspaceId,
        projectId,
        taskId,
        userId,
        req.body
    );

    res.status(200).json({

        success: true,

        message: 'Task status updated successfully',

        data: { task }
    });
};


export const getMyTasksController = async (
    req: Request,
    res: Response
) => {

    const userId = getUserId(req);

    const query =
        myTaskQuerySchema.safeParse(req.query);

    if (!query.success) {

        throw new AppError(
            'Invalid task query',
            400,
            'VALIDATION_ERROR',

            query.error.issues.map(issue => ({
                field: issue.path.join('.'),
                message: issue.message
            }))
        );
    }

    const data = await taskService.getMyTasks(
        userId,
        query.data
    );

    res.status(200).json({

        success: true,

        message: 'Assigned tasks retrieved successfully',

        data
    });
};


export const getTaskStatsController = async (
    req: Request,
    res: Response
) => {

    const {
        workspaceId,
        projectId,
        userId
    } = getContext(req);

    const stats = await taskService.getTaskStats(
        workspaceId,
        projectId,
        userId
    );

    res.status(200).json({

        success: true,

        message: 'Task statistics retrieved successfully',

        data: { stats }
    });
};