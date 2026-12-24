import {
    useEffect,
    useState
} from 'react';

import { socket } from '../lib/socket';

import {
    subscribeRealtimeSync,
    type RealtimeContext
} from '../lib/realtimeSync';

import type {
    TaskChangeEvent
} from '../types/realtime.types';


const matchesProject = (
    context: RealtimeContext,
    workspaceId: string,
    projectId: string
): boolean => {

    return (
        context.workspaceId?.toLowerCase() ===
            workspaceId.toLowerCase() &&
        context.projectId?.toLowerCase() ===
            projectId.toLowerCase()
    );
};


export const useProjectTaskRevision = (

    workspaceId: string,
    projectId: string,
    enabled = true,
    taskId?: string

): number => {

    const [revision, setRevision] =
        useState(0);


    useEffect(() => {

        if (
            !enabled ||
            !workspaceId ||
            !projectId
        ) {
            return;
        }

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


        const handleTaskChange = (
            event: TaskChangeEvent
        ) => {

            if (
                event.workspaceId !==
                    workspaceId.toLowerCase() ||

                event.projectId !==
                    projectId.toLowerCase() ||

                (
                    taskId !== undefined &&
                    event.taskId.toLowerCase() !==
                        taskId.toLowerCase()
                )
            ) {
                return;
            }

            scheduleRefresh();
        };


        const unsubscribe = subscribeRealtimeSync(
            context => {

                if (
                    matchesProject(
                        context,
                        workspaceId,
                        projectId
                    )
                ) {
                    scheduleRefresh();
                }
            }
        );


        socket.on(
            'tasks:changed',
            handleTaskChange
        );


        return () => {

            unsubscribe();

            if (refreshTimer !== undefined) {
                clearTimeout(refreshTimer);
            }

            socket.off(
                'tasks:changed',
                handleTaskChange
            );
        };

    }, [
        workspaceId,
        projectId,
        enabled,
        taskId
    ]);


    return revision;
};


export const useProjectContextRevision = (

    workspaceId: string,
    projectId: string

): number => {

    const [revision, setRevision] =
        useState(0);


    useEffect(() => {

        if (!workspaceId || !projectId) {
            return;
        }

        return subscribeRealtimeSync(
            context => {

                if (
                    matchesProject(
                        context,
                        workspaceId,
                        projectId
                    )
                ) {

                    setRevision(
                        previous => previous + 1
                    );
                }
            }
        );

    }, [workspaceId, projectId]);


    return revision;
};