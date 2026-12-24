import { useEffect, useState } from 'react';

import {
    Link,
    useParams,
    useNavigate
} from 'react-router-dom';

import {
    ArrowLeft,
    LoaderCircle,
    RefreshCw,
    Pencil,
    Trash2,
    UserRound,
    UserRoundPlus,
    Calendar,
    CalendarDays,
    CircleCheck,
    Clock,
    FolderKanban,
    MessageSquare,
    Activity,
    AlertCircle
} from 'lucide-react';

import Button from '../../components/ui/Button';

import TaskStatusBadge
    from '../../components/tasks/TaskStatusBadge';

import TaskPriorityBadge
    from '../../components/tasks/TaskPriorityBadge';

import TaskFormModal
    from '../../components/tasks/TaskFormModal';

import AssignTaskModal
    from '../../components/tasks/AssignTaskModal';

import TaskStatusModal
    from '../../components/tasks/TaskStatusModal';

import DeleteTaskModal
    from '../../components/tasks/DeleteTaskModal';

import { getTaskById }
    from '../../services/task.service';

import { getProjectById }
    from '../../services/project.service';

import {
    getWorkspaceById,
    getWorkspaceMembers
} from '../../services/workspace.service';

import {
    useAppDispatch,
    useAppSelector
} from '../../hooks/useRedux';

import { setActiveWorkspace }
    from '../../features/workspaces/workspaceSlice';

import {
    hasPermission,
    canUpdateTaskStatus
} from '../../utils/workspacePermissions';

import { getApiErrorMessage }
    from '../../utils/apiError';

import type { Task }
    from '../../types/task.types';

import type { Project }
    from '../../types/project.types';

import type {
    Workspace,
    WorkspaceMember
} from '../../types/workspace.types';

import {
    useProjectTaskRevision
} from '../../hooks/useProjectTaskRevision';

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


const formatDateTime = (date: string | null) => {

    if (!date) return 'Not set';

    return new Date(date).toLocaleString(
        'en-IN',
        {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        }
    );

};


export default function TaskDetailsPage() {

    const {
        workspaceId,
        projectId,
        taskId
    } = useParams();

    const userId = useAppSelector(
        state => state.auth.user?.id
    );

    return (

        <TaskDetails
            key={`${userId}:${workspaceId}:${projectId}:${taskId}`}
            workspaceId={workspaceId ?? ''}
            projectId={projectId ?? ''}
            taskId={taskId ?? ''}
        />

    );

}


interface Props {
    workspaceId: string;
    projectId: string;
    taskId: string;
}


type ModalType =
    | 'edit'
    | 'assign'
    | 'status'
    | 'delete'
    | null;


function TaskDetails({
    workspaceId,
    projectId,
    taskId
}: Props) {

    const navigate = useNavigate();
    const dispatch = useAppDispatch();

    const userId = useAppSelector(
        state => state.auth.user?.id
    );

    const isListed = useAppSelector(
        state => state.workspaces.workspaces.some(
            item => item.id === workspaceId
        )
    );


    const [workspace, setWorkspace] =
        useState<Workspace | null>(null);

    const [project, setProject] =
        useState<Project | null>(null);

    const [task, setTask] =
        useState<Task | null>(null);

    const [members, setMembers] =
        useState<WorkspaceMember[]>([]);


    const [isLoading, setIsLoading] =
        useState(true);

    const [isMembersLoading, setIsMembersLoading] =
        useState(true);

    const [error, setError] = useState('');

    const [membersError, setMembersError] =
        useState('');

    const [reload, setReload] = useState(0);

    const [activeModal, setActiveModal] =
        useState<ModalType>(null);


    const projectUrl =
        `/workspaces/${workspaceId}/projects/${projectId}`;

    const tasksUrl = `${projectUrl}?tab=tasks`;

    const realtimeRevision =
        useProjectTaskRevision(

            workspaceId,

            projectId,

            Boolean(userId),

            taskId

        );


    // Load workspace, project and task

    useEffect(() => {

        const controller = new AbortController();

        let cancelled = false;

        const loadDetails = async () => {

            try {

                const [
                    workspaceResponse,
                    projectResponse,
                    taskResponse
                ] = await Promise.all([

                    getWorkspaceById(workspaceId),

                    getProjectById(
                        workspaceId,
                        projectId
                    ),

                    getTaskById(
                        workspaceId,
                        projectId,
                        taskId,
                        controller.signal
                    )

                ]);

                if (cancelled) return;

                setWorkspace(
                    workspaceResponse.data.workspace
                );

                setProject(
                    projectResponse.data.project
                );

                setTask(
                    taskResponse.data.task
                );

                setError('');

            } catch (error) {

                if (cancelled) return;

                setWorkspace(null);
                setProject(null);
                setTask(null);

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
            controller.abort();

        };

    }, [
        workspaceId,
        projectId,
        taskId,
        reload,
        realtimeRevision
    ]);


    // Load workspace members for assignment

    useEffect(() => {

        let cancelled = false;

        const loadMembers = async () => {

            try {

                const response =
                    await getWorkspaceMembers(workspaceId);

                if (cancelled) return;

                setMembers(response.data.members);

                setMembersError('');

            } catch (error) {

                if (cancelled) return;

                setMembers([]);

                setMembersError(
                    getApiErrorMessage(error)
                );

            } finally {

                if (!cancelled) {
                    setIsMembersLoading(false);
                }

            }

        };

        void loadMembers();

        return () => {
            cancelled = true;
        };

    }, [workspaceId, reload]);


    // Synchronize active workspace

    useEffect(() => {

        if (workspace && isListed) {

            dispatch(
                setActiveWorkspace(workspace.id)
            );

        }

    }, [workspace, isListed, dispatch]);


    const refreshDetails = () => {

        setError('');
        setMembersError('');

        setIsLoading(true);
        setIsMembersLoading(true);

        setReload(value => value + 1);

    };


    const handleSaved = (updated: Task) => {

        setTask(updated);
        setActiveModal(null);

        refreshDetails();

    };


    const handleDeleted = () => {

        setActiveModal(null);

        navigate(tasksUrl, {
            replace: true
        });

    };


    // Loading state

    if (isLoading) {

        return (

            <div className="flex min-h-[400px]
                            flex-col items-center
                            justify-center gap-3">

                <LoaderCircle
                    size={30}
                    className="animate-spin
                               text-indigo-400"
                />

                <p className="text-sm text-slate-400">

                    Loading task details...

                </p>

            </div>

        );

    }


    // Error state

    if (error || !workspace || !project || !task) {

        return (

            <div className="mx-auto max-w-lg
                            rounded-xl border
                            border-slate-800
                            bg-slate-900 p-8
                            text-center">

                <AlertCircle
                    size={36}
                    className="mx-auto text-red-400"
                />

                <h2 className="mt-4 text-xl
                               font-semibold">

                    Unable to load task

                </h2>

                <p className="mt-2 text-sm
                              text-slate-400">

                    {error ||
                        'Task not found or unavailable.'}

                </p>

                <div className="mt-6 flex flex-wrap
                                justify-center gap-3">

                    <Button
                        variant="secondary"
                        onClick={() => navigate(tasksUrl)}
                    >

                        <ArrowLeft size={16} />

                        Back to tasks

                    </Button>

                    <Button onClick={refreshDetails}>

                        <RefreshCw size={16} />

                        Retry

                    </Button>

                </div>

            </div>

        );

    }


    // Permission checks

    const canEdit = hasPermission(
        workspace.role,
        'TASK_UPDATE'
    );

    const canAssign = hasPermission(
        workspace.role,
        'TASK_ASSIGN'
    );

    const canDelete = hasPermission(
        workspace.role,
        'TASK_DELETE'
    );

    const canChangeStatus =
        !!userId &&
        canUpdateTaskStatus(
            workspace.role,
            task.assigneeId,
            userId
        );


    const isOverdue =
        task.status !== 'DONE' &&
        !!task.dueDate &&
        new Date(task.dueDate).getTime() <
        new Date().getTime();


    // Task information cards

    const details = [

        {
            label: 'Assigned to',
            value: task.assignee?.name ?? 'Unassigned',
            icon: UserRound
        },

        {
            label: 'Created by',
            value: task.createdBy.name,
            icon: UserRound
        },

        {
            label: 'Start date',
            value: formatDate(task.startDate),
            icon: Calendar
        },

        {
            label: 'Due date',
            value: formatDate(task.dueDate),
            icon: CalendarDays
        },

        {
            label: 'Completed at',
            value: task.completedAt
                ? formatDateTime(task.completedAt)
                : 'Not completed',
            icon: CircleCheck
        },

        {
            label: 'Created at',
            value: formatDateTime(task.createdAt),
            icon: Clock
        },

        {
            label: 'Last updated',
            value: formatDateTime(task.updatedAt),
            icon: RefreshCw
        },

        {
            label: 'Project',
            value: project.name,
            icon: FolderKanban
        }

    ];


    return (

        <section className="space-y-6">

            {/* Navigation */}

            <div className="flex flex-wrap
                            items-center justify-between
                            gap-3">

                <Link
                    to={tasksUrl}
                    className="flex items-center gap-2
                               text-sm text-slate-400
                               transition-colors
                               hover:text-white"
                >

                    <ArrowLeft size={17} />

                    Back to project tasks

                </Link>

                <Button
                    variant="secondary"
                    onClick={refreshDetails}
                >

                    <RefreshCw size={16} />

                    Refresh

                </Button>

            </div>


            {/* Breadcrumb */}

            <div className="flex flex-wrap
                            items-center gap-2
                            text-sm text-slate-500">

                <Link
                    to={`/workspaces/${workspaceId}`}
                    className="hover:text-indigo-400"
                >

                    {workspace.name}

                </Link>

                <span>/</span>

                <Link
                    to={projectUrl}
                    className="hover:text-indigo-400"
                >

                    {project.name}

                </Link>

                <span>/</span>

                <span className="text-slate-300">

                    Task details

                </span>

            </div>


            {/* Task header */}

            <div className="rounded-xl border
                            border-slate-800
                            bg-slate-900 p-6">

                <h1 className="break-words text-2xl
                               font-bold text-white
                               sm:text-3xl">

                    {task.title}

                </h1>


                <div className="mt-4 flex flex-wrap
                                items-center gap-2">

                    <TaskStatusBadge
                        status={task.status}
                    />

                    <TaskPriorityBadge
                        priority={task.priority}
                    />

                    {isOverdue && (

                        <span className="rounded-full
                                         bg-red-500/10
                                         px-3 py-1 text-xs
                                         font-medium
                                         text-red-400">

                            Overdue

                        </span>

                    )}

                </div>


                {/* Permission-based actions */}

                {(canEdit ||
                    canAssign ||
                    canChangeStatus ||
                    canDelete) && (

                        <div className="mt-6 flex flex-wrap
                                    items-center gap-3
                                    border-t
                                    border-slate-800 pt-5">

                            {canEdit && (

                                <Button
                                    variant="secondary"
                                    onClick={() =>
                                        setActiveModal('edit')
                                    }
                                >

                                    <Pencil size={16} />

                                    Edit

                                </Button>

                            )}


                            {canAssign && (

                                <Button
                                    variant="secondary"
                                    disabled={
                                        isMembersLoading ||
                                        !!membersError
                                    }
                                    onClick={() =>
                                        setActiveModal('assign')
                                    }
                                >

                                    <UserRoundPlus size={16} />

                                    {task.assigneeId
                                        ? 'Reassign'
                                        : 'Assign'}

                                </Button>

                            )}


                            {canChangeStatus && (

                                <Button
                                    variant="secondary"
                                    onClick={() =>
                                        setActiveModal('status')
                                    }
                                >

                                    <RefreshCw size={16} />

                                    Update status

                                </Button>

                            )}


                            {canDelete && (

                                <Button
                                    variant="danger"
                                    onClick={() =>
                                        setActiveModal('delete')
                                    }
                                >

                                    <Trash2 size={16} />

                                    Delete

                                </Button>

                            )}

                        </div>

                    )}


                {canAssign && membersError && (

                    <p className="mt-4 rounded-lg
                                  bg-amber-500/10 p-3
                                  text-sm text-amber-400">

                        Unable to load workspace members.
                        Refresh to retry assignment.

                    </p>

                )}

            </div>


            {/* Task description */}

            <div className="rounded-xl border
                            border-slate-800
                            bg-slate-900 p-6">

                <h2 className="text-lg font-semibold">

                    Description

                </h2>

                <p className="mt-4 whitespace-pre-wrap
                              break-words text-sm
                              leading-relaxed
                              text-slate-400">

                    {task.description ||
                        'No description provided.'}

                </p>

            </div>


            {/* Task information */}

            <div className="grid grid-cols-1 gap-4
                            sm:grid-cols-2
                            xl:grid-cols-4">

                {details.map(item => (

                    <div
                        key={item.label}
                        className="min-w-0 rounded-xl
                                   border border-slate-800
                                   bg-slate-900 p-5"
                    >

                        <item.icon
                            size={21}
                            className="text-indigo-400"
                        />

                        <p className="mt-3 text-sm
                                      text-slate-500">

                            {item.label}

                        </p>

                        <p className="mt-1 break-words
                                      font-medium
                                      text-slate-100">

                            {item.value}

                        </p>

                    </div>

                ))}

            </div>


            {/* Future comments */}

            <div className="rounded-xl border
                            border-slate-800
                            bg-slate-900 p-6">

                <div className="flex items-center
                                justify-between gap-3">

                    <div className="flex items-center
                                    gap-3">

                        <MessageSquare
                            size={21}
                            className="text-indigo-400"
                        />

                        <h2 className="font-semibold">

                            Comments

                        </h2>

                    </div>

                    <span className="rounded-full
                                     bg-slate-800 px-3
                                     py-1 text-xs
                                     text-slate-400">

                        Coming soon

                    </span>

                </div>

                <div className="mt-5 flex flex-col
                                items-center gap-3
                                rounded-lg border
                                border-dashed
                                border-slate-800 p-8">

                    <MessageSquare
                        size={32}
                        className="text-slate-600"
                    />

                    <p className="text-center text-sm
                                  text-slate-500">

                        Task discussions will appear here.

                    </p>

                </div>

            </div>


            {/* Future activity history */}

            <div className="rounded-xl border
                            border-slate-800
                            bg-slate-900 p-6">

                <div className="flex items-center
                                justify-between gap-3">

                    <div className="flex items-center
                                    gap-3">

                        <Activity
                            size={21}
                            className="text-indigo-400"
                        />

                        <h2 className="font-semibold">

                            Activity history

                        </h2>

                    </div>

                    <span className="rounded-full
                                     bg-slate-800 px-3
                                     py-1 text-xs
                                     text-slate-400">

                        Coming soon

                    </span>

                </div>

                <p className="mt-4 text-sm
                              text-slate-500">

                    Task changes and activity logs
                    will appear here.

                </p>

            </div>


            {/* Edit modal */}

            {activeModal === 'edit' && canEdit && (

                <TaskFormModal
                    key={task.id}
                    workspaceId={workspaceId}
                    projectId={projectId}
                    task={task}
                    onClose={() => setActiveModal(null)}
                    onSaved={handleSaved}
                />

            )}


            {/* Assignment modal */}

            {activeModal === 'assign' &&
                canAssign &&
                !isMembersLoading &&
                !membersError && (

                    <AssignTaskModal
                        key={task.id}
                        workspaceId={workspaceId}
                        projectId={projectId}
                        task={task}
                        members={members}
                        onClose={() => setActiveModal(null)}
                        onSaved={handleSaved}
                    />

                )}


            {/* Status modal */}

            {activeModal === 'status' &&
                canChangeStatus && (

                    <TaskStatusModal
                        key={task.id}
                        workspaceId={workspaceId}
                        projectId={projectId}
                        task={task}
                        onClose={() => setActiveModal(null)}
                        onSaved={handleSaved}
                    />

                )}


            {/* Delete modal */}

            {activeModal === 'delete' && canDelete && (

                <DeleteTaskModal
                    key={task.id}
                    workspaceId={workspaceId}
                    projectId={projectId}
                    task={task}
                    onClose={() => setActiveModal(null)}
                    onDeleted={handleDeleted}
                />

            )}

        </section>

    );

}