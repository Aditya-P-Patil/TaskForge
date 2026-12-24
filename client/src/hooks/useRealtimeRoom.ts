import {
    useEffect,
    useState
} from 'react';

import {
    matchPath,
    useLocation,
    useNavigate
} from 'react-router-dom';

import toast from 'react-hot-toast';

import { socket } from '../lib/socket';

import { store } from '../store/store';

import { useAppSelector } from './useRedux';

import { useWorkspaces } from './useWorkspaces';

import {
    notifyRealtimeSync,
    type RealtimeContext
} from '../lib/realtimeSync';

import type {
    WorkspaceAccessChangeEvent,
    WorkspaceContentChangeEvent
} from '../types/realtime.types';

import {
    clearWorkspacePendingMessages
} from '../lib/pendingChatMessages';

type RoomResponse =
    | {
        success: true;
        rooms: string[];
    }
    | {
        success: false;
        code: string;
    };


const MAX_ATTEMPTS = 3;


export const useRealtimeRoom = (): number => {

    const { pathname } = useLocation();

    const navigate = useNavigate();

    const { loadWorkspaces } = useWorkspaces();

    const [workspaceAccessRevision, setWorkspaceAccessRevision] =
        useState(0);


    const userId = useAppSelector(
        state => state.auth.user?.id
    );

    const sessionGeneration = useAppSelector(

        state => state.auth.sessionGeneration
    );

    const isInitialized = useAppSelector(
        state => state.auth.isInitialized
    );


    const projectMatch =
        matchPath(
            '/workspaces/:workspaceId/projects/:projectId/tasks/:taskId',
            pathname
        ) ??
        matchPath(
            '/workspaces/:workspaceId/projects/:projectId',
            pathname
        );


    const workspaceMatch = matchPath(
        '/workspaces/:workspaceId',
        pathname
    );


    const workspaceId =
        projectMatch?.params.workspaceId ??
        workspaceMatch?.params.workspaceId ??
        null;

    const projectId =
        projectMatch?.params.projectId;


    useEffect(() => {

        if (!isInitialized || !userId) {
            return;
        }

        let disposed = false;

        let requestId = 0;

        let retryTimer:
            ReturnType<typeof setTimeout> | undefined;


        const context: RealtimeContext =
            workspaceId === null
                ? { workspaceId: null }
                : {
                    workspaceId,
                    ...(projectId ? { projectId } : {})
                };


        const isCurrentUser = () => (

            !disposed &&

            store.getState().auth.user?.id === userId &&

            store.getState().auth.sessionGeneration ===
            sessionGeneration
        );


        const isCurrentRoute = () => (

            isCurrentUser() &&
            window.location.pathname === pathname
        );


        const clearRetry = () => {

            if (retryTimer !== undefined) {

                clearTimeout(retryTimer);

                retryTimer = undefined;
            }
        };


        const subscribe = (attempt = 0) => {

            if (
                !isCurrentRoute() ||
                !socket.connected
            ) {
                return;
            }


            const currentRequest = ++requestId;

            const connectionId = socket.id;


            const scheduleRetry = () => {

                if (attempt + 1 >= MAX_ATTEMPTS) {

                    console.warn(
                        '[Rooms] Subscription retry limit reached'
                    );

                    return;
                }

                clearRetry();

                const delay = 1000 * 2 ** attempt;

                console.log(
                    `[Rooms] Retrying in ${delay}ms`
                );

                retryTimer = setTimeout(() => {

                    retryTimer = undefined;

                    subscribe(attempt + 1);

                }, delay);
            };


            socket.timeout(7000).emit(

                'rooms:set-context',

                context,

                (
                    error: Error | null,
                    response?: RoomResponse
                ) => {

                    if (
                        !isCurrentRoute() ||
                        currentRequest !== requestId ||
                        socket.id !== connectionId ||
                        !socket.connected
                    ) {
                        return;
                    }


                    if (error || !response) {

                        console.warn(
                            '[Rooms] Subscription timed out'
                        );

                        scheduleRetry();

                        return;
                    }


                    if (!response.success) {

                        console.warn(
                            '[Rooms] Subscription rejected:',
                            response.code
                        );


                        if (
                            response.code ===
                            'SUBSCRIPTION_FAILED' ||

                            response.code ===
                            'TOO_MANY_REQUESTS'
                        ) {

                            scheduleRetry();

                            return;
                        }


                        if (
                            response.code === 'ACCESS_DENIED' &&
                            workspaceId !== null
                        ) {

                            clearWorkspacePendingMessages(workspaceId);

                            clearRetry();

                            void loadWorkspaces();

                            toast.error(
                                'You do not have access to this workspace or project.',
                                {
                                    id: 'realtime-access-denied'
                                }
                            );

                            navigate('/workspaces', {
                                replace: true
                            });
                        }

                        return;
                    }


                    clearRetry();

                    console.log(
                        '[Rooms] Active rooms:',
                        response.rooms
                    );

                    notifyRealtimeSync(context);

                    console.log(
                        '[Realtime] Resynchronization requested'
                    );
                }
            );
        };


        const handleConnect = () => {

            if (!isCurrentUser()) return;

            clearRetry();

            // Recover any missed membership changes.
            void loadWorkspaces();


            if (!isCurrentRoute()) return;


            const isWorkspaceChat =

                workspaceId !== null &&

                !projectId &&

                new URLSearchParams(
                    window.location.search
                ).get('tab') === 'chat';


            if (

                workspaceId !== null &&

                !isWorkspaceChat

            ) {

                setWorkspaceAccessRevision(

                    previous => previous + 1
                );
            }


            subscribe();
        };


        const handleDisconnect = () => {

            requestId++;

            clearRetry();
        };


        const handleAccessChange = (
            event: WorkspaceAccessChangeEvent
        ) => {

            if (
                !isCurrentUser() ||
                typeof event?.workspaceId !== 'string'
            ) {
                return;
            }

            clearWorkspacePendingMessages(
                event.workspaceId
            );


            console.log(
                '[Workspace Events] Access changed:',
                event.workspaceId
            );


            // Refresh the workspace list regardless
            // of the currently opened page.

            void loadWorkspaces();


            // Reset only the affected workspace page.

            if (
                !isCurrentRoute() ||
                workspaceId === null ||
                event.workspaceId.toLowerCase() !==
                workspaceId.toLowerCase()
            ) {
                return;
            }


            clearRetry();

            requestId++;


            // Discard old page state and open modals.

            setWorkspaceAccessRevision(
                previous => previous + 1
            );


            // The server will validate the latest
            // membership before allowing re-entry.

            subscribe();
        };

        const handleContentChange = (
            event: WorkspaceContentChangeEvent
        ) => {

            if (
                !isCurrentUser() ||
                typeof event?.workspaceId !== 'string'
            ) {
                return;
            }


            if (
                event.kind !== 'MEMBERS_CHANGED' &&
                event.kind !== 'PROJECT_DELETED'
            ) {
                return;
            }


            if (
                event.kind === 'PROJECT_DELETED' &&
                typeof event.projectId !== 'string'
            ) {
                return;
            }


            console.log(
                '[Workspace Events] Content changed:',
                event.kind
            );


            // Refresh workspace-level member and project counts.

            void loadWorkspaces();


            if (
                !isCurrentRoute() ||
                workspaceId === null ||
                event.workspaceId.toLowerCase() !==
                workspaceId.toLowerCase()
            ) {
                return;
            }


            if (event.kind === 'PROJECT_DELETED') {

                // Navigate away if viewing the deleted
                // project or one of its tasks.

                if (
                    projectId &&
                    projectId.toLowerCase() ===
                    event.projectId.toLowerCase()
                ) {

                    clearRetry();

                    requestId++;

                    navigate(
                        `/workspaces/${workspaceId}?tab=projects`,
                        {
                            replace: true
                        }
                    );

                    return;
                }


                // Refresh the workspace project list.

                if (!projectId) {

                    setWorkspaceAccessRevision(
                        previous => previous + 1
                    );

                    return;
                }


                // Preserve another open project's local state,
                // while refreshing its shared data.

                notifyRealtimeSync(context);

                return;
            }


            // Membership changes may affect member lists,
            // task assignees and assignment modals.

            setWorkspaceAccessRevision(
                previous => previous + 1
            );
        };

        socket.on('connect', handleConnect);

        socket.on(
            'disconnect',
            handleDisconnect
        );

        socket.on(
            'workspace:access-changed',
            handleAccessChange
        );

        socket.on(
            'workspace:content-changed',
            handleContentChange
        );


        // Subscribe immediately if already connected.

        subscribe();


        return () => {

            disposed = true;

            requestId++;

            clearRetry();

            socket.off(
                'connect',
                handleConnect
            );

            socket.off(
                'disconnect',
                handleDisconnect
            );

            socket.off(
                'workspace:access-changed',
                handleAccessChange
            );

            socket.off(
                'workspace:content-changed',
                handleContentChange
            );
        };

    }, [
        pathname,
        workspaceId,
        projectId,
        userId,
        isInitialized,
        sessionGeneration,
        navigate,
        loadWorkspaces
    ]);


    return workspaceAccessRevision;
};