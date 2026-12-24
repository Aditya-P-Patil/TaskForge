import { useState, useEffect } from 'react';
import {
    NavLink,
    Outlet,
    useLocation
} from 'react-router-dom';

import {
    LayoutDashboard,
    Users,
    FolderKanban,
    ListTodo,
    MessageSquare,
    Bell,
    Settings,
    LogOut,
    Menu,
    X
} from 'lucide-react';

import toast from 'react-hot-toast';

import Logo from '../components/ui/Logo';
import Button from '../components/ui/Button';

import RealtimeConnectionStatus
    from '../components/ui/RealtimeConnectionStatus';

import {
    useAppDispatch,
    useAppSelector
} from '../hooks/useRedux';

import { logout } from '../services/auth.service';

import {
    clearCredentials
} from '../features/auth/authSlice';

import { getApiErrorMessage } from '../utils/apiError';

import { useWorkspaces } from '../hooks/useWorkspaces';

import WorkspaceSwitcher
    from '../components/workspaces/WorkspaceSwitcher';

import { saveActiveWorkspace }
    from '../utils/workspaceStorage';

const upcomingNavigation = [
    { icon: MessageSquare, label: 'Messages' },
    { icon: Settings, label: 'Settings' }
];

interface Props {

    workspaceAccessRevision: number;
}


export default function DashboardLayout({

    workspaceAccessRevision

}: Props) {

    const user = useAppSelector(
        state => state.auth.user
    );

    const dispatch = useAppDispatch();

    const location = useLocation();

    const { loadWorkspaces } = useWorkspaces();

    const userId = user?.id;

    useEffect(() => {

        if (userId) {
            void loadWorkspaces();
        }

    }, [userId, loadWorkspaces]);

    const {
        activeWorkspaceId,
        isLoaded
    } = useAppSelector(state => state.workspaces);

    useEffect(() => {

        if (userId && isLoaded) {

            saveActiveWorkspace(
                userId,
                activeWorkspaceId
            );
        }

    }, [userId, activeWorkspaceId, isLoaded]);

    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    const initials = user?.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(word => word[0])
        .join('')
        .toUpperCase() || 'U';

    const handleLogout = async () => {

        if (loggingOut) return;

        setLoggingOut(true);

        try {

            await logout();

            dispatch(clearCredentials());

            toast.success('Logged out successfully');

        } catch (error) {

            toast.error(getApiErrorMessage(error));

        } finally {

            setLoggingOut(false);

        }
    };

    return (
        <div className="min-h-screen bg-slate-950
                        text-slate-100">

            {sidebarOpen && (
                <button
                    aria-label="Close navigation"
                    onClick={() => setSidebarOpen(false)}
                    className="fixed inset-0 z-30
                               bg-black/60 lg:hidden"
                />
            )}

            <aside className={`
                fixed inset-y-0 left-0 z-40
                flex w-64 flex-col
                border-r border-slate-800
                bg-slate-900 transition-transform
                lg:translate-x-0
                ${sidebarOpen
                    ? 'translate-x-0'
                    : '-translate-x-full'}
            `}>

                <div className="flex items-center
                                justify-between p-5">

                    <Logo />

                    <button
                        onClick={() => setSidebarOpen(false)}
                        aria-label="Close sidebar"
                        className="lg:hidden text-slate-400"
                    >
                        <X size={20} />
                    </button>

                </div>

                <WorkspaceSwitcher
                    onSelect={() => setSidebarOpen(false)}
                />

                <nav className="min-h-0 flex-1 space-y-2
                overflow-y-auto p-4">

                    <p className="mb-3 px-3 text-xs
                                  font-semibold tracking-wider
                                  text-slate-500">
                        WORKSPACE
                    </p>

                    <NavLink
                        to="/dashboard"
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) => `
                            flex items-center gap-3
                            rounded-lg px-3 py-3 text-sm
                            ${isActive
                                ? 'bg-indigo-500/10 text-indigo-400'
                                : 'text-slate-400 hover:bg-slate-800'}
                        `}
                    >
                        <LayoutDashboard size={19} />
                        Dashboard
                    </NavLink>

                    <NavLink
                        to="/workspaces"
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) => `
        flex items-center gap-3
        rounded-lg px-3 py-3 text-sm
        ${isActive
                                ? 'bg-indigo-500/10 text-indigo-400'
                                : 'text-slate-400 hover:bg-slate-800'}
    `}
                    >
                        <Users size={19} />
                        Workspaces
                    </NavLink>

                    {activeWorkspaceId ? (

                        <NavLink
                            to={`/workspaces/${activeWorkspaceId}?tab=projects`}
                            onClick={() => setSidebarOpen(false)}
                            className={`
            flex items-center gap-3
            rounded-lg px-3 py-3 text-sm

            ${location.pathname.startsWith(
                                `/workspaces/${activeWorkspaceId}/projects/`
                            ) ||
                                    (
                                        location.pathname ===
                                        `/workspaces/${activeWorkspaceId}` &&
                                        new URLSearchParams(
                                            location.search
                                        ).get('tab') === 'projects'
                                    )

                                    ? 'bg-indigo-500/10 text-indigo-400'

                                    : 'text-slate-400 hover:bg-slate-800'
                                }
        `}
                        >

                            <FolderKanban size={19} />

                            Projects

                        </NavLink>

                    ) : (

                        <button
                            disabled
                            className="flex w-full items-center
                   gap-3 rounded-lg px-3 py-3
                   text-sm text-slate-500
                   cursor-not-allowed"
                        >

                            <FolderKanban size={19} />

                            Projects

                        </button>

                    )}

                    <NavLink
                        to="/my-tasks"
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) => `
        flex items-center gap-3
        rounded-lg px-3 py-3 text-sm
        ${isActive
                                ? 'bg-indigo-500/10 text-indigo-400'
                                : 'text-slate-400 hover:bg-slate-800'}
    `}
                    >

                        <ListTodo size={19} />

                        My tasks

                    </NavLink>

                    {upcomingNavigation.map(item => (

                        <button
                            key={item.label}
                            disabled
                            className="flex w-full items-center
                                       gap-3 rounded-lg px-3 py-3
                                       text-sm text-slate-500
                                       cursor-not-allowed"
                        >

                            <item.icon size={19} />

                            {item.label}

                            <span className="ml-auto text-[10px]
                                             text-slate-600">
                                Soon
                            </span>

                        </button>

                    ))}

                </nav>

                <div className="border-t
                                border-slate-800 p-4">

                    <div className="mb-4 flex
                                    items-center gap-3">

                        <div className="flex h-10 w-10
                                        shrink-0 items-center
                                        justify-center rounded-full
                                        bg-indigo-600 font-semibold">

                            {initials}

                        </div>

                        <div className="min-w-0">

                            <p className="truncate
                                          text-sm font-medium">
                                {user?.name}
                            </p>

                            <p className="truncate
                                          text-xs text-slate-500">
                                {user?.email}
                            </p>

                        </div>

                    </div>

                    <Button
                        variant="secondary"
                        loading={loggingOut}
                        onClick={handleLogout}
                        className="w-full"
                    >
                        {!loggingOut && <LogOut size={17} />}

                        {loggingOut
                            ? 'Logging out...'
                            : 'Logout'}
                    </Button>

                </div>

            </aside>

            <div className="lg:pl-64">

                <header className="sticky top-0 z-20
                                   flex h-16 items-center
                                   justify-between
                                   border-b border-slate-800
                                   bg-slate-950 px-5">

                    <div className="flex items-center gap-4">

                        <button
                            onClick={() => setSidebarOpen(true)}
                            aria-label="Open navigation"
                            className="lg:hidden text-slate-400"
                        >
                            <Menu size={24} />
                        </button>

                        <span className="font-medium">

                            {location.pathname === '/my-tasks'
                                ? 'My Tasks'
                                : location.pathname.includes('/tasks/')
                                    ? 'Task details'
                                    : location.pathname.includes('/projects/')
                                        ? 'Project details'
                                        : location.pathname.startsWith('/workspaces')
                                            ? 'Workspaces'
                                            : 'Dashboard'}

                        </span>

                    </div>

                    <div className="flex items-center gap-4">

                        <RealtimeConnectionStatus />

                        <button
                            disabled
                            aria-label="Notifications coming soon"
                            className="text-slate-600
                                       cursor-not-allowed"
                        >
                            <Bell size={20} />
                        </button>

                        <div className="flex h-9 w-9
                                        items-center justify-center
                                        rounded-full bg-indigo-600
                                        text-sm font-semibold">
                            {initials}
                        </div>

                    </div>

                </header>

                <main className="p-5 md:p-8">

                    <Outlet key={workspaceAccessRevision} />

                </main>

            </div>

        </div>
    );
}