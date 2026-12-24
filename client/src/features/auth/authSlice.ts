import {
    createSlice,
    type PayloadAction
} from '@reduxjs/toolkit';

import type {
    User,
    AuthData
} from '../../types/auth.types';

interface AuthState {
    user: User | null;
    accessToken: string | null;
    isInitialized: boolean;
    sessionGeneration: number;
}

const initialState: AuthState = {
    user: null,
    accessToken: null,
    isInitialized: false,
    sessionGeneration: 0
};

const authSlice = createSlice({
    name: 'auth',
    initialState,

    reducers: {
        setCredentials: (
            state,
            action: PayloadAction<AuthData>
        ) => {
            if (state.user?.id !== action.payload.user.id) {
                state.sessionGeneration++;
            }

            state.user = action.payload.user;

            state.accessToken =
                action.payload.accessToken;

            state.isInitialized = true;
        },

        clearCredentials: (state) => {
            state.sessionGeneration++;

            state.user = null;
            state.accessToken = null;
            state.isInitialized = true;
        },

        setInitialized: (
            state,
            action: PayloadAction<boolean>
        ) => {
            state.isInitialized = action.payload;
        }
    }
});

export const {
    setCredentials,
    clearCredentials,
    setInitialized
} = authSlice.actions;

export default authSlice.reducer;