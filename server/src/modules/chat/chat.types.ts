import type { z } from 'zod';

import type {
    sendMessageSchema,
    messageHistoryQuerySchema
} from './chat.schema.js';


export type SendMessageInput = z.infer<
    typeof sendMessageSchema
>;


export type MessageHistoryQuery = z.infer<
    typeof messageHistoryQuerySchema
>;


export interface MessageCursor {

    id: string;
    createdAt: Date;
}