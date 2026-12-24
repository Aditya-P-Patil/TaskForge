import type {
    ChatMessage
} from '../../types/chat.types';


interface Props {

    message: ChatMessage;

    isOwnMessage: boolean;
}


export default function ChatMessageItem({

    message,

    isOwnMessage

}: Props) {

    const initials = message.sender.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(word => word.charAt(0).toUpperCase())
        .join('') || 'U';


    const messageTime = new Date(
        message.createdAt
    ).toLocaleTimeString([], {

        hour: '2-digit',

        minute: '2-digit'
    });


    return (

        <div
            className={`
                flex items-start gap-3
                ${isOwnMessage
                    ? 'flex-row-reverse'
                    : ''}
            `}
        >

            <div
                className={`
                    flex h-9 w-9 shrink-0
                    items-center justify-center
                    overflow-hidden rounded-full
                    text-xs font-semibold

                    ${isOwnMessage
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-700 text-slate-200'}
                `}
            >

                {message.sender.avatarUrl ? (

                    <img
                        src={message.sender.avatarUrl}
                        alt={message.sender.name}
                        className="h-full w-full object-cover"
                    />

                ) : initials}

            </div>


            <div
                className={`
                    flex min-w-0 max-w-[80%]
                    flex-col gap-1

                    ${isOwnMessage
                        ? 'items-end'
                        : 'items-start'}
                `}
            >

                <div className="flex flex-wrap items-center gap-2">

                    <span className="text-xs font-medium
                                     text-slate-300">

                        {isOwnMessage
                            ? 'You'
                            : message.sender.name}

                    </span>

                    <time
                        dateTime={message.createdAt}
                        className="text-xs text-slate-500"
                    >

                        {messageTime}

                    </time>

                </div>


                <div
                    className={`
                        max-w-full rounded-2xl
                        px-4 py-3 text-sm
                        whitespace-pre-wrap
                        [overflow-wrap:anywhere]

                        ${isOwnMessage

                            ? 'rounded-tr-sm bg-indigo-600 text-white'

                            : 'rounded-tl-sm bg-slate-800 text-slate-200'}
                    `}
                >

                    {message.content}

                </div>

            </div>

        </div>
    );
}