import type { Server } from 'socket.io';

import { z } from 'zod';

import type {
    createMessage
} from '../modules/chat/chat.repository.js';

import * as chatRepository
    from '../modules/chat/chat.repository.js';

import * as workspaceRepository
    from '../modules/workspaces/workspace.repository.js';

import {
    hasPermission
} from '../modules/workspaces/workspace.permissions.js';

import {
    workspaceRoom
} from './rooms.js';

import {
    registerClusterEvent
} from './clusterEvents.js';


type ChatMessageRecord = Awaited<
    ReturnType<typeof createMessage>
>;


export type ChatMessageEvent = {

    workspaceId: string;

    message: Omit<
        ChatMessageRecord,
        'createdAt' | 'updatedAt'
    > & {
        createdAt: string;
        updatedAt: string;
    };
};


const chatMessageSchema = z.object({

    workspaceId: z.string().uuid(),

    channelId: z.string().uuid(),

    messageId: z.string().uuid()

}).strict();


type ChatMessagePayload =
    z.infer<typeof chatMessageSchema>;


let chatRelay:
    ((payload: ChatMessagePayload) => Promise<void>)
    | undefined;


export const initializeChatEvents = (
    io: Server,
    distributed = false
): void => {

    chatRelay = registerClusterEvent(
        io,
        'cluster:chat-message-created',
        chatMessageSchema,

        payload => deliverChatMessageLocally(
            io,
            payload
        ),

        distributed
    );
};


export const publishChatMessage = async (
    workspaceId: string,
    message: ChatMessageRecord
): Promise<void> => {

    await chatRelay?.({
        workspaceId,
        channelId: message.channelId,
        messageId: message.id
    });
};


const deliverChatMessageLocally = async (
    io: Server,
    payload: ChatMessagePayload
): Promise<void> => {

    const workspaceId =
        payload.workspaceId.toLowerCase();

    const channelId =
        payload.channelId.toLowerCase();

    const messageId =
        payload.messageId.toLowerCase();

    const roomName =
        workspaceRoom(workspaceId);


    if (!io.sockets.adapter.rooms.has(roomName)) {
        return;
    }


    await workspaceRepository.withWorkspaceTransaction(

        workspaceId,

        async tx => {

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


            const message =
                await chatRepository.findMessageById(
                    channelId,
                    messageId,
                    tx
                );

            if (!message) return;


            const event: ChatMessageEvent = {

                workspaceId,

                message: {
                    ...message,

                    createdAt:
                        message.createdAt.toISOString(),

                    updatedAt:
                        message.updatedAt.toISOString()
                }
            };


            const socketIds = [
                ...(io.sockets.adapter.rooms
                    .get(roomName) ?? [])
            ];


            const authorizationCache =
                new Map<string, boolean>();

            let notifiedSockets = 0;


            for (const socketId of socketIds) {

                const socket =
                    io.sockets.sockets.get(socketId);

                if (
                    !socket ||
                    !socket.connected ||
                    !socket.rooms.has(roomName) ||
                    typeof socket.data.userId !== 'string'
                ) {
                    continue;
                }


                const userId =
                    socket.data.userId.toLowerCase();

                let authorized =
                    authorizationCache.get(userId);


                if (authorized === undefined) {

                    const membership =
                        await workspaceRepository.findMembership(
                            workspaceId,
                            userId,
                            tx
                        );

                    authorized = Boolean(
                        membership &&
                        hasPermission(
                            membership.role,
                            'MESSAGE_VIEW'
                        )
                    );

                    authorizationCache.set(
                        userId,
                        authorized
                    );
                }


                if (
                    !authorized ||
                    !socket.connected ||
                    !socket.rooms.has(roomName) ||
                    !(Date.now() < socket.data.expiresAt)
                ) {
                    continue;
                }


                socket.emit(
                    'chat:message-created',
                    event
                );

                notifiedSockets++;
            }


            console.log(
                `[Chat Events] Message created | ` +
                `Sockets notified: ${notifiedSockets}`
            );
        }
    );
};