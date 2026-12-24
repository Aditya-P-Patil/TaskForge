import { io } from 'socket.io-client';

const apiUrl = new URL(
    import.meta.env.VITE_API_URL ?? '/api',
    window.location.origin
);

const socketUrl =
    import.meta.env.VITE_SOCKET_URL ||
    apiUrl.origin;

export const socket = io(socketUrl, {

    autoConnect: false,

    reconnection: true,

    reconnectionDelay: 1000,

    reconnectionDelayMax: 5000,

    timeout: 10000

});