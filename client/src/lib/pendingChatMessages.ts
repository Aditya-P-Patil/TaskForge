import { store } from '../store/store';

import type {
    SendMessageInput
} from '../types/chat.types';


export interface PendingChatScope {

    sessionGeneration: number;

    userId: string;

    workspaceId: string;

    channelId: string;
}


interface PendingChatEntry {

    scope: PendingChatScope;

    input: SendMessageInput;
}


const MAX_PENDING_ENTRIES = 50;


const pendingMessages =
    new Map<string, PendingChatEntry>();


const getScopeKey = (
    scope: PendingChatScope
) => JSON.stringify([

    scope.sessionGeneration,

    scope.userId,

    scope.workspaceId.toLowerCase(),

    scope.channelId.toLowerCase()
]);


export const isCurrentChatSession = (
    scope: PendingChatScope
) => {

    const auth = store.getState().auth;

    return (
        auth.user?.id === scope.userId &&

        auth.sessionGeneration ===
            scope.sessionGeneration
    );
};


export const getPendingChatMessage = (
    scope: PendingChatScope
): SendMessageInput | null => {

    if (!isCurrentChatSession(scope)) {
        return null;
    }

    return pendingMessages.get(
        getScopeKey(scope)
    )?.input ?? null;
};


export const rememberPendingChatMessage = (
    scope: PendingChatScope,

    input: SendMessageInput
): boolean => {

    if (!isCurrentChatSession(scope)) {
        return false;
    }

    const key = getScopeKey(scope);

    pendingMessages.delete(key);

    pendingMessages.set(key, {
        scope: { ...scope },
        input: { ...input }
    });

    if (pendingMessages.size > MAX_PENDING_ENTRIES) {

        const oldestKey =
            pendingMessages.keys().next().value;

        if (oldestKey !== undefined) {
            pendingMessages.delete(oldestKey);
        }
    }

    return true;
};


export const forgetPendingChatMessage = (
    scope: PendingChatScope,

    clientMessageId: string
) => {

    if (!isCurrentChatSession(scope)) {
        return;
    }

    const key = getScopeKey(scope);

    const entry = pendingMessages.get(key);

    if (
        entry?.input.clientMessageId ===
        clientMessageId
    ) {
        pendingMessages.delete(key);
    }
};


export const clearWorkspacePendingMessages = (
    workspaceId: string
) => {

    for (const [key, entry] of pendingMessages) {

        if (
            entry.scope.workspaceId.toLowerCase() ===
            workspaceId.toLowerCase()
        ) {
            pendingMessages.delete(key);
        }
    }
};


let previousGeneration =
    store.getState().auth.sessionGeneration;


store.subscribe(() => {

    const currentGeneration =
        store.getState().auth.sessionGeneration;

    if (currentGeneration !== previousGeneration) {

        pendingMessages.clear();

        previousGeneration = currentGeneration;
    }
});