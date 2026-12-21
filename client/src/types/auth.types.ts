export interface User {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
    createdAt: string;
}

export interface RegisterInput {
    name: string;
    email: string;
    password: string;
}

export interface LoginInput {
    email: string;
    password: string;
}

export interface AuthData {
    user: User;
    accessToken: string;
}

export interface AuthResponse {
    success: boolean;
    message: string;
    data: AuthData;
}

export interface RegisterResponse {
    success: boolean;
    message: string;
    data: {
        user: User;
    };
}

export interface CurrentUserResponse {
    success: boolean;
    data: {
        user: User;
    };
}

export interface LogoutResponse {
    success: boolean;
    message: string;
}

export interface ApiError {
    success: false;
    message: string;
    code: string;
    details?: {
        field: string;
        message: string;
    }[];
}