import { useEffect } from 'react';

import axios from 'axios';

import { socket } from '../lib/socket';

import {
    refreshAccessToken
} from '../lib/api';

import {
    setConnectionStatus
} from '../lib/realtimeStatus';

import { store } from '../store/store';

import { useAppSelector } from './useRedux';


const MAX_REFRESH_ATTEMPTS = 3;


const isRetryableRefreshError = (
    error: unknown
): boolean => {

    if (
        !axios.isAxiosError(error) ||
        axios.isCancel(error)
    ) {
        return false;
    }

    const responseStatus =
        error.response?.status;

    return (
        responseStatus === undefined ||
        responseStatus >= 500
    );
};


export const useSocketConnection = () => {

    const accessToken = useAppSelector(
        state => state.auth.accessToken
    );

    const userId = useAppSelector(
        state => state.auth.user?.id
    );

    const isInitialized = useAppSelector(
        state => state.auth.isInitialized
    );


    useEffect(() => {

        if (
            !isInitialized ||
            !accessToken ||
            !userId
        ) {

            socket.disconnect();

            socket.auth = {};

            setConnectionStatus('idle');

            return;
        }

        let disposed = false;

        let isRefreshing = false;

        let needsRefresh = false;

        let refreshAttempts = 0;

        let retryTimer:
            ReturnType<typeof setTimeout> | undefined;


        const isCurrentAuth = () => {

            const currentAuth =
                store.getState().auth;

            return (
                !disposed &&
                currentAuth.user?.id === userId &&
                currentAuth.accessToken === accessToken
            );
        };


        const clearRetry = () => {

            if (retryTimer !== undefined) {

                clearTimeout(retryTimer);

                retryTimer = undefined;
            }
        };


        const recoverAuthentication = async () => {

            if (
                !isCurrentAuth() ||
                !needsRefresh ||
                isRefreshing ||
                retryTimer !== undefined
            ) {
                return;
            }

            if (!navigator.onLine) {

                setConnectionStatus('offline');

                return;
            }

            if (
                refreshAttempts >=
                    MAX_REFRESH_ATTEMPTS
            ) {

                needsRefresh = false;

                setConnectionStatus('unavailable');

                return;
            }

            isRefreshing = true;

            refreshAttempts++;

            setConnectionStatus('authenticating');


            try {

                console.log(
                    `[Socket.IO] Authentication attempt ${refreshAttempts}`
                );

                await refreshAccessToken();

                needsRefresh = false;

                // Redux receives the new access token.
                // This effect then reconnects automatically.

            } catch (error) {

                if (!isCurrentAuth()) {
                    return;
                }

                console.error(
                    '[Socket.IO] Authentication refresh failed',
                    error instanceof Error
                        ? error.message
                        : 'Unknown error'
                );

                if (
                    !isRetryableRefreshError(error) ||
                    refreshAttempts >= MAX_REFRESH_ATTEMPTS
                ) {

                    needsRefresh = false;

                    setConnectionStatus('unavailable');

                    return;
                }

                if (!navigator.onLine) {

                    setConnectionStatus('offline');

                    return;
                }

                const delay =
                    1000 * 2 ** (refreshAttempts - 1);

                setConnectionStatus('authenticating');

                console.log(
                    `[Socket.IO] Retrying authentication in ${delay}ms`
                );

                retryTimer = setTimeout(() => {

                    retryTimer = undefined;

                    void recoverAuthentication();

                }, delay);

            } finally {

                isRefreshing = false;
            }
        };


        const startAuthenticationRecovery = () => {

            if (
                !isCurrentAuth() ||
                needsRefresh
            ) {
                return;
            }

            needsRefresh = true;

            refreshAttempts = 0;

            setConnectionStatus('authenticating');

            // Prevent reconnecting with the expired token.
            socket.disconnect();

            void recoverAuthentication();
        };


        const handleConnect = () => {

            if (!isCurrentAuth()) return;

            clearRetry();

            needsRefresh = false;

            refreshAttempts = 0;

            setConnectionStatus('connected');

            console.log(
                '[Socket.IO] Connected:',
                socket.id
            );
        };


        const handleDisconnect = (
            reason: string
        ) => {

            if (!isCurrentAuth()) return;

            console.log(
                '[Socket.IO] Disconnected:',
                reason
            );

            if (!navigator.onLine) {

                setConnectionStatus('offline');

                return;
            }

            if (needsRefresh) {

                setConnectionStatus('authenticating');

                return;
            }

            setConnectionStatus(
                socket.active
                    ? 'reconnecting'
                    : 'unavailable'
            );
        };


        const handleConnectError = (
            error: Error
        ) => {

            if (!isCurrentAuth()) return;

            console.error(
                '[Socket.IO] Connection failed:',
                error.message
            );

            if (
                error.message === 'ACCESS_TOKEN_EXPIRED'
            ) {

                startAuthenticationRecovery();

                return;
            }

            if (!navigator.onLine) {

                setConnectionStatus('offline');

                return;
            }

            setConnectionStatus(
                socket.active
                    ? 'reconnecting'
                    : 'unavailable'
            );
        };


        const handleTokenExpired = () => {

            startAuthenticationRecovery();
        };


        const handleOffline = () => {

            if (!isCurrentAuth()) return;

            clearRetry();

            setConnectionStatus('offline');
        };


        const handleOnline = () => {

            if (!isCurrentAuth()) return;

            if (needsRefresh) {

                setConnectionStatus('authenticating');

                void recoverAuthentication();

                return;
            }

            if (socket.connected) {

                setConnectionStatus('connected');

                return;
            }

            setConnectionStatus(
                socket.active
                    ? 'reconnecting'
                    : 'unavailable'
            );
        };


        socket.on('connect', handleConnect);

        socket.on(
            'disconnect',
            handleDisconnect
        );

        socket.on(
            'connect_error',
            handleConnectError
        );

        socket.on(
            'auth:expired',
            handleTokenExpired
        );


        window.addEventListener(
            'online',
            handleOnline
        );

        window.addEventListener(
            'offline',
            handleOffline
        );


        socket.auth = {

            token: accessToken
        };

        setConnectionStatus(
            navigator.onLine
                ? 'connecting'
                : 'offline'
        );

        socket.connect();


        return () => {

            disposed = true;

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
                'connect_error',
                handleConnectError
            );

            socket.off(
                'auth:expired',
                handleTokenExpired
            );

            window.removeEventListener(
                'online',
                handleOnline
            );

            window.removeEventListener(
                'offline',
                handleOffline
            );

            socket.disconnect();

            socket.auth = {};

            setConnectionStatus('idle');
        };

    }, [
        accessToken,
        userId,
        isInitialized
    ]);
};