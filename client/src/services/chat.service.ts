import api from '../lib/api';

import type {
    ChatChannel,
    SendMessageInput,
    SendMessageResult,
    MessageHistoryQuery,
    MessageHistoryResult
} from '../types/chat.types';


interface ApiResponse<T> {

    success: boolean;

    data: T;
}


export const getGeneralChannel = async (

    workspaceId: string

) => {

    const response = await api.get<
        ApiResponse<{
            channel: ChatChannel;
        }>
    >(
        `/workspaces/${workspaceId}/chat/general`
    );

    return response.data.data.channel;
};


export const getMessageHistory = async (

    workspaceId: string,

    query: MessageHistoryQuery = {},

    signal?: AbortSignal

) => {

    const response = await api.get<
        ApiResponse<MessageHistoryResult>
    >(

        `/workspaces/${workspaceId}/chat/general/messages`,

        {
            params: query,

            signal
        }
    );

    return response.data.data;
};


export const sendMessage = async (

    workspaceId: string,

    input: SendMessageInput,

    signal?: AbortSignal

) => {

    const response = await api.post<
        ApiResponse<SendMessageResult>
    >(

        `/workspaces/${workspaceId}/chat/general/messages`,

        input,

        {
            signal
        }
    );

    return response.data.data;
};