import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import CreateWorkspaceModal
    from '../components/workspaces/CreateWorkspaceModal';

import {
    Users,
    FolderKanban,
    ListTodo,
    CircleCheck,
    FolderPlus,
    ArrowRight
} from 'lucide-react';

import { useAppSelector } from '../hooks/useRedux';

import Button from '../components/ui/Button';

const stats = [
    {
        label: 'Workspaces',
        icon: Users,
        color: 'text-indigo-400 bg-indigo-500/10'
    },
    {
        label: 'Active projects',
        icon: FolderKanban,
        color: 'text-blue-400 bg-blue-500/10'
    },
    {
        label: 'Pending tasks',
        icon: ListTodo,
        color: 'text-amber-400 bg-amber-500/10'
    },
    {
        label: 'Completed tasks',
        icon: CircleCheck,
        color: 'text-green-400 bg-green-500/10'
    }
];

export default function DashboardPage() {

    const user = useAppSelector(
        state => state.auth.user
    );

    const {
        workspaces,
        isLoading,
        error
    } = useAppSelector(state => state.workspaces);

    const navigate = useNavigate();

    const [showModal, setShowModal] = useState(false);

    const firstName = user?.name.trim().split(/\s+/)[0];

    return (
        <div className="mx-auto max-w-7xl">

            <div>

                <p className="text-sm text-indigo-400">
                    YOUR OVERVIEW
                </p>

                <h1 className="mt-2 text-3xl
                               font-bold tracking-tight">
                    Welcome, {firstName || 'there'}!
                </h1>

                <p className="mt-2 text-slate-400">
                    Here's what's happening with your projects.
                </p>

            </div>

            <div className="mt-8 grid grid-cols-1
                            gap-4 sm:grid-cols-2
                            xl:grid-cols-4">

                {stats.map(stat => (

                    <div
                        key={stat.label}
                        className="rounded-xl border
                                   border-slate-800
                                   bg-slate-900 p-5"
                    >

                        <div className={`
                            inline-flex rounded-lg p-3
                            ${stat.color}
                        `}>
                            <stat.icon size={22} />
                        </div>

                        <p className="mt-4 text-sm
                                      text-slate-400">
                            {stat.label}
                        </p>

                        <h2 className="mt-1 text-3xl font-bold">

                            {stat.label === 'Workspaces'
                                ? isLoading
                                    ? '...'
                                    : error
                                        ? '—'
                                        : workspaces.length
                                : '—'}

                        </h2>

                        <p className="mt-2 text-xs text-slate-500">

                            {stat.label === 'Workspaces'
                                ? error
                                    ? 'Unable to load workspaces'
                                    : 'Your joined workspaces'
                                : 'Coming soon'}

                        </p>

                    </div>

                ))}

            </div>

            <section className="mt-8 rounded-xl
                                border border-slate-800
                                bg-slate-900 px-6 py-16
                                text-center">

                <div className="mx-auto flex h-16 w-16
                                items-center justify-center
                                rounded-2xl bg-indigo-500/10
                                text-indigo-400">

                    <FolderPlus size={32} />

                </div>

                <h2 className="mt-5 text-xl font-semibold">

                    {workspaces.length === 0
                        ? 'Create your first workspace'
                        : 'Manage your workspaces'}

                </h2>

                <p className="mx-auto mt-2 max-w-md
                              text-sm text-slate-400">

                    Bring your team, projects and tasks together
                    in one organized workspace.

                </p>

                <div className="mt-6 flex flex-wrap
                justify-center gap-3">

                    <Button
                        onClick={() => setShowModal(true)}
                    >
                        Create workspace
                        <ArrowRight size={17} />
                    </Button>

                    {workspaces.length > 0 && (
                        <Button
                            variant="secondary"
                            onClick={() => navigate('/workspaces')}
                        >
                            View workspaces
                        </Button>
                    )}

                </div>

            </section>
            
            {showModal && (
                <CreateWorkspaceModal
                    onClose={() => setShowModal(false)}
                />
            )}

        </div>
    );
}