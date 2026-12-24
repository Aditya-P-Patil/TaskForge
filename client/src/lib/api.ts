import axios, {
    type InternalAxiosRequestConfig
} from 'axios';

import { store } from '../store/store';

import {
    setCredentials,
    clearCredentials
} from '../features/auth/authSlice';

import type {
    AuthResponse
} from '../types/auth.types';

interface RetryConfig extends InternalAxiosRequestConfig {

    _retry?: boolean;

    _authUserId?: string | null;

    _authSessionGeneration?: number;
}

const config = {
    baseURL: import.meta.env.VITE_API_URL,
    timeout: 10000,
    withCredentials: true,

    headers: {
        'Content-Type': 'application/json'
    }
};

const api = axios.create(config);

const refreshApi = axios.create(config);

let refreshPromise: Promise<string> | null = null;

let refreshOwner:
    ReturnType<typeof store.getState>['auth'] | null = null;


export const refreshAccessToken = (): Promise<string> => {

    const authAtStart = store.getState().auth;

    if (refreshPromise) {

        if (refreshOwner !== authAtStart) {

            return Promise.reject(
                new Error('AUTH_STATE_CHANGED')
            );
        }

        return refreshPromise;
    }

    refreshOwner = authAtStart;

    refreshPromise = refreshApi
        .post<AuthResponse>('/auth/refresh')

        .then(response => {

            if (store.getState().auth !== authAtStart) {

                throw new Error('AUTH_STATE_CHANGED');
            }

            const data = response.data.data;

            if (
                authAtStart.user &&
                data.user.id !== authAtStart.user.id
            ) {

                store.dispatch(clearCredentials());

                throw new Error('AUTH_USER_CHANGED');
            }

            store.dispatch(setCredentials(data));

            return data.accessToken;
        })

        .catch(error => {

            if (
                store.getState().auth === authAtStart &&
                axios.isAxiosError(error) &&
                error.response?.status === 401
            ) {

                store.dispatch(clearCredentials());
            }

            throw error;
        })

        .finally(() => {

            refreshPromise = null;
            refreshOwner = null;
        });

    return refreshPromise;
};

api.interceptors.request.use(
    config => {

        const request = config as RetryConfig;

        const auth = store.getState().auth;

        const currentUserId = auth.user?.id ?? null;

        if (
            request._authUserId !== undefined &&

            request._authUserId !== currentUserId
        ) {
            throw new Error('AUTH_USER_CHANGED');
        }

        if (
            request._authSessionGeneration !== undefined &&

            request._authSessionGeneration !==
            auth.sessionGeneration
        ) {
            throw new Error('AUTH_SESSION_CHANGED');
        }

        request._authUserId = currentUserId;

        request._authSessionGeneration =
            auth.sessionGeneration;

        if (auth.accessToken) {

            config.headers.set(
                'Authorization',
                `Bearer ${auth.accessToken}`
            );

        } else {

            config.headers.delete('Authorization');
        }

        return config;
    },

    error => {
        throw error;
    },

    {
        synchronous: true
    }
);

const excludedRoutes = [
    '/auth/login',
    '/auth/register',
    '/auth/refresh',
    '/auth/logout'
];

api.interceptors.response.use(

    response => response,

    async error => {

        const originalRequest =
            error.config as RetryConfig | undefined;

        if (
            !originalRequest ||
            error.response?.status !== 401 ||
            originalRequest._retry ||
            excludedRoutes.includes(originalRequest.url ?? '')
        ) {
            return Promise.reject(error);
        }

        if (

            originalRequest._authUserId !==

            (store.getState().auth.user?.id ?? null)

        ) {

            return Promise.reject(
                new Error('AUTH_USER_CHANGED')
            );
        }

        if (
            originalRequest._authSessionGeneration !==
            store.getState().auth.sessionGeneration
        ) {
            return Promise.reject(
                new Error('AUTH_SESSION_CHANGED')
            );
        }

        originalRequest._retry = true;

        const currentToken =
            store.getState().auth.accessToken;

        if (!currentToken) {
            return Promise.reject(error);
        }

        const previousAuthorization =
            originalRequest.headers.get('Authorization');

        if (
            previousAuthorization &&
            previousAuthorization !== `Bearer ${currentToken}`
        ) {
            originalRequest.headers.set(
                'Authorization',
                `Bearer ${currentToken}`
            );

            return api(originalRequest);
        }

        try {
            const token = await refreshAccessToken();

            originalRequest.headers.set(
                'Authorization',
                `Bearer ${token}`
            );

            return api(originalRequest);

        } catch (refreshError) {
            return Promise.reject(refreshError);
        }
    }
);

export default api;