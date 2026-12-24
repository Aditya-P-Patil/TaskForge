import {
    useEffect,
    useState
} from 'react';

import { socket } from '../lib/socket';

import {
    subscribeRealtimeSync
} from '../lib/realtimeSync';


type ScopeEvent =
    | 'workspace:tasks-changed'
    | 'my-tasks:changed';


interface WorkspaceTaskChangeEvent {

    workspaceId: string;
}


const useTaskScopeRevision = (

    eventName: ScopeEvent,
    enabled: boolean,
    workspaceId?: string

): number => {

    const [revision, setRevision] =
        useState(0);


    useEffect(() => {

        if (!enabled) return;

        let refreshTimer:
            ReturnType<typeof setTimeout> | undefined;


        const scheduleRefresh = () => {

            if (refreshTimer !== undefined) {
                return;
            }

            refreshTimer = setTimeout(() => {

                refreshTimer = undefined;

                setRevision(
                    previous => previous + 1
                );

            }, 120);
        };


        const handleChange = (
            event?: WorkspaceTaskChangeEvent
        ) => {

            if (
                eventName === 'workspace:tasks-changed'
            ) {

                if (
                    !workspaceId ||
                    event?.workspaceId !==
                        workspaceId.toLowerCase()
                ) {
                    return;
                }
            }

            scheduleRefresh();
        };


        const unsubscribe = subscribeRealtimeSync(
            context => {

                if (eventName === 'my-tasks:changed') {

                    scheduleRefresh();

                    return;
                }

                if (
                    workspaceId &&
                    context.workspaceId?.toLowerCase() ===
                        workspaceId.toLowerCase()
                ) {
                    scheduleRefresh();
                }
            }
        );


        socket.on(
            eventName,
            handleChange
        );


        return () => {

            unsubscribe();

            if (refreshTimer !== undefined) {
                clearTimeout(refreshTimer);
            }

            socket.off(
                eventName,
                handleChange
            );
        };

    }, [
        eventName,
        enabled,
        workspaceId
    ]);


    return revision;
};


export const useMyTasksRevision = (
    enabled = true
): number => {

    return useTaskScopeRevision(
        'my-tasks:changed',
        enabled
    );
};


export const useWorkspaceTaskRevision = (

    workspaceId: string,
    enabled = true

): number => {

    return useTaskScopeRevision(
        'workspace:tasks-changed',
        enabled,
        workspaceId
    );
};