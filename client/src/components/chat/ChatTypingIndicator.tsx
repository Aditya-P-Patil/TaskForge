import {
    useEffect,
    useState
} from 'react';

import { socket } from '../../lib/socket';

import { store } from '../../store/store';

import type {
    ChatTypingEvent
} from '../../types/realtime.types';


interface Props {

    workspaceId: string;

    channelId: string;

    userId: string;
}


const TYPING_TIMEOUT_MS = 3500;


export default function ChatTypingIndicator({

    workspaceId,

    channelId,

    userId

}: Props) {

    const [typingUsers, setTypingUsers] =
        useState<Map<string, string>>(

            () => new Map()
        );


    useEffect(() => {

        const timers = new Map<

            string,

            ReturnType<typeof setTimeout>
        >();


        const clearTimers = () => {

            for (const timer of timers.values()) {

                clearTimeout(timer);
            }

            timers.clear();
        };


        const handleTyping = (

            event: ChatTypingEvent

        ) => {

            if (

                store.getState().auth.user?.id !== userId ||

                typeof event?.workspaceId !== 'string' ||

                event.workspaceId.toLowerCase() !==
                    workspaceId.toLowerCase() ||

                event.channelId !== channelId ||

                typeof event.userId !== 'string' ||

                event.userId === userId ||

                typeof event.name !== 'string'

            ) {

                return;
            }


            const existingTimer =
                timers.get(event.userId);


            if (existingTimer !== undefined) {

                clearTimeout(existingTimer);
            }


            setTypingUsers(previous => {

                if (
                    previous.get(event.userId) ===
                    event.name
                ) {

                    return previous;
                }


                const next = new Map(previous);


                next.set(

                    event.userId,

                    event.name
                );


                return next;
            });


            const timer = setTimeout(() => {

                timers.delete(event.userId);


                setTypingUsers(previous => {

                    const next = new Map(previous);

                    next.delete(event.userId);

                    return next;
                });

            }, TYPING_TIMEOUT_MS);


            timers.set(

                event.userId,

                timer
            );
        };


        const handleDisconnect = () => {

            clearTimers();

            setTypingUsers(new Map());
        };


        socket.on(

            'chat:user-typing',

            handleTyping
        );


        socket.on(

            'disconnect',

            handleDisconnect
        );


        return () => {

            clearTimers();


            socket.off(

                'chat:user-typing',

                handleTyping
            );


            socket.off(

                'disconnect',

                handleDisconnect
            );
        };

    }, [
        workspaceId,
        channelId,
        userId
    ]);


    const names = [...typingUsers.values()];


    let typingText = '';


    if (names.length === 1) {

        typingText = `${names[0]} is typing...`;

    } else if (names.length === 2) {

        typingText =

            `${names[0]} and ${names[1]} are typing...`;

    } else if (names.length > 2) {

        typingText =

            `${names[0]}, ${names[1]} and ` +

            `${names.length - 2} other` +

            `${names.length - 2 === 1 ? '' : 's'} are typing...`;
    }


    return (

        <div

            role="status"

            aria-live="polite"

            className="flex min-h-8 items-center
                       gap-2 px-4 pb-2
                       text-xs text-slate-400"

        >

            {names.length > 0 && (

                <>

                    <div
                        aria-hidden="true"
                        className="flex shrink-0 gap-1"
                    >

                        <span className="h-1.5 w-1.5
                                         animate-bounce
                                         rounded-full
                                         bg-indigo-400" />

                        <span className="h-1.5 w-1.5
                                         animate-bounce
                                         rounded-full
                                         bg-indigo-400
                                         [animation-delay:150ms]" />

                        <span className="h-1.5 w-1.5
                                         animate-bounce
                                         rounded-full
                                         bg-indigo-400
                                         [animation-delay:300ms]" />

                    </div>


                    <span className="truncate">

                        {typingText}

                    </span>

                </>
            )}

        </div>
    );
}