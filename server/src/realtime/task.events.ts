import type { Server } from 'socket.io';

import * as workspaceRepository
    from '../modules/workspaces/workspace.repository.js';

import * as projectRepository
    from '../modules/projects/project.repository.js';

import {
    hasPermission
} from '../modules/workspaces/workspace.permissions.js';

import {
    projectRoom,
    workspaceRoom,
    userRoom
} from './rooms.js';


export type TaskChangeKind =
    | 'CREATED'
    | 'UPDATED'
    | 'DELETED'
    | 'ASSIGNMENT_CHANGED'
    | 'STATUS_CHANGED';


export interface TaskChangeEvent {
    workspaceId: string;
    projectId: string;
    taskId: string;
    kind: TaskChangeKind;
    occurredAt: string;
}


let socketServer: Server | null = null;


export const initializeTaskEvents = (
    io: Server
) => {

    socketServer = io;
};


export const publishTaskChange = async (

    workspaceId: string,

    projectId: string,

    taskId: string,

    kind: TaskChangeKind,

    affectedUserIds: string[] = []

): Promise<void> => {

    const io = socketServer;

    if (!io) return;

    const projectRoomName =
        projectRoom(workspaceId, projectId);

    const workspaceRoomName =
        workspaceRoom(workspaceId);

    const countChanged =
        kind === 'CREATED' ||
        kind === 'DELETED';

    const event: TaskChangeEvent = {

        workspaceId: workspaceId.toLowerCase(),
        projectId: projectId.toLowerCase(),
        taskId,
        kind,
        occurredAt: new Date().toISOString()

    };

    try {

        // Notify affected users

        const uniqueUsers = new Set(

            affectedUserIds.map(
                id => id.toLowerCase()
            )

        );

        for (const userId of uniqueUsers) {

            const personalRoom =
                userRoom(userId);

            const personalSocketIds = [

                ...(io.sockets.adapter.rooms
                    .get(personalRoom) ?? [])

            ];

            for (const socketId of personalSocketIds) {

                const socket =
                    io.sockets.sockets.get(socketId);

                if (
                    !socket ||
                    !socket.connected ||
                    !socket.rooms.has(personalRoom) ||
                    typeof socket.data.userId !== 'string' ||
                    socket.data.userId.toLowerCase() !== userId ||
                    !(Date.now() < socket.data.expiresAt)
                ) {

                    continue;
                }

                socket.emit('my-tasks:changed');
            }
        }


        // Check whether context subscribers exist

        if (

            !io.sockets.adapter.rooms.has(
                projectRoomName
            ) &&

            !(
                countChanged &&
                io.sockets.adapter.rooms.has(
                    workspaceRoomName
                )
            )

        ) {

            return;
        }


        // Validate context subscribers

        await workspaceRepository
            .withWorkspaceTransaction(

                workspaceId,

                async tx => {

                    const project =
                        await projectRepository
                            .findProjectById(
                                workspaceId,
                                projectId,
                                tx
                            );

                    if (!project) return;

                    const projectSocketIds =
                        io.sockets.adapter.rooms
                            .get(projectRoomName) ?? [];

                    const workspaceSocketIds =
                        countChanged

                            ? io.sockets.adapter.rooms
                                .get(workspaceRoomName) ?? []

                            : [];

                    const socketIds = new Set([

                        ...projectSocketIds,
                        ...workspaceSocketIds

                    ]);

                    const authorizationCache =
                        new Map<string, {
                            workspace: boolean;
                            project: boolean;
                        }>();

                    let projectRecipients = 0;

                    let workspaceRecipients = 0;


                    for (const socketId of socketIds) {

                        const socket =
                            io.sockets.sockets.get(socketId);

                        if (
                            !socket ||
                            !socket.connected ||
                            typeof socket.data.userId !== 'string'
                        ) {

                            continue;
                        }

                        const userId =
                            socket.data.userId;

                        let authorization =
                            authorizationCache.get(userId);


                        if (!authorization) {

                            const membership =
                                await workspaceRepository
                                    .findMembership(
                                        workspaceId,
                                        userId,
                                        tx
                                    );

                            authorization = {

                                workspace: Boolean(membership),

                                project: Boolean(

                                    membership &&

                                    hasPermission(
                                        membership.role,
                                        'PROJECT_VIEW'
                                    ) &&

                                    hasPermission(
                                        membership.role,
                                        'TASK_VIEW'
                                    )

                                )
                            };

                            authorizationCache.set(
                                userId,
                                authorization
                            );
                        }


                        if (
                            !socket.connected ||
                            !(Date.now() < socket.data.expiresAt)
                        ) {

                            continue;
                        }


                        if (

                            authorization.project &&

                            socket.rooms.has(
                                projectRoomName
                            )

                        ) {

                            socket.emit(
                                'tasks:changed',
                                event
                            );

                            projectRecipients++;
                        }


                        if (

                            countChanged &&

                            authorization.workspace &&

                            socket.rooms.has(
                                workspaceRoomName
                            )

                        ) {

                            socket.emit(

                                'workspace:tasks-changed',

                                {
                                    workspaceId:
                                        event.workspaceId
                                }

                            );

                            workspaceRecipients++;
                        }
                    }


                    console.log(

                        `[Task Events] ${kind} | Project: ${projectRecipients} | Workspace: ${workspaceRecipients}`

                    );
                }
            );

    } catch (error) {

        console.error(

            '[Task Events] Publishing failed:',

            error instanceof Error
                ? error.message
                : 'Unknown error'

        );
    }
};