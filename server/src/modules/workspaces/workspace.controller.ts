import type { RequestHandler } from 'express';

import * as workspaceService
    from './workspace.service.js';

import type {
    CreateWorkspaceInput,
    UpdateWorkspaceInput,
    UpdateMemberRoleInput
} from './workspace.types.js';

import {
    workspaceIdSchema,
    memberIdSchema
} from './workspace.schema.js';

import { AppError } from '../../utils/AppError.js';

export const createWorkspaceController: RequestHandler =
    async (req, res) => {

        const userId = req.userId;

        if (!userId) {
            throw new AppError(
                'Authentication required',
                401,
                'UNAUTHORIZED'
            );
        }

        const input: CreateWorkspaceInput = req.body;

        const workspace =
            await workspaceService.createWorkspace(
                userId,
                input
            );

        res.status(201).json({
            success: true,
            message: 'Workspace created successfully',
            data: {
                workspace
            }
        });
    };

export const getWorkspacesController: RequestHandler =
    async (req, res) => {

        const userId = req.userId;

        if (!userId) {
            throw new AppError(
                'Authentication required',
                401,
                'UNAUTHORIZED'
            );
        }

        const workspaces =
            await workspaceService.getUserWorkspaces(userId);

        res.status(200).json({
            success: true,
            data: {
                workspaces
            }
        });
    };

export const getWorkspaceController: RequestHandler =
    async (req, res) => {

        const userId = req.userId;

        if (!userId) {
            throw new AppError(
                'Authentication required',
                401,
                'UNAUTHORIZED'
            );
        }

        const result =
            workspaceIdSchema.safeParse(req.params.id);

        if (!result.success) {
            throw new AppError(
                'Invalid workspace ID',
                400,
                'INVALID_WORKSPACE_ID'
            );
        }

        const workspace =
            await workspaceService.getWorkspaceById(
                result.data,
                userId
            );

        res.status(200).json({
            success: true,
            data: {
                workspace
            }
        });
    };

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

    const result = workspaceIdSchema.safeParse(value);

    if (!result.success) {
        throw new AppError(
            'Invalid workspace ID',
            400,
            'INVALID_WORKSPACE_ID'
        );
    }

    return result.data;
};

const parseMemberId = (
    value: unknown
): string => {

    const result = memberIdSchema.safeParse(value);

    if (!result.success) {
        throw new AppError(
            'Invalid member user ID',
            400,
            'INVALID_MEMBER_ID'
        );
    }

    return result.data;
};

export const updateWorkspaceController: RequestHandler =
    async (req, res) => {

        const userId =
            getAuthenticatedUserId(req.userId);

        const workspaceId =
            parseWorkspaceId(req.params.id);

        const input: UpdateWorkspaceInput = req.body;

        const workspace =
            await workspaceService.updateWorkspace(
                workspaceId,
                userId,
                input
            );

        res.status(200).json({
            success: true,
            message: 'Workspace updated successfully',
            data: {
                workspace
            }
        });
    };

export const deleteWorkspaceController: RequestHandler =
    async (req, res) => {

        const userId =
            getAuthenticatedUserId(req.userId);

        const workspaceId =
            parseWorkspaceId(req.params.id);

        await workspaceService.deleteWorkspace(
            workspaceId,
            userId
        );

        res.status(200).json({
            success: true,
            message: 'Workspace deleted successfully'
        });
    };

export const getWorkspaceMembersController: RequestHandler =
    async (req, res) => {

        const userId =
            getAuthenticatedUserId(req.userId);

        const workspaceId =
            parseWorkspaceId(req.params.id);

        const members =
            await workspaceService.getWorkspaceMembers(
                workspaceId,
                userId
            );

        res.status(200).json({
            success: true,
            data: {
                members
            }
        });
    };

export const removeWorkspaceMemberController: RequestHandler =
    async (req, res) => {

        const actorId =
            getAuthenticatedUserId(req.userId);

        const workspaceId =
            parseWorkspaceId(req.params.id);

        const targetUserId =
            parseMemberId(req.params.userId);

        await workspaceService.removeWorkspaceMember(
            workspaceId,
            actorId,
            targetUserId
        );

        res.status(200).json({
            success: true,
            message: 'Workspace member removed successfully'
        });
    };

export const updateMemberRoleController: RequestHandler =
    async (req, res) => {

        const actorId =
            getAuthenticatedUserId(req.userId);

        const workspaceId =
            parseWorkspaceId(req.params.id);

        const targetUserId =
            parseMemberId(req.params.userId);

        const input: UpdateMemberRoleInput = req.body;

        const member =
            await workspaceService.updateMemberRole(
                workspaceId,
                actorId,
                targetUserId,
                input
            );

        res.status(200).json({
            success: true,
            message: 'Member role updated successfully',
            data: {
                member
            }
        });
    };