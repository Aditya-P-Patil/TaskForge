import { useCallback } from 'react';

import {
    useAppDispatch,
    useAppSelector
} from './useRedux';

import { getWorkspaces }
    from '../services/workspace.service';

import {
    fetchWorkspacesStart,
    fetchWorkspacesSuccess,
    fetchWorkspacesFailure
} from '../features/workspaces/workspaceSlice';

import { getApiErrorMessage }
    from '../utils/apiError';

import { getSavedWorkspace }
    from '../utils/workspaceStorage';

export function useWorkspaces() {

    const dispatch = useAppDispatch();

    const userId = useAppSelector(
        state => state.auth.user?.id
    );

    const loadWorkspaces = useCallback(async () => {

        if (!userId) return;

        const requestId = crypto.randomUUID();

        const savedWorkspaceId =
            getSavedWorkspace(userId);

        dispatch(fetchWorkspacesStart(requestId));

        try {

            const response = await getWorkspaces();

            dispatch(fetchWorkspacesSuccess({
                requestId,
                workspaces: response.data.workspaces,
                savedWorkspaceId
            }));

        } catch (error) {

            dispatch(fetchWorkspacesFailure({
                requestId,
                error: getApiErrorMessage(error)
            }));
        }

    }, [dispatch, userId]);

    return { loadWorkspaces };
}