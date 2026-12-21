import axios from 'axios';
import type { ApiError } from '../types/auth.types';

export const getApiErrorMessage = (
    error: unknown
): string => {

    if (axios.isAxiosError<ApiError>(error)) {
        return error.response?.data?.message
            || 'Unable to connect to the server';
    }

    if (error instanceof Error) {
        return error.message;
    }

    return 'Something went wrong';
};