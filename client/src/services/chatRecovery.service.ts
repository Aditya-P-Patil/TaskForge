import {
    getMessageHistory
} from './chat.service';

import {
    mergeChatMessages
} from '../utils/chatUtils';

import type {
    ChatMessage
} from '../types/chat.types';


const RECOVERY_PAGE_SIZE = 100;

const MAX_RECOVERY_PAGES = 20;


export interface ChatRecoveryResult {

    messages: ChatMessage[];

    nextAnchorId: string | null;
}


export const recoverChatHistory = async (

    workspaceId: string,

    channelId: string,

    anchorId: string | null,

    signal?: AbortSignal

): Promise<ChatRecoveryResult> => {

    const recoveredMessages: ChatMessage[] = [];


    const visitedCursors = new Set<string>();


    let cursor: string | undefined;


    let nextAnchorId: string | null = null;


    for (

        let page = 0;

        page < MAX_RECOVERY_PAGES;

        page++

    ) {

        signal?.throwIfAborted();


        const result =
            await getMessageHistory(

                workspaceId,

                {

                    limit: RECOVERY_PAGE_SIZE,

                    ...(cursor ? {
                        cursor
                    } : {})
                },

                signal
            );


        signal?.throwIfAborted();


        if (

            result.messages.some(

                message => message.channelId !== channelId
            )

        ) {

            throw new Error(

                'Chat channel changed during recovery'
            );
        }


        if (page === 0) {

            nextAnchorId =
                result.messages[0]?.id ?? null;
        }


        const anchorIndex = anchorId

            ? result.messages.findIndex(

                message => message.id === anchorId
            )

            : -1;


        if (anchorIndex !== -1) {

            const matchingMessages =
                result.messages.slice(anchorIndex);


            recoveredMessages.push(
                ...matchingMessages
            );


            if (page === 0) {

                nextAnchorId = anchorId;
            }


            return {

                messages: mergeChatMessages(
                    [],
                    recoveredMessages
                ),

                nextAnchorId
            };
        }


        recoveredMessages.push(
            ...result.messages
        );


        if (!result.pagination.hasMore) {

            if (anchorId !== null) {

                throw new Error(

                    'Previous chat history could not be found. Refresh chat to continue.'
                );
            }


            return {

                messages: mergeChatMessages(
                    [],
                    recoveredMessages
                ),

                nextAnchorId
            };
        }


        const nextCursor =
            result.pagination.nextCursor;


        if (

            !nextCursor ||

            visitedCursors.has(nextCursor)

        ) {

            throw new Error(

                'Invalid pagination cursor during chat recovery'
            );
        }


        visitedCursors.add(nextCursor);

        cursor = nextCursor;
    }


    throw new Error(

        'Chat recovery limit reached. Refresh chat to load the latest messages and browse older history.'
    );
};