import { useNavigate } from 'react-router-dom';

import {
    useAppDispatch,
    useAppSelector
} from '../../hooks/useRedux';

import {
    setActiveWorkspace
} from '../../features/workspaces/workspaceSlice';

import WorkspaceRoleBadge from './WorkspaceRoleBadge';

interface Props {
    onSelect?: () => void;
}

export default function WorkspaceSwitcher({
    onSelect
}: Props) {

    const dispatch = useAppDispatch();
    const navigate = useNavigate();

    const {
        workspaces,
        activeWorkspaceId,
        isLoading
    } = useAppSelector(state => state.workspaces);

    const activeWorkspace = workspaces.find(
        workspace => workspace.id === activeWorkspaceId
    );

    const handleSwitch = (workspaceId: string) => {

        if (!workspaceId) return;

        dispatch(setActiveWorkspace(workspaceId));

        navigate(`/workspaces/${workspaceId}`);

        onSelect?.();
    };

    return (
        <div className="mx-4 mb-3 space-y-2">

            <label
                htmlFor="workspace-switcher"
                className="px-1 text-xs font-semibold
                           tracking-wider text-slate-500"
            >
                ACTIVE WORKSPACE
            </label>

            <select
                id="workspace-switcher"
                value={activeWorkspaceId ?? ''}
                disabled={workspaces.length === 0}
                onChange={event =>
                    handleSwitch(event.target.value)
                }
                className="w-full cursor-pointer truncate
                           rounded-lg border border-slate-700
                           bg-slate-800 px-3 py-3 text-sm
                           outline-none focus:border-indigo-500
                           disabled:cursor-not-allowed
                           disabled:opacity-60"
            >

                <option value="" disabled>
                    {isLoading
                        ? 'Loading workspaces...'
                        : 'No workspace selected'}
                </option>

                {workspaces.map(workspace => (

                    <option
                        key={workspace.id}
                        value={workspace.id}
                    >
                        {workspace.name}
                    </option>

                ))}

            </select>

            {activeWorkspace && (
                <div className="px-1">
                    <WorkspaceRoleBadge
                        role={activeWorkspace.role}
                    />
                </div>
            )}

        </div>
    );
}