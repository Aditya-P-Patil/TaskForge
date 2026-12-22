import * as invitationRepository
    from './invitation.repository.js';

import * as workspaceRepository
    from '../workspaces/workspace.repository.js';

import {
    requireMembership,
    requirePermission,
    canInviteRole
} from '../workspaces/workspace.authorization.js';

import {
    generateInvitationToken,
    hashInvitationToken,
    getInvitationExpiry
} from '../../utils/token.js';

import type {
    CreateInvitationInput
} from './invitation.types.js';

import { AppError } from '../../utils/AppError.js';
import { env } from '../../config/env.js';

export const createInvitation = async (
    workspaceId: string,
    actorId: string,
    input: CreateInvitationInput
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
                'INVITATION_CREATE'
            );

            if (!canInviteRole(actor.role, input.role)) {
                throw new AppError(
                    'You cannot invite a user with this role',
                    403,
                    'INVITATION_ROLE_FORBIDDEN'
                );
            }

            const existingUser =
                await invitationRepository.findUserByEmail(
                    input.email,
                    tx
                );

            if (existingUser) {

                const membership =
                    await workspaceRepository.findMembership(
                        workspaceId,
                        existingUser.id,
                        tx
                    );

                if (membership) {
                    throw new AppError(
                        'User is already a workspace member',
                        409,
                        'ALREADY_A_MEMBER'
                    );
                }
            }

            await invitationRepository.expirePendingInvitations(
                workspaceId,
                tx
            );

            const existingInvitation =
                await invitationRepository.findActiveInvitation(
                    workspaceId,
                    input.email,
                    tx
                );

            if (existingInvitation) {
                throw new AppError(
                    'An active invitation already exists',
                    409,
                    'INVITATION_ALREADY_EXISTS'
                );
            }

            const token = generateInvitationToken();

            const invitation =
                await invitationRepository.createInvitation(
                    {
                        workspaceId,
                        invitedById: actorId,
                        email: input.email,
                        role: input.role,
                        tokenHash: hashInvitationToken(token),
                        expiresAt: getInvitationExpiry()
                    },
                    tx
                );

            const invitationLink = new URL(
                '/invite',
                env.CLIENT_URL
            );

            invitationLink.hash = `token=${token}`;

            return {
                invitation,
                invitationLink: invitationLink.toString()
            };
        }
    );
};

export const getWorkspaceInvitations = async (
    workspaceId: string,
    actorId: string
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
                'INVITATION_VIEW'
            );

            await invitationRepository.expirePendingInvitations(
                workspaceId,
                tx
            );

            return invitationRepository.findWorkspaceInvitations(
                workspaceId,
                tx
            );
        }
    );
};

export const acceptInvitation = async (
    userId: string,
    token: string
) => {

    const tokenHash = hashInvitationToken(token);

    const initialInvitation =
        await invitationRepository.findInvitationByToken(
            tokenHash
        );

    if (!initialInvitation) {
        throw new AppError(
            'Invalid invitation',
            404,
            'INVITATION_NOT_FOUND'
        );
    }

    const workspaceId = initialInvitation.workspaceId;

    return workspaceRepository.withWorkspaceTransaction(
        workspaceId,

        async tx => {

            const invitation =
                await invitationRepository.findInvitationByToken(
                    tokenHash,
                    tx
                );

            if (!invitation) {
                throw new AppError(
                    'Invalid invitation',
                    404,
                    'INVITATION_NOT_FOUND'
                );
            }

            if (invitation.status === 'EXPIRED') {
                throw new AppError(
                    'Invitation has expired',
                    410,
                    'INVITATION_EXPIRED'
                );
            }

            if (invitation.status !== 'PENDING') {
                throw new AppError(
                    'Invitation is no longer active',
                    409,
                    'INVITATION_NOT_ACTIVE'
                );
            }

            if (invitation.expiresAt <= new Date()) {
                throw new AppError(
                    'Invitation has expired',
                    410,
                    'INVITATION_EXPIRED'
                );
            }

            const user =
                await invitationRepository.findUserById(
                    userId,
                    tx
                );

            if (!user) {
                throw new AppError(
                    'User not found',
                    401,
                    'UNAUTHORIZED'
                );
            }

            if (
                user.email.toLowerCase() !==
                invitation.email
            ) {
                throw new AppError(
                    'Invitation belongs to another email address',
                    403,
                    'INVITATION_EMAIL_MISMATCH'
                );
            }

            const sender =
                await workspaceRepository.findMembership(
                    workspaceId,
                    invitation.invitedById,
                    tx
                );

            if (
                !sender ||
                !canInviteRole(sender.role, invitation.role)
            ) {
                throw new AppError(
                    'Invitation is no longer authorized',
                    403,
                    'INVITATION_NOT_AUTHORIZED'
                );
            }

            const existingMembership =
                await workspaceRepository.findMembership(
                    workspaceId,
                    userId,
                    tx
                );

            if (existingMembership) {
                throw new AppError(
                    'You are already a workspace member',
                    409,
                    'ALREADY_A_MEMBER'
                );
            }

            const membership =
                await invitationRepository.createMembership(
                    workspaceId,
                    userId,
                    invitation.role,
                    tx
                );

            const result =
                await invitationRepository.markInvitationAccepted(
                    invitation.id,
                    tx
                );

            if (result.count !== 1) {
                throw new AppError(
                    'Invitation is no longer valid',
                    409,
                    'INVITATION_NOT_ACTIVE'
                );
            }

            return membership;
        }
    );
};

export const revokeInvitation = async (
    workspaceId: string,
    actorId: string,
    invitationId: string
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
                'INVITATION_REVOKE'
            );

            const invitation =
                await invitationRepository.findInvitationById(
                    workspaceId,
                    invitationId,
                    tx
                );

            if (!invitation) {
                throw new AppError(
                    'Invitation not found',
                    404,
                    'INVITATION_NOT_FOUND'
                );
            }

            if (!canInviteRole(actor.role, invitation.role)) {
                throw new AppError(
                    'You cannot revoke this invitation',
                    403,
                    'INVITATION_REVOCATION_FORBIDDEN'
                );
            }

            if (invitation.status !== 'PENDING') {
                throw new AppError(
                    'Invitation is no longer active',
                    409,
                    'INVITATION_NOT_ACTIVE'
                );
            }

            if (invitation.expiresAt <= new Date()) {
                throw new AppError(
                    'Invitation has expired',
                    410,
                    'INVITATION_EXPIRED'
                );
            }

            return invitationRepository.revokeInvitation(
                invitationId,
                tx
            );
        }
    );
};