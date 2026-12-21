import api from '../lib/api';

import type {
    RegisterInput,
    LoginInput,
    AuthResponse,
    RegisterResponse,
    CurrentUserResponse,
    LogoutResponse
} from '../types/auth.types';

export const register = async (
    input: RegisterInput
): Promise<RegisterResponse> => {

    const response =
        await api.post<RegisterResponse>(
            '/auth/register',
            input
        );

    return response.data;
};

export const login = async (
    input: LoginInput
): Promise<AuthResponse> => {

    const response =
        await api.post<AuthResponse>(
            '/auth/login',
            input
        );

    return response.data;
};

export const refresh = async (
): Promise<AuthResponse> => {

    const response =
        await api.post<AuthResponse>(
            '/auth/refresh'
        );

    return response.data;
};

export const logout = async (
): Promise<LogoutResponse> => {

    const response =
        await api.post<LogoutResponse>(
            '/auth/logout'
        );

    return response.data;
};

export const logoutAll = async (
): Promise<LogoutResponse> => {

    const response =
        await api.post<LogoutResponse>(
            '/auth/logout-all'
        );

    return response.data;
};

export const getCurrentUser = async (
): Promise<CurrentUserResponse> => {

    const response =
        await api.get<CurrentUserResponse>(
            '/auth/me'
        );

    return response.data;
};