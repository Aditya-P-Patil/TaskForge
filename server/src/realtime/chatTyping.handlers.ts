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


const TYPING_INTERVAL_MS = 1000;


const typingSchema = z.object({

    workspaceId: z.string().uuid(),

    channelId: z.string().uuid()

}).strict();


export const registerChatTypingHandlers = (

    io: Server,

    socket: Socket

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

                                return;
                            }


                            const members =
                                await workspaceRepository
                                    .findWorkspaceMembers(

                                        workspaceId,

                                        tx
                                    );


                            const sender = members.find(

                                member =>

                                    member.userId.toLowerCase() ===
                                    userId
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


                                if (

                                    !socket.connected ||

                                    !socket.rooms.has(roomName) ||

                                    !(Date.now() < socket.data.expiresAt)

                                ) {

                                    break;
                                }


                                const recipient =
                                    io.sockets.sockets.get(
                                        socketId
                                    );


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

                                    !authorizedUsers.has(
                                        recipientUserId
                                    )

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