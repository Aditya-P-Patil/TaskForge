import type { Socket } from 'socket.io';

import { z } from 'zod';

import * as workspaceRepository
    from '../modules/workspaces/workspace.repository.js';

import * as projectRepository
    from '../modules/projects/project.repository.js';

import {
    hasPermission
} from '../modules/workspaces/workspace.permissions.js';

import {
    workspaceRoom,
    projectRoom,
    isContextRoom
} from './rooms.js';


const contextSchema = z.union([

    z.object({
        workspaceId: z.null()
    }).strict(),

    z.object({
        workspaceId: z.string().uuid(),
        projectId: z.string().uuid().optional()
    }).strict()

]);


type RoomResponse =
    | {
        success: true;
        rooms: string[];
    }
    | {
        success: false;
        code: string;
    };


type Acknowledge = (
    response: RoomResponse
) => void;


export const registerRoomHandlers = (
    socket: Socket
) => {

    let revision = 0;

    let pendingRequests = 0;

    const MAX_PENDING_REQUESTS = 4;


    const leaveContextRooms = () => {

        for (const room of socket.rooms) {

            if (isContextRoom(room)) {

                void socket.leave(room);
            }
        }
    };


    socket.on('disconnect', () => {

        revision++;
    });


    socket.on(
        'rooms:set-context',

        async (
            payload: unknown,
            acknowledge?: Acknowledge
        ) => {

            if (typeof acknowledge !== 'function') {

                return;
            }

            const requestRevision = ++revision;

            leaveContextRooms();

            const isCurrent = () => (

                socket.connected &&
                requestRevision === revision &&
                Date.now() < socket.data.expiresAt

            );

            const parsed =
                contextSchema.safeParse(payload);

            if (!parsed.success) {

                acknowledge({
                    success: false,
                    code: 'INVALID_PAYLOAD'
                });

                return;
            }

            if (!isCurrent()) {

                acknowledge({
                    success: false,
                    code: 'ACCESS_TOKEN_EXPIRED'
                });

                return;
            }

            const { workspaceId } = parsed.data;

            // Leaving all workspace/project rooms

            if (workspaceId === null) {

                acknowledge({
                    success: true,
                    rooms: []
                });

                console.log(
                    `[Rooms] Context cleared: ${socket.id}`
                );

                return;
            }

            const { projectId } = parsed.data;

            if (
                pendingRequests >= MAX_PENDING_REQUESTS
            ) {

                acknowledge({
                    success: false,
                    code: 'TOO_MANY_REQUESTS'
                });

                return;
            }

            pendingRequests++;

            try {

                const result: RoomResponse =
                    await workspaceRepository
                        .withWorkspaceTransaction(

                            workspaceId,

                            async tx => {

                                const membership =
                                    await workspaceRepository
                                        .findMembership(
                                            workspaceId,
                                            socket.data.userId,
                                            tx
                                        );

                                if (!membership) {

                                    return {
                                        success: false,
                                        code: 'ACCESS_DENIED'
                                    };
                                }

                                const rooms = [
                                    workspaceRoom(workspaceId)
                                ];

                                if (projectId) {

                                    if (
                                        !hasPermission(
                                            membership.role,
                                            'PROJECT_VIEW'
                                        ) ||
                                        !hasPermission(
                                            membership.role,
                                            'TASK_VIEW'
                                        )
                                    ) {

                                        return {
                                            success: false,
                                            code: 'ACCESS_DENIED'
                                        };
                                    }

                                    const project =
                                        await projectRepository
                                            .findProjectById(
                                                workspaceId,
                                                projectId,
                                                tx
                                            );

                                    if (!project) {

                                        return {
                                            success: false,
                                            code: 'ACCESS_DENIED'
                                        };
                                    }

                                    rooms.push(
                                        projectRoom(
                                            workspaceId,
                                            projectId
                                        )
                                    );
                                }

                                if (!isCurrent()) {

                                    return {
                                        success: false,
                                        code: 'SUPERSEDED'
                                    };
                                }

                                await socket.join(rooms);

                                return {
                                    success: true,
                                    rooms
                                };
                            }
                        );

                if (!isCurrent()) {

                    return;
                }

                acknowledge(result);

                if (result.success) {

                    console.log(
                        `[Rooms] ${socket.id} joined:`,
                        result.rooms
                    );

                } else {

                    console.log(
                        `[Rooms] Subscription rejected: ${result.code}`
                    );
                }

            } catch (error) {

                if (!isCurrent()) return;

                leaveContextRooms();

                console.error(
                    '[Rooms] Subscription failed:',
                    error instanceof Error
                        ? error.message
                        : 'Unknown error'
                );

                acknowledge({
                    success: false,
                    code: 'SUBSCRIPTION_FAILED'
                });

            } finally {

                pendingRequests--;
            }
        }
    );
};