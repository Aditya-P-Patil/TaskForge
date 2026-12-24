export type ConnectionStatus =
    | 'idle'
    | 'connecting'
    | 'connected'
    | 'reconnecting'
    | 'authenticating'
    | 'offline'
    | 'unavailable';


type StatusListener = () => void;


let status: ConnectionStatus = 'idle';

const listeners = new Set<StatusListener>();


export const getConnectionStatus =
    (): ConnectionStatus => {

        return status;
    };


export const setConnectionStatus = (
    nextStatus: ConnectionStatus
): void => {

    if (status === nextStatus) {
        return;
    }

    status = nextStatus;

    for (const listener of listeners) {
        listener();
    }
};


export const subscribeConnectionStatus = (
    listener: StatusListener
): (() => void) => {

    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
};