import { Server } from 'socket.io';

import jwt from 'jsonwebtoken';

import type {
    Server as HttpServer
} from 'node:http';

import { env } from '../config/env.js';

import {
    verifyAccessTokenClaims
} from '../utils/token.js';

import {
    registerRoomHandlers
} from './room.handlers.js';

import {
    registerChatTypingHandlers
} from './chatTyping.handlers.js';

import {
    initializeTaskEvents
} from './task.events.js';

import {
    initializeWorkspaceEvents
} from './workspace.events.js';

import {
    initializeChatEvents
} from './chat.events.js';

import { userRoom } from './rooms.js';

export const createSocketServer = (
    httpServer: HttpServer
) => {

    const io = new Server(httpServer, {

        cors: {
            origin: env.CLIENT_URL,
            credentials: true
        },

        allowRequest: (request, callback) => {

            const origin = request.headers.origin;

            callback(
                null,
                origin === undefined ||
                origin === new URL(env.CLIENT_URL).origin
            );
        },

        serveClient: false

    });

    // Authenticate incoming connections

    io.use((socket, next) => {

        const token = socket.handshake.auth?.token;

        if (
            typeof token !== 'string' ||
            !token
        ) {

            return next(
                new Error('UNAUTHORIZED')
            );
        }

        try {

            const claims =
                verifyAccessTokenClaims(token);

            socket.data.userId = claims.userId;
            socket.data.expiresAt = claims.expiresAt;

            next();

        } catch (error) {

            if (error instanceof jwt.TokenExpiredError) {

                return next(
                    new Error('ACCESS_TOKEN_EXPIRED')
                );
            }

            next(
                new Error('INVALID_ACCESS_TOKEN')
            );
        }
    });

    // Handle authenticated connections

    io.on('connection', socket => {

        console.log(
            `[Socket.IO] Connected: ${socket.id}`
        );

        void socket.join(
            userRoom(socket.data.userId)
        );

        registerRoomHandlers(socket);

        registerChatTypingHandlers(io, socket);

        let expiryTimer:
            ReturnType<typeof setTimeout> | undefined;

        const enforceTokenExpiry = () => {

            if (!socket.connected) return;

            const remainingTime =
                socket.data.expiresAt - Date.now();

            if (remainingTime <= 0) {

                console.log(
                    `[Socket.IO] Token expired: ${socket.id}`
                );

                socket.emit('auth:expired');

                socket.disconnect();

                return;
            }

            expiryTimer = setTimeout(
                enforceTokenExpiry,
                Math.min(
                    remainingTime,
                    2147483647
                )
            );
        };

        socket.once('disconnect', reason => {

            if (expiryTimer !== undefined) {

                clearTimeout(expiryTimer);
            }

            console.log(
                `[Socket.IO] Disconnected: ${socket.id} (${reason})`
            );
        });

        enforceTokenExpiry();
    });

    initializeTaskEvents(io);

    initializeWorkspaceEvents(io);

    initializeChatEvents(io);

    return io;
};