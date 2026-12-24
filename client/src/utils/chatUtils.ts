import type {
    ChatMessage
} from '../types/chat.types';


export const compareMessages = (

    first: ChatMessage,

    second: ChatMessage

): number => {

    const timeDifference =

        Date.parse(first.createdAt) -

        Date.parse(second.createdAt);


    if (timeDifference !== 0) {

        return timeDifference;
    }


    return first.id < second.id

        ? -1

        : first.id > second.id

            ? 1

            : 0;
};


export const mergeChatMessages = (

    existing: ChatMessage[],

    incoming: ChatMessage[]

): ChatMessage[] => {

    const messageMap =
        new Map<string, ChatMessage>();


    for (const message of existing) {

        messageMap.set(
            message.id,
            message
        );
    }


    for (const message of incoming) {

        messageMap.set(
            message.id,
            message
        );
    }


    return [...messageMap.values()]
        .sort(compareMessages);
};


export const isNearChatBottom = (

    container: HTMLDivElement,

    threshold = 100

): boolean => {

    const remainingDistance =

        container.scrollHeight -

        container.scrollTop -

        container.clientHeight;


    return remainingDistance <= threshold;
};