import {
    publishWorkspaceAccessChange,
    publishWorkspaceContentChange
} from '../../realtime/workspace.events.js';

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

import { z } from 'zod';

import {
    cacheAside
} from '../../services/cache.service.js';

import {
    cacheKeys
} from '../../utils/cacheKeys.js';

const WORKSPACE_TASK_COUNT_TTL = 60;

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


            const {

                taskCountRevision,

                ...workspace

            } = membership.workspace;


            const taskCount = await cacheAside({

                key: cacheKeys.workspaceTaskCount(

                    workspaceId,

                    taskCountRevision
                ),

                ttlSeconds: WORKSPACE_TASK_COUNT_TTL,

                schema: z.number().int().nonnegative(),

                loader: () =>

                    workspaceRepository.countWorkspaceTasks(

                        workspaceId,

                        tx
                    )
            });


            return {

                ...workspace,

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

    const { result, affectedUserIds } =
        await workspaceRepository.withWorkspaceTransaction(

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


                // Capture members before the workspace
                // and its memberships are deleted.

                const members =
                    await workspaceRepository.findWorkspaceMembers(
                        workspaceId,
                        tx
                    );

                const affectedUserIds =
                    members.map(member => member.userId);


                const result =
                    await workspaceRepository.deleteWorkspace(
                        workspaceId,
                        tx
                    );


                return {
                    result,
                    affectedUserIds
                };
            }
        );


    // Notify former members only after the deletion commits.

    await Promise.all(

        affectedUserIds.map(memberId =>

            publishWorkspaceAccessChange(
                workspaceId,
                memberId
            )
        )
    );


    return result;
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

    const result =
        await workspaceRepository.withWorkspaceTransaction(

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


                if (
                    actorId.toLowerCase() ===
                    targetUserId.toLowerCase()
                ) {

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


                if (
                    !canRemoveMember(
                        actor.role,
                        target.role
                    )
                ) {

                    throw new AppError(
                        'You cannot remove this member',
                        403,
                        'MEMBER_REMOVAL_FORBIDDEN'
                    );
                }


                return workspaceRepository
                    .deleteWorkspaceMember(
                        workspaceId,
                        targetUserId,
                        tx
                    );
            }
        );


    await publishWorkspaceAccessChange(
        workspaceId,
        targetUserId
    );

    await publishWorkspaceContentChange(
        workspaceId,
        {
            kind: 'MEMBERS_CHANGED'
        },
        targetUserId
    );

    return result;
};

export const updateMemberRole = async (

    workspaceId: string,
    actorId: string,
    targetUserId: string,
    input: UpdateMemberRoleInput

) => {

    const result =
        await workspaceRepository.withWorkspaceTransaction(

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


                if (
                    actorId.toLowerCase() ===
                    targetUserId.toLowerCase()
                ) {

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


                if (
                    !canChangeMemberRole(
                        actor.role,
                        target.role,
                        input.role
                    )
                ) {

                    throw new AppError(
                        'You cannot perform this role change',
                        403,
                        'ROLE_UPDATE_FORBIDDEN'
                    );
                }


                return workspaceRepository
                    .updateWorkspaceMemberRole(
                        workspaceId,
                        targetUserId,
                        input.role,
                        tx
                    );
            }
        );


    await publishWorkspaceAccessChange(
        workspaceId,
        targetUserId
    );

    await publishWorkspaceContentChange(
        workspaceId,
        {
            kind: 'MEMBERS_CHANGED'
        },
        targetUserId
    );

    return result;
};