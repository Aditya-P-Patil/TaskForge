import type { RequestHandler } from 'express';

import { AppError } from '../../utils/AppError.js';

import {
    workspaceIdSchema
} from '../workspaces/workspace.schema.js';

import {
    projectIdSchema,
    projectQuerySchema
} from './project.schema.js';

import * as projectService
    from './project.service.js';

const getAuthenticatedUserId = (
    userId: string | undefined
): string => {

    if (!userId) {
        throw new AppError(
            'Authentication required',
            401,
            'UNAUTHORIZED'
        );
    }

    return userId;
};

const parseWorkspaceId = (
    value: unknown
): string => {

    const result =
        workspaceIdSchema.safeParse(value);

    if (!result.success) {
        throw new AppError(
            'Invalid workspace ID',
            400,
            'INVALID_WORKSPACE_ID'
        );
    }

    return result.data;
};

const parseProjectId = (
    value: unknown
): string => {

    const result =
        projectIdSchema.safeParse(value);

    if (!result.success) {
        throw new AppError(
            'Invalid project ID',
            400,
            'INVALID_PROJECT_ID'
        );
    }

    return result.data;
};

export const createProjectController: RequestHandler =
    async (req, res) => {

        const userId =
            getAuthenticatedUserId(req.userId);

        const workspaceId =
            parseWorkspaceId(req.params.id);

        const project =
            await projectService.createProject(
                workspaceId,
                userId,
                req.body
            );

        res.status(201).json({
            success: true,
            message: 'Project created successfully',
            data: { project }
        });
    };

export const getProjectsController: RequestHandler =
    async (req, res) => {

        const userId =
            getAuthenticatedUserId(req.userId);

        const workspaceId =
            parseWorkspaceId(req.params.id);

        const result =
            projectQuerySchema.safeParse(req.query);

        if (!result.success) {
            throw new AppError(
                'Invalid project query parameters',
                400,
                'VALIDATION_ERROR',

                result.error.issues.map(issue => ({
                    field: issue.path.join('.'),
                    message: issue.message
                }))
            );
        }

        const data =
            await projectService.getWorkspaceProjects(
                workspaceId,
                userId,
                result.data
            );

        res.status(200).json({
            success: true,
            message: 'Projects retrieved successfully',
            data
        });
    };

export const getProjectController: RequestHandler =
    async (req, res) => {

        const userId =
            getAuthenticatedUserId(req.userId);

        const workspaceId =
            parseWorkspaceId(req.params.id);

        const projectId =
            parseProjectId(req.params.projectId);

        const project =
            await projectService.getProject(
                workspaceId,
                projectId,
                userId
            );

        res.status(200).json({
            success: true,
            message: 'Project retrieved successfully',
            data: { project }
        });
    };

export const updateProjectController: RequestHandler =
    async (req, res) => {

        const userId =
            getAuthenticatedUserId(req.userId);

        const workspaceId =
            parseWorkspaceId(req.params.id);

        const projectId =
            parseProjectId(req.params.projectId);

        const project =
            await projectService.updateProject(
                workspaceId,
                projectId,
                userId,
                req.body
            );

        res.status(200).json({
            success: true,
            message: 'Project updated successfully',
            data: { project }
        });
    };

export const deleteProjectController: RequestHandler =
    async (req, res) => {

        const userId =
            getAuthenticatedUserId(req.userId);

        const workspaceId =
            parseWorkspaceId(req.params.id);

        const projectId =
            parseProjectId(req.params.projectId);

        const project =
            await projectService.deleteProject(
                workspaceId,
                projectId,
                userId
            );

        res.status(200).json({
            success: true,
            message: 'Project deleted successfully',
            data: { project }
        });
    };