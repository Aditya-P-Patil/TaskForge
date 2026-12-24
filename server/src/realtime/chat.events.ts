import type { Server } from 'socket.io';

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


let socketServer: Server | null = null;


export const initializeChatEvents = (

    io: Server

): void => {

    socketServer = io;
};


export const publishChatMessage = async (

    workspaceId: string,

    message: ChatMessageRecord

): Promise<void> => {

    const io = socketServer;

    if (!io) return;


    const normalizedWorkspaceId =
        workspaceId.toLowerCase();


    const roomName = workspaceRoom(
        normalizedWorkspaceId
    );


    if (!io.sockets.adapter.rooms.has(roomName)) {

        return;
    }


    const event: ChatMessageEvent = {

        workspaceId: normalizedWorkspaceId,

        message: {

            ...message,

            createdAt: message.createdAt.toISOString(),

            updatedAt: message.updatedAt.toISOString()
        }
    };


    try {

        await workspaceRepository.withWorkspaceTransaction(

            normalizedWorkspaceId,

            async tx => {

                const channel =
                    await chatRepository.findGeneralChannel(

                        normalizedWorkspaceId,
                        tx
                    );


                if (
                    !channel ||
                    channel.id !== message.channelId
                ) {

                    return;
                }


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

                                normalizedWorkspaceId,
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

    } catch (error) {

        console.error(

            '[Chat Events] Publishing failed:',

            error instanceof Error
                ? error.message
                : 'Unknown error'
        );
    }
};