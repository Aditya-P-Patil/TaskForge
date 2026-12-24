import type { Server } from 'socket.io';

import {
    workspaceRoom,
    projectRoom,
    userRoom
} from './rooms.js';

import * as workspaceRepository
    from '../modules/workspaces/workspace.repository.js';

import {
    hasPermission
} from '../modules/workspaces/workspace.permissions.js';


export interface WorkspaceAccessChangeEvent {

    workspaceId: string;
}


let socketServer: Server | null = null;


export const initializeWorkspaceEvents = (
    io: Server
): void => {

    socketServer = io;
};


export const publishWorkspaceAccessChange = async (

    workspaceId: string,
    userId: string

): Promise<void> => {

    const io = socketServer;

    if (!io) return;


    const normalizedWorkspaceId =
        workspaceId.toLowerCase();

    const normalizedUserId =
        userId.toLowerCase();


    const workspaceRoomName =
        workspaceRoom(normalizedWorkspaceId);

    const projectRoomPrefix =
        `project:${normalizedWorkspaceId}:`;

    const personalRoom =
        userRoom(normalizedUserId);


    const event: WorkspaceAccessChangeEvent = {

        workspaceId: normalizedWorkspaceId
    };


    const socketIds = [

        ...(io.sockets.adapter.rooms
            .get(personalRoom) ?? [])
    ];


    let notifiedSockets = 0;

    let removedRooms = 0;


    for (const socketId of socketIds) {

        try {

            const socket =
                io.sockets.sockets.get(socketId);

            if (
                !socket ||
                !socket.connected ||
                !socket.rooms.has(personalRoom) ||
                typeof socket.data.userId !== 'string' ||
                socket.data.userId.toLowerCase() !==
                    normalizedUserId
            ) {
                continue;
            }


            // Leave only rooms belonging to
            // the affected workspace.

            const affectedRooms = [
                ...socket.rooms
            ].filter(room => (

                room === workspaceRoomName ||

                room.startsWith(projectRoomPrefix)
            ));


            for (const room of affectedRooms) {

                await socket.leave(room);

                removedRooms++;
            }


            // Do not send events to expired
            // or disconnected sockets.

            if (
                !socket.connected ||
                !socket.rooms.has(personalRoom) ||
                !(Date.now() < socket.data.expiresAt)
            ) {
                continue;
            }


            socket.emit(
                'workspace:access-changed',
                event
            );


            // Membership removal can unassign tasks.
            // Role changes also require fresh task data.

            socket.emit('my-tasks:changed');

            notifiedSockets++;


        } catch (error) {

            console.error(
                '[Workspace Events] Notification failed:',
                error instanceof Error
                    ? error.message
                    : 'Unknown error'
            );
        }
    }


    console.log(
        `[Workspace Events] Access changed | ` +
        `Sockets: ${notifiedSockets} | ` +
        `Rooms removed: ${removedRooms}`
    );
};

type WorkspaceContentChange =
    | {
        kind: 'MEMBERS_CHANGED';
    }
    | {
        kind: 'PROJECT_DELETED';
        projectId: string;
    };


export const publishWorkspaceContentChange = async (

    workspaceId: string,
    change: WorkspaceContentChange,
    excludedUserId?: string

): Promise<void> => {

    const io = socketServer;

    if (!io) return;


    const normalizedWorkspaceId =
        workspaceId.toLowerCase();


    const event =
        change.kind === 'PROJECT_DELETED'
            ? {
                kind: change.kind,
                workspaceId: normalizedWorkspaceId,
                projectId: change.projectId.toLowerCase()
            }
            : {
                kind: change.kind,
                workspaceId: normalizedWorkspaceId
            };


    try {

        await workspaceRepository.withWorkspaceTransaction(

            normalizedWorkspaceId,

            async tx => {

                // Remove sockets from the deleted project room.

                if (change.kind === 'PROJECT_DELETED') {

                    const deletedProjectRoom =
                        projectRoom(
                            normalizedWorkspaceId,
                            change.projectId
                        );

                    const socketIds = [

                        ...(io.sockets.adapter.rooms
                            .get(deletedProjectRoom) ?? [])
                    ];

                    for (const socketId of socketIds) {

                        const socket =
                            io.sockets.sockets.get(socketId);

                        if (socket) {

                            await socket.leave(
                                deletedProjectRoom
                            );
                        }
                    }
                }


                // Retrieve current authorized members.

                const members =
                    await workspaceRepository.findWorkspaceMembers(
                        normalizedWorkspaceId,
                        tx
                    );


                let notifiedSockets = 0;


                for (const member of members) {

                    const memberId =
                        member.userId.toLowerCase();

                    if (
                        memberId ===
                            excludedUserId?.toLowerCase()
                    ) {
                        continue;
                    }


                    const personalRoom =
                        userRoom(memberId);

                    const socketIds = [

                        ...(io.sockets.adapter.rooms
                            .get(personalRoom) ?? [])
                    ];


                    for (const socketId of socketIds) {

                        const socket =
                            io.sockets.sockets.get(socketId);

                        if (
                            !socket ||
                            !socket.connected ||
                            !socket.rooms.has(personalRoom) ||
                            typeof socket.data.userId !== 'string' ||
                            socket.data.userId.toLowerCase() !==
                                memberId ||
                            !(Date.now() < socket.data.expiresAt)
                        ) {
                            continue;
                        }


                        const permission =
                            change.kind === 'PROJECT_DELETED'
                                ? 'PROJECT_VIEW'
                                : 'MEMBER_VIEW';


                        if (
                            hasPermission(
                                member.role,
                                permission
                            )
                        ) {

                            socket.emit(
                                'workspace:content-changed',
                                event
                            );

                            notifiedSockets++;
                        }


                        if (change.kind === 'PROJECT_DELETED') {

                            socket.emit(
                                'my-tasks:changed'
                            );
                        }
                    }
                }


                console.log(

                    `[Workspace Events] ${change.kind} | ` +
                    `Sockets notified: ${notifiedSockets}`
                );
            }
        );

    } catch (error) {

        console.error(
            '[Workspace Events] Content publishing failed:',
            error instanceof Error
                ? error.message
                : 'Unknown error'
        );
    }
};