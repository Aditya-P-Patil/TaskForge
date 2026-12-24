import type {
    ChatMessage
} from './chat.types';

export type TaskChangeKind =
    | 'CREATED'
    | 'UPDATED'
    | 'DELETED'
    | 'ASSIGNMENT_CHANGED'
    | 'STATUS_CHANGED';


export interface TaskChangeEvent {
    workspaceId: string;
    projectId: string;
    taskId: string;
    kind: TaskChangeKind;
    occurredAt: string;
}

export interface WorkspaceAccessChangeEvent {

    workspaceId: string;
}

export type WorkspaceContentChangeEvent =
    | {
        kind: 'MEMBERS_CHANGED';
        workspaceId: string;
    }
    | {
        kind: 'PROJECT_DELETED';
        workspaceId: string;
        projectId: string;
    };

export interface ChatMessageEvent {

    workspaceId: string;

    message: ChatMessage;
}

export interface ChatTypingEvent {

    workspaceId: string;

    channelId: string;

    userId: string;

    name: string;
}