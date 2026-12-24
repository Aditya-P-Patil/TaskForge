import { AppError }
    from '../../utils/AppError.js';

import * as chatRepository
    from './chat.repository.js';

import * as workspaceRepository
    from '../workspaces/workspace.repository.js';

import {
    requireMembership,
    requirePermission
} from '../workspaces/workspace.authorization.js';

import type {
    Prisma
} from '../../generated/prisma/client.js';

import type {
    SendMessageInput,
    MessageHistoryQuery,
    MessageCursor
} from './chat.types.js';

import {
    publishChatMessage
} from '../../realtime/chat.events.js';

type ChatPermission =
    | 'MESSAGE_VIEW'
    | 'MESSAGE_SEND';


const withChatPermission = async <T>(

    workspaceId: string,
    userId: string,
    permission: ChatPermission,

    operation: (
        tx: Prisma.TransactionClient
    ) => Promise<T>

): Promise<T> => {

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
                permission
            );

            return operation(tx);
        }
    );
};


const getOrCreateGeneralChannel = async (

    workspaceId: string,
    tx: Prisma.TransactionClient

) => {

    const existingChannel =
        await chatRepository.findGeneralChannel(
            workspaceId,
            tx
        );

    if (existingChannel) {

        return existingChannel;
    }

    return chatRepository.createGeneralChannel(
        workspaceId,
        tx
    );
};


export const getGeneralChannel = async (

    workspaceId: string,
    userId: string

) => {

    return withChatPermission(

        workspaceId,
        userId,
        'MESSAGE_VIEW',

        tx => getOrCreateGeneralChannel(
            workspaceId,
            tx
        )
    );
};


export const sendMessage = async (

    workspaceId: string,
    userId: string,
    input: SendMessageInput

) => {

    const result = await withChatPermission(

        workspaceId,
        userId,
        'MESSAGE_SEND',

        async tx => {

            const channel =
                await getOrCreateGeneralChannel(
                    workspaceId,
                    tx
                );


            const existingMessage =
                await chatRepository.findMessageByClientId(

                    channel.id,
                    userId,
                    input.clientMessageId,
                    tx
                );


            if (existingMessage) {

                if (
                    existingMessage.content !==
                    input.content
                ) {

                    throw new AppError(

                        'Message ID already used for different content',

                        409,

                        'MESSAGE_ID_CONFLICT'
                    );
                }


                return {

                    message: existingMessage,

                    created: false
                };
            }


            const message =
                await chatRepository.createMessage(

                    channel.id,
                    userId,
                    input,
                    tx
                );


            return {

                message,

                created: true
            };
        }
    );


    // Publish only after the database transaction commits.

    if (result.created) {

        await publishChatMessage(

            workspaceId,

            result.message
        );
    }


    return result;
};


export const getMessageHistory = async (

    workspaceId: string,
    userId: string,
    query: MessageHistoryQuery

) => {

    return withChatPermission(

        workspaceId,
        userId,
        'MESSAGE_VIEW',

        async tx => {

            const channel =
                await getOrCreateGeneralChannel(
                    workspaceId,
                    tx
                );


            const limit = query.limit ?? 30;

            let cursor: MessageCursor | null = null;


            if (query.cursor) {

                cursor =
                    await chatRepository.findMessageCursor(

                        channel.id,
                        query.cursor,
                        tx
                    );


                if (!cursor) {

                    throw new AppError(

                        'Invalid message cursor',

                        400,

                        'INVALID_MESSAGE_CURSOR'
                    );
                }
            }


            const results =
                await chatRepository.findChannelMessages(

                    channel.id,
                    limit,
                    cursor,
                    tx
                );


            const hasMore = results.length > limit;


            const page = results.slice(0, limit);


            const nextCursor = hasMore

                ? page[page.length - 1]!.id

                : null;


            return {

                messages: page.reverse(),

                pagination: {

                    limit,
                    hasMore,
                    nextCursor
                }
            };
        }
    );
};