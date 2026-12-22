import {
    createSlice,
    type PayloadAction
} from '@reduxjs/toolkit';

import type {
    Workspace
} from '../../types/workspace.types';

import {
    clearCredentials,
    setCredentials
} from '../auth/authSlice';

interface WorkspaceState {
    workspaces: Workspace[];
    activeWorkspaceId: string | null;
    isLoading: boolean;
    error: string | null;
    userId: string | null;
    requestId: string | null;
    isLoaded: boolean;
}

const initialState: WorkspaceState = {
    workspaces: [],
    activeWorkspaceId: null,
    isLoading: false,
    error: null,
    userId: null,
    requestId: null,
    isLoaded: false
};

const workspaceSlice = createSlice({

    name: 'workspaces',

    initialState,

    reducers: {

        fetchWorkspacesStart: (
            state,
            action: PayloadAction<string>
        ) => {
            state.isLoading = true;
            state.error = null;
            state.requestId = action.payload;
        },

        fetchWorkspacesSuccess: (
            state,
            action: PayloadAction<{
                requestId: string;
                workspaces: Workspace[];
                savedWorkspaceId: string | null;
            }>
        ) => {

            if (state.requestId !== action.payload.requestId)
                return;

            state.workspaces = action.payload.workspaces;
            state.isLoading = false;
            state.isLoaded = true;
            state.requestId = null;

            const preferredId =
                state.activeWorkspaceId ??
                action.payload.savedWorkspaceId;

            const exists = state.workspaces.some(
                workspace => workspace.id === preferredId
            );

            state.activeWorkspaceId = exists
                ? preferredId
                : state.workspaces[0]?.id ?? null;
        },

        fetchWorkspacesFailure: (
            state,
            action: PayloadAction<{
                requestId: string;
                error: string;
            }>
        ) => {

            if (state.requestId !== action.payload.requestId)
                return;

            state.isLoading = false;
            state.error = action.payload.error;
            state.requestId = null;
        },

        addWorkspace: (
            state,
            action: PayloadAction<{
                userId: string;
                workspace: Workspace;
            }>
        ) => {

            if (state.userId !== action.payload.userId)
                return;

            const workspace = action.payload.workspace;

            state.workspaces = [
                workspace,
                ...state.workspaces.filter(
                    item => item.id !== workspace.id
                )
            ];

            state.activeWorkspaceId = workspace.id;
            state.requestId = null;
            state.isLoading = false;
            state.error = null;
        },

        updateWorkspaceInState: (
            state,
            action: PayloadAction<{
                userId: string;
                workspace: Workspace;
            }>
        ) => {

            if (state.userId !== action.payload.userId)
                return;

            const workspace = action.payload.workspace;

            const index = state.workspaces.findIndex(
                item => item.id === workspace.id
            );

            if (index !== -1) {
                state.workspaces[index] = {
                    ...state.workspaces[index],
                    ...workspace
                };
            }

            state.requestId = null;
            state.isLoading = false;
        },

        removeWorkspaceFromState: (
            state,
            action: PayloadAction<{
                userId: string;
                workspaceId: string;
            }>
        ) => {

            if (state.userId !== action.payload.userId)
                return;

            state.workspaces = state.workspaces.filter(
                item => item.id !== action.payload.workspaceId
            );

            if (
                state.activeWorkspaceId ===
                action.payload.workspaceId
            ) {
                state.activeWorkspaceId =
                    state.workspaces[0]?.id ?? null;
            }

            state.requestId = null;
            state.isLoading = false;
        },

        setActiveWorkspace: (
            state,
            action: PayloadAction<string>
        ) => {

            const exists = state.workspaces.some(
                workspace => workspace.id === action.payload
            );

            if (exists) {
                state.activeWorkspaceId = action.payload;
            }
        }
    },

    extraReducers: builder => {

        builder.addCase(
            clearCredentials,
            () => initialState
        );

        builder.addCase(
            setCredentials,
            (state, action) => {

                const userId = action.payload.user.id;

                if (state.userId !== userId) {
                    return {
                        ...initialState,
                        userId
                    };
                }
            }
        );
    }
});

export const {
    fetchWorkspacesStart,
    fetchWorkspacesSuccess,
    fetchWorkspacesFailure,
    addWorkspace,
    updateWorkspaceInState,
    removeWorkspaceFromState,
    setActiveWorkspace
} = workspaceSlice.actions;

export default workspaceSlice.reducer;