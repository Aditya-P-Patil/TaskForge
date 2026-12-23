import { useEffect, useState } from 'react';

import {
    Link,
    useParams,
    useNavigate
} from 'react-router-dom';

import {
    ArrowLeft,
    FolderKanban,
    CalendarDays,
    CalendarClock,
    ListTodo,
    CircleCheck,
    LoaderCircle,
    Pencil,
    Archive,
    ArchiveRestore,
    Trash2,
    RefreshCw
} from 'lucide-react';

import toast from 'react-hot-toast';

import Button from '../../components/ui/Button';

import ProjectStatusBadge
    from '../../components/projects/ProjectStatusBadge';

import WorkspaceRoleBadge
    from '../../components/workspaces/WorkspaceRoleBadge';

import ProjectFormModal
    from '../../components/projects/ProjectFormModal';

import DeleteProjectModal
    from '../../components/projects/DeleteProjectModal';

import {
    getProjectById,
    updateProject
} from '../../services/project.service';

import { getWorkspaceById }
    from '../../services/workspace.service';

import {
    useAppDispatch,
    useAppSelector
} from '../../hooks/useRedux';

import { useWorkspaces }
    from '../../hooks/useWorkspaces';

import { setActiveWorkspace }
    from '../../features/workspaces/workspaceSlice';

import { hasPermission }
    from '../../utils/workspacePermissions';

import { getApiErrorMessage }
    from '../../utils/apiError';

import type { Project }
    from '../../types/project.types';

import type { Workspace }
    from '../../types/workspace.types';


const formatDate = (date: string | null) => {

    if (!date) return 'Not set';

    return new Date(date).toLocaleDateString(
        'en-IN',
        {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            timeZone: 'UTC'
        }
    );
};


export default function ProjectDetailsPage() {

    const { workspaceId, projectId } = useParams();

    const userId = useAppSelector(
        state => state.auth.user?.id
    );

    return (
        <ProjectDetails
            key={`${userId}:${workspaceId}:${projectId}`}
            workspaceId={workspaceId ?? ''}
            projectId={projectId ?? ''}
        />
    );
}


interface Props {
    workspaceId: string;
    projectId: string;
}


function ProjectDetails({
    workspaceId,
    projectId
}: Props) {

    const navigate = useNavigate();
    const dispatch = useAppDispatch();

    const { loadWorkspaces } = useWorkspaces();

    const isListed = useAppSelector(
        state => state.workspaces.workspaces.some(
            item => item.id === workspaceId
        )
    );

    const [workspace, setWorkspace] =
        useState<Workspace | null>(null);

    const [project, setProject] =
        useState<Project | null>(null);

    const [isLoading, setIsLoading] =
        useState(true);

    const [error, setError] = useState('');

    const [reload, setReload] = useState(0);

    const [isEditOpen, setIsEditOpen] =
        useState(false);

    const [isDeleteOpen, setIsDeleteOpen] =
        useState(false);

    const [isUpdating, setIsUpdating] =
        useState(false);

    const workspaceUrl =
        `/workspaces/${workspaceId}?tab=projects`;


    useEffect(() => {

        let cancelled = false;

        const loadDetails = async () => {

            try {

                const [
                    workspaceResponse,
                    projectResponse
                ] = await Promise.all([

                    getWorkspaceById(workspaceId),

                    getProjectById(
                        workspaceId,
                        projectId
                    )

                ]);

                if (cancelled) return;

                setWorkspace(
                    workspaceResponse.data.workspace
                );

                setProject(
                    projectResponse.data.project
                );

                setError('');

            } catch (error) {

                if (cancelled) return;

                setWorkspace(null);
                setProject(null);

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

    }, [workspaceId, projectId, reload]);


    useEffect(() => {

        if (workspace && isListed) {

            dispatch(
                setActiveWorkspace(workspace.id)
            );
        }

    }, [workspace, isListed, dispatch]);


    const refreshDetails = () => {

        setError('');
        setIsLoading(true);

        setReload(value => value + 1);
    };


    const handleSaved = (updated: Project) => {

        setProject(updated);
        setIsEditOpen(false);

        refreshDetails();
    };


    const handleDeleted = () => {

        setIsDeleteOpen(false);

        navigate(workspaceUrl, {
            replace: true
        });

        void loadWorkspaces();
    };


    const handleToggleArchive = async () => {

        if (
            !workspace ||
            !project ||
            isUpdating ||
            !hasPermission(
                workspace.role,
                'PROJECT_UPDATE'
            )
        ) return;

        setIsUpdating(true);

        const isArchived =
            project.status === 'ARCHIVED';

        try {

            const response = await updateProject(
                workspaceId,
                projectId,
                {
                    status: isArchived
                        ? 'PLANNING'
                        : 'ARCHIVED'
                }
            );

            setProject(response.data.project);

            toast.success(
                isArchived
                    ? 'Project restored to Planning'
                    : 'Project archived successfully'
            );

            refreshDetails();

        } catch (error) {

            toast.error(getApiErrorMessage(error));

        } finally {

            setIsUpdating(false);
        }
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

                Loading project...

            </div>
        );
    }


    if (error || !workspace || !project) {

        return (
            <div className="rounded-xl border
                            border-slate-800
                            bg-slate-900 p-10
                            text-center">

                <h2 className="text-xl font-semibold">
                    Unable to open project
                </h2>

                <p
                    role="alert"
                    className="mt-3 text-slate-400"
                >
                    {error || 'Project not found'}
                </p>

                <div className="mt-6 flex flex-wrap
                                justify-center gap-3">

                    <Button
                        variant="secondary"
                        onClick={() =>
                            navigate(workspaceUrl)
                        }
                    >
                        Back to workspace
                    </Button>

                    <Button onClick={refreshDetails}>
                        Retry
                    </Button>

                </div>

            </div>
        );
    }


    const canEdit = hasPermission(
        workspace.role,
        'PROJECT_UPDATE'
    );

    const canDelete = hasPermission(
        workspace.role,
        'PROJECT_DELETE'
    );

    const isArchived =
        project.status === 'ARCHIVED';


    const stats = [
        {
            label: 'Start date',
            value: formatDate(project.startDate),
            icon: CalendarDays,
            color: 'text-indigo-400'
        },
        {
            label: 'Due date',
            value: formatDate(project.dueDate),
            icon: CalendarClock,
            color: 'text-amber-400'
        },
        {
            label: 'Total tasks',
            value: '—',
            icon: ListTodo,
            color: 'text-blue-400'
        },
        {
            label: 'Completed tasks',
            value: '—',
            icon: CircleCheck,
            color: 'text-emerald-400'
        }
    ];


    return (
        <div className="mx-auto max-w-7xl">

            {/* Back navigation */}

            <Link
                to={workspaceUrl}
                className="inline-flex items-center
                           gap-2 text-sm text-slate-400
                           hover:text-white"
            >
                <ArrowLeft size={17} />

                {workspace.name} / Projects
            </Link>


            {/* Project header */}

            <div className="mt-6 flex flex-wrap
                            items-start justify-between
                            gap-5">

                <div className="flex min-w-0
                                items-start gap-4">

                    <div
                        style={{
                            backgroundColor:
                                `${project.color}20`,
                            color: project.color
                        }}
                        className="flex h-16 w-16
                                   shrink-0 items-center
                                   justify-center
                                   rounded-2xl"
                    >
                        <FolderKanban size={32} />
                    </div>

                    <div className="min-w-0">

                        <h1 className="break-words
                                       text-3xl font-bold">
                            {project.name}
                        </h1>

                        <div className="mt-3 flex
                                        flex-wrap
                                        items-center gap-3">

                            <ProjectStatusBadge
                                status={project.status}
                            />

                            <WorkspaceRoleBadge
                                role={workspace.role}
                            />

                        </div>

                    </div>

                </div>


                {/* Project actions */}

                <div className="flex flex-wrap gap-2">

                    <Button
                        variant="secondary"
                        disabled={isUpdating}
                        onClick={refreshDetails}
                        aria-label="Refresh project"
                    >
                        <RefreshCw size={17} />
                    </Button>

                    {canEdit && (

                        <>

                            <Button
                                variant="secondary"
                                disabled={isUpdating}
                                onClick={() =>
                                    setIsEditOpen(true)
                                }
                            >
                                <Pencil size={17} />

                                Edit project
                            </Button>

                            <Button
                                variant="secondary"
                                loading={isUpdating}
                                onClick={() =>
                                    void handleToggleArchive()
                                }
                            >

                                {isArchived
                                    ? <ArchiveRestore size={17} />
                                    : <Archive size={17} />
                                }

                                {isArchived
                                    ? 'Restore'
                                    : 'Archive'}

                            </Button>

                        </>

                    )}

                    {canDelete && (

                        <Button
                            variant="danger"
                            disabled={isUpdating}
                            onClick={() =>
                                setIsDeleteOpen(true)
                            }
                        >
                            <Trash2 size={17} />

                            Delete
                        </Button>

                    )}

                </div>

            </div>


            {/* Archived project information */}

            {isArchived && (

                <div className="mt-6 flex
                                items-center gap-3
                                rounded-xl border
                                border-amber-500/20
                                bg-amber-500/5 p-4
                                text-sm text-amber-400">

                    <Archive size={20} />

                    This project is archived.

                    Restore it to return it to Planning.

                </div>

            )}


            {/* Project statistics */}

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

                        <stat.icon
                            size={23}
                            className={stat.color}
                        />

                        <p className="mt-4 text-sm
                                      text-slate-400">

                            {stat.label}

                        </p>

                        <p className="mt-2 text-xl
                                      font-semibold">

                            {stat.value}

                        </p>

                    </div>

                ))}

            </div>


            {/* Project navigation */}

            <nav
                aria-label="Project sections"
                className="mt-8 flex gap-6
                           overflow-x-auto border-b
                           border-slate-800"
            >

                <span
                    aria-current="page"
                    className="border-b-2
                               border-indigo-500
                               px-1 pb-3 text-sm
                               font-medium
                               text-indigo-400"
                >
                    Overview
                </span>

                {['Tasks', 'Board', 'Activity'].map(tab => (

                    <button
                        key={tab}
                        type="button"
                        disabled
                        title="Coming in a future phase"
                        className="whitespace-nowrap
                                   px-1 pb-3 text-sm
                                   text-slate-600
                                   cursor-not-allowed"
                    >

                        {tab}

                        <span className="ml-2 text-[10px]">
                            Soon
                        </span>

                    </button>

                ))}

            </nav>


            {/* Project information */}

            <section className="mt-6 rounded-xl
                                border border-slate-800
                                bg-slate-900 p-6">

                <h2 className="text-lg font-semibold">
                    Project information
                </h2>

                <div className="mt-5 grid gap-6
                                border-t border-slate-800
                                pt-5 sm:grid-cols-2">

                    <div className="sm:col-span-2">

                        <p className="text-sm
                                      text-slate-400">
                            Description
                        </p>

                        <p className="mt-2 whitespace-pre-wrap
                                      break-words
                                      text-slate-200">

                            {project.description ||
                                'No description provided'}

                        </p>

                    </div>

                    <div>

                        <p className="text-sm text-slate-400">
                            Workspace
                        </p>

                        <p className="mt-1 font-medium">
                            {workspace.name}
                        </p>

                    </div>

                    <div>

                        <p className="text-sm text-slate-400">
                            Created by
                        </p>

                        <p className="mt-1 font-medium">
                            {project.createdBy.name}
                        </p>

                    </div>

                    <div>

                        <p className="text-sm text-slate-400">
                            Created on
                        </p>

                        <p className="mt-1 font-medium">
                            {formatDate(project.createdAt)}
                        </p>

                    </div>

                    <div>

                        <p className="text-sm text-slate-400">
                            Last updated
                        </p>

                        <p className="mt-1 font-medium">
                            {formatDate(project.updatedAt)}
                        </p>

                    </div>

                </div>

            </section>


            {/* Future task management section */}

            <section className="mt-6 rounded-xl
                                border border-slate-800
                                bg-slate-900 p-12
                                text-center">

                <ListTodo
                    size={44}
                    className="mx-auto text-indigo-400"
                />

                <h2 className="mt-4 text-xl font-semibold">
                    Task management
                </h2>

                <p className="mt-2 text-sm text-slate-400">

                    Create, assign and track tasks
                    within this project.

                </p>

                <Button
                    disabled
                    className="mt-5"
                >
                    Coming soon
                </Button>

            </section>


            {/* Reusable project modals */}

            {isEditOpen && canEdit && (

                <ProjectFormModal
                    key={project.id}
                    workspaceId={workspaceId}
                    project={project}
                    onClose={() => setIsEditOpen(false)}
                    onSaved={handleSaved}
                />

            )}

            {isDeleteOpen && canDelete && (

                <DeleteProjectModal
                    project={project}
                    onClose={() => setIsDeleteOpen(false)}
                    onDeleted={handleDeleted}
                />

            )}

        </div>
    );
}