export interface RealtimeContext {
    workspaceId: string | null;
    projectId?: string;
}

type SyncListener = (
    context: RealtimeContext
) => void;

const listeners = new Set<SyncListener>();


export const subscribeRealtimeSync = (
    listener: SyncListener
): (() => void) => {

    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
};


export const notifyRealtimeSync = (
    context: RealtimeContext
): void => {

    for (const listener of listeners) {
        listener(context);
    }
};