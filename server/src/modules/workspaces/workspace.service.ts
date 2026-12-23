import * as workspaceRepository
    from './workspace.repository.js';

import type {
    CreateWorkspaceInput,
    UpdateWorkspaceInput,
    UpdateMemberRoleInput
} from './workspace.types.js';

import { AppError } from '../../utils/AppError.js';

import {
    requireMembership,
    requirePermission,
    canRemoveMember,
    canChangeMemberRole
} from './workspace.authorization.js';

export const createWorkspace = async (
    userId: string,
    input: CreateWorkspaceInput
) => {

    const workspace =
        await workspaceRepository.createWorkspace(
            userId,
            input
        );

    return {
        ...workspace,
        role: 'OWNER' as const
    };
};

export const getUserWorkspaces = async (
    userId: string
) => {

    const memberships =
        await workspaceRepository.findUserWorkspaces(userId);

    return memberships.map(membership => ({

        ...membership.workspace,

        role: membership.role,
        joinedAt: membership.joinedAt
    }));
};

export const getWorkspaceById = async (
    workspaceId: string,
    userId: string
) => {

    return workspaceRepository.withWorkspaceTransaction(

        workspaceId,

        async tx => {

            const membership =
                await workspaceRepository.findWorkspaceForUser(
                    workspaceId,
                    userId,
                    tx
                );

            if (!membership) {

                throw new AppError(
                    'Workspace not found',
                    404,
                    'WORKSPACE_NOT_FOUND'
                );
            }

            const taskCount =
                await workspaceRepository.countWorkspaceTasks(
                    workspaceId,
                    tx
                );

            return {

                ...membership.workspace,

                role: membership.role,
                joinedAt: membership.joinedAt,

                taskCount

            };
        }
    );
};

export const updateWorkspace = async (
    workspaceId: string,
    userId: string,
    input: UpdateWorkspaceInput
) => {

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
                'WORKSPACE_UPDATE'
            );

            const workspace =
                await workspaceRepository.updateWorkspace(
                    workspaceId,
                    input,
                    tx
                );

            return {
                ...workspace,
                role: membership.role,
                joinedAt: membership.joinedAt
            };
        }
    );
};

export const deleteWorkspace = async (
    workspaceId: string,
    userId: string
) => {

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
                'WORKSPACE_DELETE'
            );

            return workspaceRepository.deleteWorkspace(
                workspaceId,
                tx
            );
        }
    );
};

export const getWorkspaceMembers = async (
    workspaceId: string,
    userId: string
) => {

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
                'MEMBER_VIEW'
            );

            return workspaceRepository.findWorkspaceMembers(
                workspaceId,
                tx
            );
        }
    );
};

export const removeWorkspaceMember = async (
    workspaceId: string,
    actorId: string,
    targetUserId: string
) => {

    return workspaceRepository.withWorkspaceTransaction(
        workspaceId,

        async tx => {

            const actor = requireMembership(
                await workspaceRepository.findMembership(
                    workspaceId,
                    actorId,
                    tx
                )
            );

            requirePermission(
                actor.role,
                'MEMBER_REMOVE'
            );

            if (actorId === targetUserId) {
                throw new AppError(
                    'You cannot remove yourself',
                    400,
                    'SELF_REMOVAL_NOT_ALLOWED'
                );
            }

            const target =
                await workspaceRepository.findMembership(
                    workspaceId,
                    targetUserId,
                    tx
                );

            if (!target) {
                throw new AppError(
                    'Workspace member not found',
                    404,
                    'MEMBER_NOT_FOUND'
                );
            }

            if (!canRemoveMember(actor.role, target.role)) {
                throw new AppError(
                    'You cannot remove this member',
                    403,
                    'MEMBER_REMOVAL_FORBIDDEN'
                );
            }

            return workspaceRepository.deleteWorkspaceMember(
                workspaceId,
                targetUserId,
                tx
            );
        }
    );
};

export const updateMemberRole = async (
    workspaceId: string,
    actorId: string,
    targetUserId: string,
    input: UpdateMemberRoleInput
) => {

    return workspaceRepository.withWorkspaceTransaction(
        workspaceId,

        async tx => {

            const actor = requireMembership(
                await workspaceRepository.findMembership(
                    workspaceId,
                    actorId,
                    tx
                )
            );

            requirePermission(
                actor.role,
                'MEMBER_ROLE_UPDATE'
            );

            if (actorId === targetUserId) {
                throw new AppError(
                    'You cannot modify your own role',
                    400,
                    'SELF_ROLE_UPDATE_NOT_ALLOWED'
                );
            }

            const target =
                await workspaceRepository.findMembership(
                    workspaceId,
                    targetUserId,
                    tx
                );

            if (!target) {
                throw new AppError(
                    'Workspace member not found',
                    404,
                    'MEMBER_NOT_FOUND'
                );
            }

            if (!canChangeMemberRole(
                actor.role,
                target.role,
                input.role
            )) {
                throw new AppError(
                    'You cannot perform this role change',
                    403,
                    'ROLE_UPDATE_FORBIDDEN'
                );
            }

            return workspaceRepository.updateWorkspaceMemberRole(
                workspaceId,
                targetUserId,
                input.role,
                tx
            );
        }
    );
};