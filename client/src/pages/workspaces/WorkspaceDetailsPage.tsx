import {
    useEffect,
    useState
} from 'react';

import {
    useParams,
    useNavigate,
    useSearchParams,
    Link
} from 'react-router-dom';

import {
    ArrowLeft,
    Users,
    FolderKanban,
    ListTodo,
    LoaderCircle
} from 'lucide-react';

import { useAppDispatch, useAppSelector }
    from '../../hooks/useRedux';

import { useWorkspaces }
    from '../../hooks/useWorkspaces';

import {
    setActiveWorkspace,
    updateWorkspaceInState,
    removeWorkspaceFromState
} from '../../features/workspaces/workspaceSlice';

import {
    getWorkspaceById
} from '../../services/workspace.service';

import {
    getApiErrorMessage
} from '../../utils/apiError';

import {
    hasPermission
} from '../../utils/workspacePermissions';

import type {
    Workspace
} from '../../types/workspace.types';

import Button from '../../components/ui/Button';

import WorkspaceRoleBadge
    from '../../components/workspaces/WorkspaceRoleBadge';

import WorkspaceOverview
    from '../../components/workspaces/WorkspaceOverview';

import WorkspaceSettings
    from '../../components/workspaces/WorkspaceSettings';

import WorkspaceMembers
    from '../../components/workspaces/WorkspaceMembers';

import WorkspaceInvitations
    from '../../components/workspaces/WorkspaceInvitations';

import WorkspaceProjects
    from '../../components/projects/WorkspaceProjects';

import {
    useWorkspaceTaskRevision
} from '../../hooks/useTaskScopeRevision';

import WorkspaceChat
    from '../../components/chat/WorkspaceChat';

type Tab =
    | 'Overview'
    | 'Projects'
    | 'Members'
    | 'Chat'
    | 'Invitations'
    | 'Settings';

export default function WorkspaceDetailsPage() {

    const { workspaceId } = useParams();

    const userId = useAppSelector(
        state => state.auth.user?.id
    );

    return (
        <WorkspaceDetails
            key={`${userId}:${workspaceId}`}
            workspaceId={workspaceId ?? ''}
            userId={userId ?? ''}
        />
    );
}

interface Props {
    workspaceId: string;
    userId: string;
}

function WorkspaceDetails({
    workspaceId,
    userId
}: Props) {

    const dispatch = useAppDispatch();
    const navigate = useNavigate();

    const { loadWorkspaces } = useWorkspaces();

    const isListed = useAppSelector(
        state => state.workspaces.workspaces.some(
            item => item.id === workspaceId
        )
    );

    const [workspace, setWorkspace] =
        useState<Workspace | null>(null);

    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [reload, setReload] = useState(0);

    const realtimeRevision =
        useWorkspaceTaskRevision(

            workspaceId,

            Boolean(userId)

        );

    const [searchParams, setSearchParams] =
        useSearchParams();

    const requestedTab = searchParams.get('tab');

    const availableTabs: Tab[] = [
        'Overview',
        'Projects',
        'Members',
        'Chat',
        'Invitations',
        'Settings'
    ];

    const activeTab = availableTabs.find(
        tab => tab.toLowerCase() === requestedTab
    ) ?? 'Overview';

    const setActiveTab = (tab: Tab) => {

        setSearchParams(previous => {

            const next = new URLSearchParams(previous);

            if (tab === 'Overview') {
                next.delete('tab');
            } else {
                next.set('tab', tab.toLowerCase());
            }

            return next;

        }, { replace: true });
    };

    useEffect(() => {

        let cancelled = false;

        const loadDetails = async () => {

            try {

                const response =
                    await getWorkspaceById(workspaceId);

                if (cancelled) return;

                setWorkspace(response.data.workspace);

                setError('');

            } catch (error) {

                if (cancelled) return;

                setWorkspace(null);
                setError(getApiErrorMessage(error));

            } finally {

                if (!cancelled) {
                    setIsLoading(false);
                }
            }
        };

        void loadDetails();

        return () => {
            cancelled = true;
        };

    }, [
        workspaceId,
        reload,
        realtimeRevision
    ]);

    useEffect(() => {

        if (workspace && isListed) {

            dispatch(
                setActiveWorkspace(workspace.id)
            );
        }

    }, [workspace, isListed, dispatch]);

    const handleUpdated = (updated: Workspace) => {

        setWorkspace(previous => ({
            ...previous,
            ...updated
        }));

        dispatch(updateWorkspaceInState({
            userId,
            workspace: updated
        }));

        void loadWorkspaces();
    };

    const handleMembersChanged = () => {

        setReload(value => value + 1);

        void loadWorkspaces();
    };

    const handleProjectsChanged = () => {

        setReload(value => value + 1);

        void loadWorkspaces();
    };

    const handleDeleted = () => {

        dispatch(removeWorkspaceFromState({
            userId,
            workspaceId
        }));

        navigate('/workspaces', { replace: true });

        void loadWorkspaces();
    };

    if (isLoading) {

        return (
            <div className="flex items-center
                            justify-center gap-3
                            py-24 text-slate-400">

                <LoaderCircle
                    size={24}
                    className="animate-spin"
                />

                Loading workspace...

            </div>
        );
    }

    if (error || !workspace) {

        return (
            <div className="rounded-xl border
                            border-slate-800
                            bg-slate-900 p-10 text-center">

                <h2 className="text-xl font-semibold">
                    Unable to open workspace
                </h2>

                <p className="mt-3 text-slate-400">
                    {error || 'Workspace not found'}
                </p>

                <div className="mt-6 flex flex-wrap
                                justify-center gap-3">

                    <Button
                        variant="secondary"
                        onClick={() => navigate('/workspaces')}
                    >
                        Back to workspaces
                    </Button>

                    <Button
                        onClick={() => {
                            setError('');
                            setIsLoading(true);
                            setReload(value => value + 1);
                        }}
                    >
                        Retry
                    </Button>

                </div>

            </div>
        );
    }

    const tabs: Tab[] = ['Overview'];

    if (
        hasPermission(
            workspace.role,
            'PROJECT_VIEW'
        )
    ) {
        tabs.push('Projects');
    }

    tabs.push('Members');

    if (
        hasPermission(
            workspace.role,
            'MESSAGE_VIEW'
        )
    ) {

        tabs.push('Chat');
    }

    if (
        hasPermission(
            workspace.role,
            'INVITATION_VIEW'
        )
    ) {
        tabs.push('Invitations');
    }

    if (
        hasPermission(
            workspace.role,
            'WORKSPACE_UPDATE'
        )
    ) {
        tabs.push('Settings');
    }

    const visibleTab = tabs.includes(activeTab)
        ? activeTab
        : 'Overview';

    const stats = [
        {
            label: 'Members',
            value: workspace._count.members,
            icon: Users,
            color: 'text-indigo-400'
        },
        {
            label: 'Projects',
            value: workspace._count.projects,
            icon: FolderKanban,
            color: 'text-blue-400'
        },
        {
            label: 'Tasks',
            value: workspace.taskCount ?? '—',
            icon: ListTodo,
            color: 'text-amber-400'
        }
    ];

    return (
        <div className="mx-auto max-w-7xl">

            <Link
                to="/workspaces"
                className="inline-flex items-center gap-2
                           text-sm text-slate-400
                           hover:text-white"
            >
                <ArrowLeft size={17} />
                My Workspaces
            </Link>

            <div className="mt-6 flex items-start gap-4">

                <div className="flex h-16 w-16 shrink-0
                                items-center justify-center
                                rounded-2xl bg-indigo-500/10
                                text-3xl font-bold
                                text-indigo-400">

                    {workspace.name[0].toUpperCase()}

                </div>

                <div className="min-w-0">

                    <h1 className="break-words
                                   text-3xl font-bold">
                        {workspace.name}
                    </h1>

                    <p className="mt-1 break-words
                                  text-slate-400">
                        {workspace.description ||
                            'No description provided'}
                    </p>

                    <div className="mt-3">
                        <WorkspaceRoleBadge
                            role={workspace.role}
                        />
                    </div>

                </div>

            </div>

            <div className="mt-8 grid grid-cols-1
                            gap-4 sm:grid-cols-3">

                {stats.map(stat => (

                    <div
                        key={stat.label}
                        className="rounded-xl border
                                   border-slate-800
                                   bg-slate-900 p-5"
                    >

                        <stat.icon
                            size={23}
                            className={stat.color}
                        />

                        <p className="mt-4 text-sm
                                      text-slate-400">
                            {stat.label}
                        </p>

                        <p className="mt-1 text-3xl font-bold">
                            {stat.value}
                        </p>

                    </div>

                ))}

            </div>

            <nav
                aria-label="Workspace sections"
                className="mt-8 flex gap-6 overflow-x-auto
                           border-b border-slate-800"
            >

                {tabs.map(tab => (

                    <button
                        key={tab}
                        type="button"
                        onClick={() => setActiveTab(tab)}
                        aria-current={
                            visibleTab === tab
                                ? 'page'
                                : undefined
                        }
                        className={`
                            whitespace-nowrap border-b-2
                            px-1 pb-3 text-sm font-medium
                            cursor-pointer
                            ${visibleTab === tab
                                ? 'border-indigo-500 text-indigo-400'
                                : 'border-transparent text-slate-400'}
                        `}
                    >
                        {tab}
                    </button>

                ))}

            </nav>

            <div className="mt-6">

                {visibleTab === 'Overview' && (

                    <WorkspaceOverview
                        workspace={workspace}
                        onViewProjects={() => setActiveTab('Projects')}
                    />

                )}

                {visibleTab === 'Projects' && (

                    <WorkspaceProjects
                        key={workspace.id}
                        workspace={workspace}
                        onProjectsChanged={handleProjectsChanged}
                    />

                )}

                {visibleTab === 'Members' && (

                    <WorkspaceMembers
                        workspace={workspace}
                        userId={userId}
                        onMembersChanged={handleMembersChanged}
                        onInvite={() => setActiveTab('Invitations')}
                    />

                )}

                {visibleTab === 'Chat' && (

                    <WorkspaceChat

                        workspaceId={workspace.id}

                        userId={userId}

                        canSend={
                            hasPermission(
                                workspace.role,
                                'MESSAGE_SEND'
                            )
                        }

                    />

                )}

                {visibleTab === 'Invitations' && (

                    <WorkspaceInvitations
                        key={workspace.id}
                        workspace={workspace}
                    />

                )}

                {visibleTab === 'Settings' && (

                    <WorkspaceSettings
                        workspace={workspace}
                        onUpdated={handleUpdated}
                        onDeleted={handleDeleted}
                    />

                )}

            </div>

        </div>
    );
}