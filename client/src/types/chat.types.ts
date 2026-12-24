export interface ChatChannel {

    id: string;

    workspaceId: string;

    name: string;

    description: string | null;

    createdAt: string;

    updatedAt: string;
}


export interface ChatMessageSender {

    id: string;

    name: string;

    avatarUrl: string | null;
}


export interface ChatMessage {

    id: string;

    channelId: string;

    senderId: string;

    clientMessageId: string;

    content: string;

    createdAt: string;

    updatedAt: string;

    sender: ChatMessageSender;
}


export interface SendMessageInput {

    content: string;

    clientMessageId: string;
}


export interface SendMessageResult {

    message: ChatMessage;

    created: boolean;
}


export interface ChatPagination {

    limit: number;

    hasMore: boolean;

    nextCursor: string | null;
}


export interface MessageHistoryResult {

    messages: ChatMessage[];

    pagination: ChatPagination;
}


export interface MessageHistoryQuery {

    limit?: number;

    cursor?: string;
}