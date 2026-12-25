import type {
    Server,
    Socket
} from 'socket.io';

import { z } from 'zod';

import * as workspaceRepository
    from '../modules/workspaces/workspace.repository.js';

import * as chatRepository
    from '../modules/chat/chat.repository.js';

import {
    hasPermission
} from '../modules/workspaces/workspace.permissions.js';

import {
    workspaceRoom
} from './rooms.js';

import {
    registerClusterEvent
} from './clusterEvents.js';


const TYPING_INTERVAL_MS = 1000;

const TYPING_EVENT_TTL_MS = 2000;


const typingSchema = z.object({

    workspaceId: z.string().uuid(),

    channelId: z.string().uuid()

}).strict();


const clusterTypingSchema = z.object({

    workspaceId: z.string().uuid(),

    channelId: z.string().uuid(),

    userId: z.string().uuid(),

    expiresAt: z.number().int().positive()

}).strict();


type ClusterTypingPayload =
    z.infer<typeof clusterTypingSchema>;


type TypingPublisher = (
    payload: ClusterTypingPayload
) => Promise<void>;


export const initializeChatTypingEvents = (
    io: Server,
    distributed = false
): TypingPublisher => {

    return registerClusterEvent(

        io,

        'cluster:chat-typing',

        clusterTypingSchema,

        payload => deliverTypingLocally(
            io,
            payload
        ),

        distributed
    );
};


const deliverTypingLocally = async (
    io: Server,
    payload: ClusterTypingPayload
): Promise<void> => {

    if (Date.now() >= payload.expiresAt) {
        return;
    }


    const workspaceId =
        payload.workspaceId.toLowerCase();

    const channelId =
        payload.channelId.toLowerCase();

    const userId =
        payload.userId.toLowerCase();

    const roomName =
        workspaceRoom(workspaceId);


    if (!io.sockets.adapter.rooms.has(roomName)) {
        return;
    }


    await workspaceRepository.withWorkspaceTransaction(

        workspaceId,

        async tx => {

            if (Date.now() >= payload.expiresAt) {
                return;
            }


            const channel =
                await chatRepository.findGeneralChannel(
                    workspaceId,
                    tx
                );

            if (
                !channel ||
                channel.id !== channelId
            ) {
                return;
            }


            const members =
                await workspaceRepository.findWorkspaceMembers(
                    workspaceId,
                    tx
                );


            const sender = members.find(
                member =>
                    member.userId.toLowerCase() === userId
            );


            if (
                !sender ||
                !hasPermission(
                    sender.role,
                    'MESSAGE_SEND'
                )
            ) {
                return;
            }


            const authorizedUsers = new Set(

                members
                    .filter(member =>
                        hasPermission(
                            member.role,
                            'MESSAGE_VIEW'
                        )
                    )
                    .map(member =>
                        member.userId.toLowerCase()
                    )
            );


            const event = {
                workspaceId,
                channelId,
                userId,
                name: sender.user.name
            };


            const socketIds = [
                ...(io.sockets.adapter.rooms
                    .get(roomName) ?? [])
            ];


            for (const socketId of socketIds) {

                if (Date.now() >= payload.expiresAt) {
                    break;
                }


                const recipient =
                    io.sockets.sockets.get(socketId);


                if (
                    !recipient ||
                    !recipient.connected ||
                    !recipient.rooms.has(roomName) ||
                    typeof recipient.data.userId !== 'string' ||
                    !(Date.now() < recipient.data.expiresAt)
                ) {
                    continue;
                }


                const recipientUserId =
                    recipient.data.userId.toLowerCase();


                if (
                    recipientUserId === userId ||
                    !authorizedUsers.has(recipientUserId)
                ) {
                    continue;
                }


                recipient.volatile.emit(
                    'chat:user-typing',
                    event
                );
            }
        }
    );
};


export const registerChatTypingHandlers = (

    socket: Socket,

    publishTyping: TypingPublisher

): void => {

    let lastAttemptAt = 0;

    let processing = false;


    socket.on(

        'chat:typing',

        async (payload: unknown) => {

            const now = Date.now();


            if (
                processing ||
                now - lastAttemptAt < TYPING_INTERVAL_MS ||
                !socket.connected ||
                typeof socket.data.userId !== 'string' ||
                !(now < socket.data.expiresAt)
            ) {
                return;
            }

            lastAttemptAt = now;


            const parsed =
                typingSchema.safeParse(payload);

            if (!parsed.success) return;


            const workspaceId =
                parsed.data.workspaceId.toLowerCase();

            const channelId =
                parsed.data.channelId.toLowerCase();

            const userId =
                socket.data.userId.toLowerCase();

            const roomName =
                workspaceRoom(workspaceId);


            if (!socket.rooms.has(roomName)) {
                return;
            }


            processing = true;


            try {

                const authorized =
                    await workspaceRepository
                        .withWorkspaceTransaction(

                            workspaceId,

                            async tx => {

                                const channel =
                                    await chatRepository
                                        .findGeneralChannel(
                                            workspaceId,
                                            tx
                                        );

                                if (
                                    !channel ||
                                    channel.id !== channelId
                                ) {
                                    return false;
                                }


                                const membership =
                                    await workspaceRepository
                                        .findMembership(
                                            workspaceId,
                                            userId,
                                            tx
                                        );


                                return Boolean(
                                    membership &&
                                    hasPermission(
                                        membership.role,
                                        'MESSAGE_SEND'
                                    )
                                );
                            }
                        );


                if (
                    !authorized ||
                    !socket.connected ||
                    !socket.rooms.has(roomName) ||
                    !(Date.now() < socket.data.expiresAt)
                ) {
                    return;
                }


                const expiresAt = Math.min(
                    now + TYPING_EVENT_TTL_MS,
                    socket.data.expiresAt
                );


                if (Date.now() >= expiresAt) {
                    return;
                }


                await publishTyping({
                    workspaceId,
                    channelId,
                    userId,
                    expiresAt
                });

            } catch (error) {

                console.error(
                    '[Chat Typing] Failed:',
                    error instanceof Error
                        ? error.message
                        : 'Unknown error'
                );

            } finally {

                processing = false;
            }
        }
    );
};