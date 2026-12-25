import type {
    Prisma
} from '../../generated/prisma/client.js';

import type {
    SendMessageInput,
    MessageCursor
} from './chat.types.js';

const channelSelect = {

    id: true,
    workspaceId: true,
    name: true,
    description: true,
    createdAt: true,
    updatedAt: true

} as const;


export const GENERAL_CHANNEL_NAME = 'general';


export const findGeneralChannel = async (

    workspaceId: string,
    db: Prisma.TransactionClient

) => {

    return db.channel.findUnique({

        where: {
            workspaceId_name: {
                workspaceId,
                name: GENERAL_CHANNEL_NAME
            }
        },

        select: channelSelect
    });
};


export const createGeneralChannel = async (

    workspaceId: string,
    db: Prisma.TransactionClient

) => {

    return db.channel.create({

        data: {
            workspaceId,
            name: GENERAL_CHANNEL_NAME,
            description: 'General workspace discussion'
        },

        select: channelSelect
    });
};

const messageSelect = {

    id: true,
    channelId: true,
    senderId: true,
    clientMessageId: true,

    content: true,

    createdAt: true,
    updatedAt: true,

    sender: {
        select: {
            id: true,
            name: true,
            avatarUrl: true
        }
    }

} as const;

export const findMessageById = async (
    channelId: string,
    messageId: string,
    db: Prisma.TransactionClient
) => {

    return db.message.findFirst({
        where: {
            id: messageId,
            channelId
        },

        select: messageSelect
    });
};

export const findMessageByClientId = async (

    channelId: string,
    senderId: string,
    clientMessageId: string,
    db: Prisma.TransactionClient

) => {

    return db.message.findUnique({

        where: {

            channelId_senderId_clientMessageId: {
                channelId,
                senderId,
                clientMessageId
            }
        },

        select: messageSelect
    });
};


export const createMessage = async (

    channelId: string,
    senderId: string,
    input: SendMessageInput,
    db: Prisma.TransactionClient

) => {

    return db.message.create({

        data: {

            channelId,
            senderId,

            clientMessageId: input.clientMessageId,

            content: input.content
        },

        select: messageSelect
    });
};


export const findMessageCursor = async (

    channelId: string,
    messageId: string,
    db: Prisma.TransactionClient

) => {

    return db.message.findFirst({

        where: {
            id: messageId,
            channelId
        },

        select: {
            id: true,
            createdAt: true
        }
    });
};


export const findChannelMessages = async (

    channelId: string,
    limit: number,
    cursor: MessageCursor | null,
    db: Prisma.TransactionClient

) => {

    return db.message.findMany({

        where: {

            channelId,

            ...(cursor
                ? {
                    OR: [
                        {
                            createdAt: {
                                lt: cursor.createdAt
                            }
                        },
                        {
                            createdAt: cursor.createdAt,

                            id: {
                                lt: cursor.id
                            }
                        }
                    ]
                }
                : {})
        },

        orderBy: [
            { createdAt: 'desc' },
            { id: 'desc' }
        ],

        take: limit + 1,

        select: messageSelect
    });
};