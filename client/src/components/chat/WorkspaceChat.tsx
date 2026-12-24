import {
    useEffect,
    useLayoutEffect,
    useRef,
    useState
} from 'react';

import {
    Hash,
    MessageSquare,
    RefreshCw,
    LoaderCircle,
    ChevronUp
} from 'lucide-react';

import Button from '../ui/Button';

import ChatMessageItem from './ChatMessageItem';

import {
    getGeneralChannel,
    getMessageHistory,
    sendMessage
} from '../../services/chat.service';

import {
    getApiErrorMessage
} from '../../utils/apiError';

import type {
    ChatChannel,
    ChatMessage,
    ChatPagination,
    SendMessageInput
} from '../../types/chat.types';

import ChatComposer from './ChatComposer';

import ChatTypingIndicator
    from './ChatTypingIndicator';

import { store } from '../../store/store';

import { socket } from '../../lib/socket';

import {
    subscribeRealtimeSync
} from '../../lib/realtimeSync';

import type {
    ChatMessageEvent
} from '../../types/realtime.types';

import {
    mergeChatMessages,
    isNearChatBottom
} from '../../utils/chatUtils';

import { isAxiosError } from 'axios';

import {
    recoverChatHistory
} from '../../services/chatRecovery.service';

import { useAppSelector } from '../../hooks/useRedux';

import {
    clearWorkspacePendingMessages
} from '../../lib/pendingChatMessages';

interface Props {

    workspaceId: string;

    userId: string;

    canSend: boolean;
}

interface ChatHistoryProps extends Props {

    sessionGeneration: number;
}


const PAGE_SIZE = 30;


function ChatHistory({

    workspaceId,

    userId,

    canSend,

    sessionGeneration

}: ChatHistoryProps) {

    const [channel, setChannel] =
        useState<ChatChannel | null>(null);

    const [messages, setMessages] =
        useState<ChatMessage[]>([]);

    const [pagination, setPagination] =
        useState<ChatPagination | null>(null);

    const [isLoading, setIsLoading] =
        useState(true);

    const [isLoadingOlder, setIsLoadingOlder] =
        useState(false);

    const [isSending, setIsSending] =
        useState(false);


    const messageListRef =
        useRef<HTMLDivElement>(null);


    const scrollPlanRef = useRef<

        | {
            kind: 'bottom';
        }

        | {
            kind: 'preserve';

            scrollTop: number;

            scrollHeight: number;
        }

        | null

    >({
        kind: 'bottom'
    });

    const [error, setError] =
        useState('');

    const [olderError, setOlderError] =
        useState('');

    const [syncError, setSyncError] =
        useState('');

    const [reload, setReload] =
        useState(0);


    useEffect(() => {

        let cancelled = false;

        let historyReady = false;

        let activeChannelId: string | null = null;

        let syncRequested = false;

        let syncInProgress = false;

        let historyAnchorId: string | null = null;


        const historyController =
            new AbortController();


        const bufferedMessages =
            new Map<string, ChatMessage>();


        const isCurrentUser = () => (

            !cancelled &&

            store.getState().auth.user?.id === userId &&

            store.getState().auth.sessionGeneration ===
            sessionGeneration
        );


        const prepareScroll = () => {

            const container = messageListRef.current;


            if (

                container &&

                scrollPlanRef.current?.kind !== 'preserve' &&

                isNearChatBottom(container)

            ) {

                scrollPlanRef.current = {

                    kind: 'bottom'
                };
            }
        };


        const handleMessageCreated = (

            event: ChatMessageEvent

        ) => {

            if (

                !isCurrentUser() ||

                typeof event?.workspaceId !== 'string' ||

                event.workspaceId.toLowerCase() !==
                workspaceId.toLowerCase() ||

                !event.message

            ) {

                return;
            }


            const message = event.message;


            if (

                typeof message.id !== 'string' ||

                typeof message.channelId !== 'string' ||

                typeof message.content !== 'string' ||

                typeof message.createdAt !== 'string' ||

                !Number.isFinite(
                    Date.parse(message.createdAt)
                ) ||

                typeof message.senderId !== 'string' ||

                typeof message.sender?.name !== 'string'

            ) {

                return;
            }


            if (

                activeChannelId &&

                message.channelId !== activeChannelId

            ) {

                return;
            }


            if (!historyReady) {

                bufferedMessages.set(

                    message.id,

                    message
                );

                return;
            }


            prepareScroll();


            setMessages(previous =>

                mergeChatMessages(

                    previous,

                    [message]
                )
            );
        };


        const synchronizeLatestMessages = async () => {

            if (!isCurrentUser()) return;


            if (

                !historyReady ||

                !activeChannelId ||

                syncInProgress

            ) {

                syncRequested = true;

                return;
            }


            syncInProgress = true;

            syncRequested = false;


            try {

                const result =
                    await recoverChatHistory(

                        workspaceId,

                        activeChannelId,

                        historyAnchorId,

                        historyController.signal
                    );


                if (!isCurrentUser()) return;


                prepareScroll();


                setMessages(previous =>

                    mergeChatMessages(

                        previous,

                        result.messages
                    )
                );


                historyAnchorId =
                    result.nextAnchorId;


                setSyncError('');


            } catch (error) {

                if (

                    !isCurrentUser() ||

                    historyController.signal.aborted

                ) {

                    return;
                }


                const status = isAxiosError(error)

                    ? error.response?.status

                    : undefined;


                if (

                    status === 401 ||

                    status === 403 ||

                    status === 404

                ) {
                    clearWorkspacePendingMessages(workspaceId);

                    historyReady = false;

                    bufferedMessages.clear();


                    setMessages([]);

                    setChannel(null);

                    setPagination(null);

                    setIsSending(false);


                    setError(

                        'Your chat session or access has changed.'

                    );

                    syncRequested = false;

                    return;
                }


                setSyncError(

                    !isAxiosError(error) && error instanceof Error

                        ? error.message

                        : getApiErrorMessage(error)
                );


            } finally {

                syncInProgress = false;


                if (

                    isCurrentUser() &&

                    historyReady &&

                    syncRequested

                ) {

                    syncRequested = false;

                    void synchronizeLatestMessages();
                }
            }
        };


        // Register the listener before loading history.

        socket.on(

            'chat:message-created',

            handleMessageCreated
        );


        const unsubscribeSync = subscribeRealtimeSync(

            context => {

                if (

                    context.workspaceId?.toLowerCase() ===
                    workspaceId.toLowerCase()

                ) {

                    void synchronizeLatestMessages();
                }
            }
        );


        const loadChat = async () => {

            try {

                const channelResult =
                    await getGeneralChannel(workspaceId);


                if (!isCurrentUser()) return;


                activeChannelId = channelResult.id;


                const historyResult =
                    await getMessageHistory(

                        workspaceId,

                        {
                            limit: PAGE_SIZE
                        },

                        historyController.signal
                    );


                if (!isCurrentUser()) return;

                historyAnchorId =

                    historyResult.messages[0]?.id ?? null;


                const receivedWhileLoading =

                    [...bufferedMessages.values()].filter(

                        message =>

                            message.channelId ===
                            channelResult.id
                    );


                const initialMessages =

                    mergeChatMessages(

                        historyResult.messages,

                        receivedWhileLoading
                    );


                bufferedMessages.clear();


                historyReady = true;


                scrollPlanRef.current = {

                    kind: 'bottom'
                };


                setChannel(channelResult);

                setMessages(initialMessages);

                setPagination(historyResult.pagination);

                setError('');

                setSyncError('');


                if (syncRequested) {

                    void synchronizeLatestMessages();
                }

            } catch (error) {

                if (!isCurrentUser()) return;

                const status = isAxiosError(error)

                    ? error.response?.status

                    : undefined;


                if (
                    status === 401 ||

                    status === 403 ||

                    status === 404
                ) {

                    clearWorkspacePendingMessages(workspaceId);
                }


                historyReady = false;

                bufferedMessages.clear();


                setChannel(null);

                setMessages([]);

                setPagination(null);

                setError(

                    getApiErrorMessage(error)
                );

            } finally {

                if (isCurrentUser()) {

                    setIsLoading(false);
                }
            }
        };


        void loadChat();


        return () => {

            cancelled = true;

            historyController.abort();

            bufferedMessages.clear();


            socket.off(

                'chat:message-created',

                handleMessageCreated
            );


            unsubscribeSync();
        };

    }, [
        workspaceId,
        userId,
        reload,
        sessionGeneration
    ]);

    useLayoutEffect(() => {

        const container = messageListRef.current;

        const plan = scrollPlanRef.current;


        if (
            isLoading ||
            !container ||
            !plan
        ) {

            return;
        }


        if (plan.kind === 'bottom') {

            container.scrollTop =
                container.scrollHeight;

        } else {

            const heightDifference =

                container.scrollHeight -

                plan.scrollHeight;


            container.scrollTop =

                plan.scrollTop +

                heightDifference;
        }


        scrollPlanRef.current = null;

    }, [
        messages,
        isLoading
    ]);


    const refreshChat = () => {

        setError('');

        setOlderError('');

        setSyncError('');

        setIsLoading(true);

        setReload(previous => previous + 1);
    };


    const loadOlderMessages = async () => {

        if (

            isLoading ||

            isLoadingOlder ||

            isSending ||

            !pagination?.hasMore ||

            !pagination.nextCursor

        ) {

            return;
        }


        try {

            setIsLoadingOlder(true);

            setOlderError('');


            const result =
                await getMessageHistory(

                    workspaceId,

                    {
                        limit: PAGE_SIZE,

                        cursor: pagination.nextCursor
                    }
                );

            if (
                store.getState().auth.user?.id !== userId ||

                store.getState().auth.sessionGeneration !==
                sessionGeneration
            ) {
                return;
            }

            const container = messageListRef.current;


            if (container) {

                scrollPlanRef.current = {

                    kind: 'preserve',

                    scrollTop: container.scrollTop,

                    scrollHeight: container.scrollHeight
                };
            }

            setMessages(previous =>

                mergeChatMessages(

                    previous,

                    result.messages
                )
            );


            setPagination(result.pagination);

        } catch (error) {

            if (
                store.getState().auth.user?.id !== userId ||

                store.getState().auth.sessionGeneration !==
                sessionGeneration
            ) {
                return;
            }

            const status = isAxiosError(error)

                ? error.response?.status

                : undefined;


            if (
                status === 401 ||

                status === 403 ||

                status === 404
            ) {

                clearWorkspacePendingMessages(workspaceId);

                setMessages([]);

                setChannel(null);

                setPagination(null);

                setIsSending(false);

                setError(
                    'Your chat session or access has changed.'
                );

                setIsLoading(true);

                setReload(previous => previous + 1);

                return;
            }


            setOlderError(
                getApiErrorMessage(error)
            );


        } finally {

            setIsLoadingOlder(false);
        }
    };

    const handleSendMessage = async (

        input: SendMessageInput,

        signal: AbortSignal

    ) => {

        const isCurrentSession = () => (

            store.getState().auth.user?.id === userId &&

            store.getState().auth.sessionGeneration ===
            sessionGeneration
        );


        if (
            !canSend ||

            signal.aborted ||

            !isCurrentSession()
        ) {

            throw new Error(
                'Chat access has changed'
            );
        }


        setIsSending(true);


        try {

            const result = await sendMessage(

                workspaceId,

                input,

                signal
            );


            if (signal.aborted) return;


            if (!isCurrentSession()) {

                throw new Error(
                    'Authentication state has changed'
                );
            }


            scrollPlanRef.current = {
                kind: 'bottom'
            };


            setMessages(previous =>

                mergeChatMessages(
                    previous,
                    [result.message]
                )
            );

        } catch (error) {

            if (
                !signal.aborted &&
                isCurrentSession()
            ) {

                const status = isAxiosError(error)

                    ? error.response?.status

                    : undefined;


                if (
                    status === 401 ||

                    status === 403 ||

                    status === 404
                ) {

                    clearWorkspacePendingMessages(
                        workspaceId
                    );

                    setMessages([]);

                    setChannel(null);

                    setPagination(null);

                    setError(
                        'Your chat session or access has changed.'
                    );

                    // Reinitialize the history effect to
                    // invalidate its previous listeners and state.
                    setIsLoading(true);

                    setReload(previous => previous + 1);
                }
            }

            throw error;

        } finally {

            if (!signal.aborted && isCurrentSession()) {

                setIsSending(false);
            }
        }
    };


    if (isLoading && !channel) {

        return (

            <div className="rounded-xl border
                            border-slate-800
                            bg-slate-900 p-12">

                <div className="flex items-center
                                justify-center gap-3
                                text-slate-400">

                    <LoaderCircle
                        size={22}
                        className="animate-spin"
                    />

                    Loading chat...

                </div>

            </div>
        );
    }


    if (error || !channel) {

        return (

            <div className="rounded-xl border
                            border-slate-800
                            bg-slate-900 p-10
                            text-center">

                <h3 className="text-lg font-semibold">

                    Unable to load chat

                </h3>

                <p className="mt-2 text-sm text-slate-400">

                    {error || 'Channel not found'}

                </p>

                <Button
                    className="mt-5"
                    onClick={refreshChat}
                >

                    Retry

                </Button>

            </div>
        );
    }


    return (

        <section className="overflow-hidden rounded-xl
                            border border-slate-800
                            bg-slate-900">

            {/* Channel header */}

            <div className="flex items-center
                            justify-between gap-3
                            border-b border-slate-800
                            p-4 sm:p-5">

                <div className="flex min-w-0
                                items-center gap-3">

                    <div className="flex h-11 w-11
                                    shrink-0 items-center
                                    justify-center rounded-xl
                                    bg-indigo-500/10
                                    text-indigo-400">

                        <Hash size={23} />

                    </div>


                    <div className="min-w-0">

                        <h3 className="truncate
                                       text-lg font-semibold">

                            {channel.name}

                        </h3>

                        <p className="text-xs text-slate-400
                                      sm:text-sm">

                            {channel.description ||
                                'Workspace discussion'}

                        </p>

                    </div>

                </div>


                <button
                    type="button"
                    onClick={refreshChat}
                    disabled={
                        isLoading ||
                        isLoadingOlder ||
                        isSending
                    }
                    title="Refresh chat"
                    aria-label="Refresh chat"
                    className="shrink-0 rounded-lg
                               p-2 text-slate-400
                               hover:bg-slate-800
                               hover:text-white
                               disabled:opacity-50"
                >

                    <RefreshCw

                        size={19}

                        className={
                            isLoading ? 'animate-spin' : ''
                        }

                    />

                </button>

            </div>

            {syncError && (

                <div

                    role="alert"

                    className="border-b border-amber-500/20
                   bg-amber-500/10
                   px-4 py-3 text-sm
                   text-amber-400"
                >

                    Chat synchronization could not be completed.

                    Refresh chat to reload the latest messages.
                    Older history remains available through pagination.

                    <p className="mt-1 text-xs">

                        {syncError}

                    </p>

                </div>
            )}


            {/* Message history */}

            <div

                ref={messageListRef}

                className="h-[440px] overflow-y-auto
               [overflow-anchor:none]
               p-4 sm:h-[500px] sm:p-6"
            >

                {pagination?.hasMore && (

                    <div className="mb-6 flex
                                    justify-center">

                        <Button
                            variant="secondary"
                            disabled={
                                isLoading ||
                                isLoadingOlder ||
                                isSending
                            }
                            onClick={loadOlderMessages}
                        >

                            {isLoadingOlder ? (

                                <LoaderCircle
                                    size={16}
                                    className="animate-spin"
                                />

                            ) : (

                                <ChevronUp size={16} />

                            )}

                            <span className="ml-2">

                                {isLoadingOlder

                                    ? 'Loading...'

                                    : 'Load older messages'}

                            </span>

                        </Button>

                    </div>
                )}


                {olderError && (

                    <p role="alert"
                        className="mb-4 text-center
                                  text-sm text-red-400">

                        {olderError}

                    </p>
                )}


                {messages.length === 0 ? (

                    <div className="flex h-full flex-col
                                    items-center justify-center
                                    text-center">

                        <div className="rounded-2xl
                                        bg-indigo-500/10
                                        p-4 text-indigo-400">

                            <MessageSquare size={32} />

                        </div>

                        <h3 className="mt-4
                                       text-lg font-semibold">

                            Welcome to #{channel.name}

                        </h3>

                        <p className="mt-2 max-w-sm
                                      text-sm text-slate-400">

                            No messages yet.

                        </p>

                    </div>

                ) : (

                    <div className="space-y-5">

                        {messages.map(message => (

                            <ChatMessageItem

                                key={message.id}

                                message={message}

                                isOwnMessage={
                                    message.senderId === userId
                                }

                            />

                        ))}

                    </div>
                )}

            </div>

            <ChatTypingIndicator

                key={`${workspaceId}:${channel.id}:${userId}`}

                workspaceId={workspaceId}

                channelId={channel.id}

                userId={userId}

            />

            {canSend ? (

                <ChatComposer

                    key={`${sessionGeneration}:${userId}:${workspaceId}:${channel.id}`}

                    workspaceId={workspaceId}

                    channelId={channel.id}

                    userId={userId}

                    sessionGeneration={sessionGeneration}

                    channelName={channel.name}

                    disabled={
                        isLoading ||
                        isLoadingOlder ||
                        isSending
                    }

                    onSend={handleSendMessage}

                />

            ) : (

                <p className="border-t border-slate-800
                  p-4 text-center text-sm
                  text-slate-400">

                    You do not have permission to send messages.

                </p>

            )}

        </section>
    );
}


export default function WorkspaceChat(
    props: Props
) {

    const sessionGeneration = useAppSelector(

        state => state.auth.sessionGeneration
    );


    return (

        <ChatHistory

            key={`${sessionGeneration}:${props.userId}:${props.workspaceId}`}

            {...props}

            sessionGeneration={sessionGeneration}

        />
    );
}