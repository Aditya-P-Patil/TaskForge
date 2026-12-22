import { useState } from 'react';

import { useNavigate } from 'react-router-dom';

import {
    Plus,
    Users,
    LoaderCircle,
    RefreshCw
} from 'lucide-react';

import Button from '../../components/ui/Button';

import WorkspaceCard
    from '../../components/workspaces/WorkspaceCard';

import CreateWorkspaceModal
    from '../../components/workspaces/CreateWorkspaceModal';

import {
    useAppDispatch,
    useAppSelector
} from '../../hooks/useRedux';

import { useWorkspaces }
    from '../../hooks/useWorkspaces';

import {
    setActiveWorkspace
} from '../../features/workspaces/workspaceSlice';

export default function WorkspacesPage() {

    const dispatch = useAppDispatch();

    const navigate = useNavigate();

    const {
        workspaces,
        activeWorkspaceId,
        isLoading,
        error
    } = useAppSelector(state => state.workspaces);

    const { loadWorkspaces } = useWorkspaces();

    const [showModal, setShowModal] = useState(false);

    return (
        <div className="mx-auto max-w-7xl">

            <div className="flex flex-wrap items-center
                            justify-between gap-4">

                <div>

                    <p className="text-sm text-indigo-400">
                        WORKSPACE MANAGEMENT
                    </p>

                    <h1 className="mt-2 text-3xl font-bold">
                        My Workspaces
                    </h1>

                    <p className="mt-2 text-slate-400">
                        Manage your teams and collaborate.
                    </p>

                </div>

                <div className="flex flex-wrap gap-2">

                    <Button
                        variant="secondary"
                        disabled={isLoading}
                        onClick={loadWorkspaces}
                        aria-label="Refresh workspaces"
                    >
                        <RefreshCw
                            size={17}
                            className={
                                isLoading ? 'animate-spin' : ''
                            }
                        />
                    </Button>

                    <Button
                        onClick={() => setShowModal(true)}
                    >
                        <Plus size={18} />
                        Create workspace
                    </Button>

                </div>

            </div>

            {error && (
                <div
                    role="alert"
                    className="mt-6 flex flex-wrap items-center
                               justify-between gap-3 rounded-lg
                               border border-red-500/20
                               bg-red-500/10 p-4 text-red-400"
                >
                    <p>{error}</p>

                    <Button
                        variant="secondary"
                        onClick={loadWorkspaces}
                    >
                        Retry
                    </Button>
                </div>
            )}

            {isLoading && workspaces.length === 0 && (

                <div className="flex items-center justify-center
                                gap-3 py-24 text-slate-400">

                    <LoaderCircle
                        size={24}
                        className="animate-spin"
                    />

                    Loading workspaces...

                </div>
            )}

            {!isLoading && !error &&
                workspaces.length === 0 && (

                    <section className="mt-8 rounded-xl border
                                    border-slate-800
                                    bg-slate-900 px-6 py-20
                                    text-center">

                        <Users
                            size={45}
                            className="mx-auto text-indigo-400"
                        />

                        <h2 className="mt-5 text-xl font-semibold">
                            No workspaces yet
                        </h2>

                        <p className="mt-2 text-sm text-slate-400">
                            Create your first workspace to get started.
                        </p>

                        <Button
                            className="mx-auto mt-6"
                            onClick={() => setShowModal(true)}
                        >
                            <Plus size={18} />
                            Create workspace
                        </Button>

                    </section>
                )}

            {workspaces.length > 0 && (

                <div className="mt-8">

                    <p className="mb-4 text-sm text-slate-400">
                        {workspaces.length}
                        {workspaces.length === 1
                            ? ' workspace'
                            : ' workspaces'}
                    </p>

                    <div className="grid grid-cols-1 gap-4
                                    md:grid-cols-2 xl:grid-cols-3">

                        {workspaces.map(workspace => (

                            <WorkspaceCard
                                key={workspace.id}
                                workspace={workspace}
                                isActive={
                                    activeWorkspaceId === workspace.id
                                }
                                onSelect={() => {

                                    dispatch(
                                        setActiveWorkspace(workspace.id)
                                    );

                                    navigate(`/workspaces/${workspace.id}`);
                                }}
                            />

                        ))}

                    </div>

                </div>
            )}

            {showModal && (
                <CreateWorkspaceModal
                    onClose={() => setShowModal(false)}
                />
            )}

        </div>
    );
}