import {
    useEffect,
    useRef,
    useState
} from 'react';

import {
    Send,
    LoaderCircle,
    RotateCcw
} from 'lucide-react';

import {
    getApiErrorMessage
} from '../../utils/apiError';

import type {
    SendMessageInput
} from '../../types/chat.types';

import { socket } from '../../lib/socket';

import {
    getPendingChatMessage,
    rememberPendingChatMessage,
    forgetPendingChatMessage,
    isCurrentChatSession,
    type PendingChatScope
} from '../../lib/pendingChatMessages';

interface Props {

    workspaceId: string;

    channelId: string;

    userId: string;

    sessionGeneration: number;

    channelName: string;

    disabled?: boolean;

    onSend: (

        input: SendMessageInput,

        signal: AbortSignal

    ) => Promise<void>;
}


const MAX_MESSAGE_LENGTH = 4000;
const TYPING_THROTTLE_MS = 1200;


export default function ChatComposer({

    workspaceId,

    channelId,

    userId,

    sessionGeneration,

    channelName,

    disabled = false,

    onSend

}: Props) {

    const scope: PendingChatScope = {

        sessionGeneration,

        workspaceId,

        channelId,

        userId
    };


    const [pendingMessage, setPendingMessage] =
        useState<SendMessageInput | null>(
            () => getPendingChatMessage(scope)
        );


    const [draft, setDraft] = useState(
        pendingMessage?.content ?? ''
    );


    const [isSending, setIsSending] =
        useState(false);


    const [error, setError] = useState(

        pendingMessage

            ? 'Previous message delivery was not confirmed.'

            : ''
    );


    const requestRef =
        useRef<AbortController | null>(null);

    const lastTypingAtRef = useRef(0);

    useEffect(() => {

        return () => {

            requestRef.current?.abort();
        };

    }, []);

    const notifyTyping = (

        value: string

    ) => {

        if (

            disabled ||

            isSending ||

            pendingMessage ||

            !value.trim() ||

            !socket.connected ||

            !isCurrentChatSession(scope)

        ) {

            return;
        }


        const now = Date.now();


        if (

            now - lastTypingAtRef.current <
            TYPING_THROTTLE_MS

        ) {

            return;
        }


        lastTypingAtRef.current = now;


        socket.volatile.emit(

            'chat:typing',

            {

                workspaceId,

                channelId
            }
        );
    };

    const submitMessage = async () => {

        if (
            disabled ||

            requestRef.current ||

            !isCurrentChatSession(scope) ||

            (!pendingMessage && !draft.trim())
        ) {
            return;
        }


        const input = pendingMessage ?? {

            content: draft.trim(),

            clientMessageId: crypto.randomUUID()
        };


        if (!rememberPendingChatMessage(scope, input)) {
            return;
        }


        const controller = new AbortController();

        requestRef.current = controller;


        setPendingMessage(input);

        setIsSending(true);

        setError('');


        try {

            await onSend(
                input,
                controller.signal
            );


            if (
                controller.signal.aborted ||

                !isCurrentChatSession(scope)
            ) {
                return;
            }


            forgetPendingChatMessage(
                scope,
                input.clientMessageId
            );


            setDraft('');

            setPendingMessage(null);

        } catch (error) {

            if (
                controller.signal.aborted ||

                !isCurrentChatSession(scope)
            ) {
                return;
            }

            setError(
                getApiErrorMessage(error)
            );

        } finally {

            if (requestRef.current === controller) {
                requestRef.current = null;
            }

            if (!controller.signal.aborted) {
                setIsSending(false);
            }
        }
    };


    const discardRetry = () => {

        if (isSending || requestRef.current) return;


        const confirmed = window.confirm(

            'This message may already have been saved. ' +

            'Discard this retry and refresh chat before sending it again?'
        );


        if (!confirmed) return;


        if (pendingMessage) {

            forgetPendingChatMessage(
                scope,
                pendingMessage.clientMessageId
            );
        }


        setPendingMessage(null);

        setDraft('');

        setError('');
    };


    return (

        <form

            className="border-t border-slate-800
                       p-4 sm:p-5"

            onSubmit={event => {

                event.preventDefault();

                void submitMessage();
            }}
        >

            {error && (

                <div
                    role="alert"
                    className="mb-3 rounded-lg
                               border border-red-500/20
                               bg-red-500/10 p-3"
                >

                    <p className="text-sm text-red-400">

                        {error}

                    </p>

                    <p className="mt-1 text-xs
                                  text-slate-400">

                        Retry to confirm delivery without
                        creating a duplicate message.

                    </p>


                    <div className="mt-3 flex gap-4">

                        <button
                            type="button"
                            disabled={isSending || disabled}

                            onClick={() => {

                                void submitMessage();
                            }}

                            className="inline-flex
                                       items-center gap-2
                                       text-sm text-indigo-400
                                       disabled:opacity-50"
                        >

                            <RotateCcw size={15} />

                            Retry

                        </button>


                        <button
                            type="button"
                            disabled={isSending}
                            onClick={discardRetry}
                            className="text-sm text-slate-400
                                       hover:text-white
                                       disabled:opacity-50"
                        >

                            Discard retry

                        </button>

                    </div>

                </div>
            )}


            <div className="flex items-end gap-3">

                <textarea

                    value={draft}

                    rows={2}

                    maxLength={MAX_MESSAGE_LENGTH}

                    disabled={
                        disabled ||
                        isSending ||
                        Boolean(pendingMessage)
                    }

                    aria-label={`Message #${channelName}`}

                    placeholder={`Message #${channelName}...`}

                    onChange={event => {

                        const value = event.target.value;

                        setDraft(value);

                        notifyTyping(value);
                    }}

                    onKeyDown={event => {

                        if (

                            event.key === 'Enter' &&

                            !event.shiftKey &&

                            !event.nativeEvent.isComposing

                        ) {

                            event.preventDefault();

                            void submitMessage();
                        }
                    }}

                    className="min-w-0 flex-1 resize-none
                               rounded-xl border
                               border-slate-700 bg-slate-950
                               px-4 py-3 text-sm
                               text-slate-200
                               outline-none
                               placeholder:text-slate-500
                               focus:border-indigo-500
                               disabled:opacity-50"
                />


                <button

                    type="submit"

                    aria-label="Send message"

                    disabled={

                        disabled ||

                        isSending ||

                        Boolean(pendingMessage) ||

                        !draft.trim()
                    }

                    className="flex h-12 w-12 shrink-0
                               items-center justify-center
                               rounded-xl bg-indigo-600
                               text-white
                               hover:bg-indigo-500
                               disabled:cursor-not-allowed
                               disabled:opacity-50"
                >

                    {isSending ? (

                        <LoaderCircle
                            size={20}
                            className="animate-spin"
                        />

                    ) : (

                        <Send size={20} />

                    )}

                </button>

            </div>


            <div className="mt-2 flex
                            justify-between gap-3
                            text-xs text-slate-500">

                <span className="hidden sm:inline">

                    Enter to send · Shift + Enter for a new line

                </span>

                <span className="ml-auto">

                    {draft.length}/{MAX_MESSAGE_LENGTH}

                </span>

            </div>

        </form>
    );
}