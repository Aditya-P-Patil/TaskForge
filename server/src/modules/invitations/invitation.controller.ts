import type { RequestHandler } from 'express';

import * as invitationService
    from './invitation.service.js';

import type {
    CreateInvitationInput,
    AcceptInvitationInput
} from './invitation.types.js';

import {
    invitationIdSchema
} from './invitation.schema.js';

import {
    workspaceIdSchema
} from '../workspaces/workspace.schema.js';

import { AppError } from '../../utils/AppError.js';

const getUserId = (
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

const parseInvitationId = (
    value: unknown
): string => {

    const result = invitationIdSchema.safeParse(value);

    if (!result.success) {
        throw new AppError(
            'Invalid invitation ID',
            400,
            'INVALID_INVITATION_ID'
        );
    }

    return result.data;
};

export const createInvitationController: RequestHandler =
    async (req, res) => {

        const actorId = getUserId(req.userId);

        const workspaceId =
            parseWorkspaceId(req.params.id);

        const input: CreateInvitationInput = req.body;

        const result =
            await invitationService.createInvitation(
                workspaceId,
                actorId,
                input
            );

        res.set('Cache-Control', 'no-store');

        res.status(201).json({
            success: true,
            message: 'Invitation created successfully',
            data: result
        });
    };

export const getInvitationsController: RequestHandler =
    async (req, res) => {

        const actorId = getUserId(req.userId);

        const workspaceId =
            parseWorkspaceId(req.params.id);

        const invitations =
            await invitationService.getWorkspaceInvitations(
                workspaceId,
                actorId
            );

        res.status(200).json({
            success: true,
            data: {
                invitations
            }
        });
    };

export const acceptInvitationController: RequestHandler =
    async (req, res) => {

        const userId = getUserId(req.userId);

        const input: AcceptInvitationInput = req.body;

        const membership =
            await invitationService.acceptInvitation(
                userId,
                input.token
            );

        res.status(200).json({
            success: true,
            message: 'Invitation accepted successfully',
            data: {
                membership
            }
        });
    };

export const revokeInvitationController: RequestHandler =
    async (req, res) => {

        const actorId = getUserId(req.userId);

        const workspaceId =
            parseWorkspaceId(req.params.id);

        const invitationId =
            parseInvitationId(req.params.invitationId);

        const invitation =
            await invitationService.revokeInvitation(
                workspaceId,
                actorId,
                invitationId
            );

        res.status(200).json({
            success: true,
            message: 'Invitation revoked successfully',
            data: {
                invitation
            }
        });
    };