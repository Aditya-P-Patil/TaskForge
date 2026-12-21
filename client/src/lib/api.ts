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

export const refreshAccessToken = (): Promise<string> => {

    if (!refreshPromise) {

        refreshPromise = refreshApi
            .post<AuthResponse>('/auth/refresh')

            .then(response => {
                const data = response.data.data;

                store.dispatch(setCredentials(data));

                return data.accessToken;
            })

            .catch(error => {
                if (
                    axios.isAxiosError(error) &&
                    error.response?.status === 401
                ) {
                    store.dispatch(clearCredentials());
                }

                throw error;
            })

            .finally(() => {
                refreshPromise = null;
            });
    }

    return refreshPromise;
};

api.interceptors.request.use(config => {

    const token = store.getState().auth.accessToken;

    if (token) {
        config.headers.set(
            'Authorization',
            `Bearer ${token}`
        );
    }

    return config;
});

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