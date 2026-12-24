import { useEffect, useState } from 'react';

import {
    Search,
    ListTodo,
    RefreshCw,
    LoaderCircle,
    ChevronLeft,
    ChevronRight,
    Plus
} from 'lucide-react';

import Button from '../ui/Button';
import TaskCard from './TaskCard';

import TaskFormModal from './TaskFormModal';

import AssignTaskModal from './AssignTaskModal';
import TaskStatusModal from './TaskStatusModal';

import DeleteTaskModal from './DeleteTaskModal';

import { useAppSelector } from '../../hooks/useRedux';

import {
    hasPermission,
    canUpdateTaskStatus
} from '../../utils/workspacePermissions';

import { useDebounce } from '../../hooks/useDebounce';

import { getTasks } from '../../services/task.service';

import { getWorkspaceMembers }
    from '../../services/workspace.service';

import { getApiErrorMessage }
    from '../../utils/apiError';

import {
    TASK_STATUSES,
    TASK_PRIORITIES,
    TASK_STATUS_CONFIG,
    TASK_PRIORITY_CONFIG
} from '../../utils/taskConfig';

import type {
    Task,
    TaskStatus,
    TaskPriority,
    TaskPagination,
    TaskSortBy,
    TaskSortOrder
} from '../../types/task.types';

import type {
    Workspace,
    WorkspaceMember
} from '../../types/workspace.types';

interface Props {
    workspace: Workspace;
    projectId: string;
    onTasksChanged?: () => void;
    realtimeRevision?: number;
}

const PAGE_SIZE = 10;

const sortOptions = [

    {
        label: 'Newest first',
        sortBy: 'createdAt',
        sortOrder: 'desc'
    },
    {
        label: 'Oldest first',
        sortBy: 'createdAt',
        sortOrder: 'asc'
    },
    {
        label: 'Recently updated',
        sortBy: 'updatedAt',
        sortOrder: 'desc'
    },
    {
        label: 'Title A-Z',
        sortBy: 'title',
        sortOrder: 'asc'
    },
    {
        label: 'Title Z-A',
        sortBy: 'title',
        sortOrder: 'desc'
    },
    {
        label: 'Due date',
        sortBy: 'dueDate',
        sortOrder: 'asc'
    },
    {
        label: 'Highest priority',
        sortBy: 'priority',
        sortOrder: 'desc'
    },
    {
        label: 'Task position',
        sortBy: 'position',
        sortOrder: 'asc'
    }

] as const satisfies readonly {
    label: string;
    sortBy: TaskSortBy;
    sortOrder: TaskSortOrder;
}[];

export default function ProjectTasks({
    workspace,
    projectId,
    onTasksChanged,
    realtimeRevision = 0
}: Props) {

    const userId = useAppSelector(
        state => state.auth.user?.id
    );

    const [tasks, setTasks] = useState<Task[]>([]);

    const [showCreateModal, setShowCreateModal] =
        useState(false);

    const [editingTask, setEditingTask] =
        useState<Task | null>(null);

    const [assigningTask, setAssigningTask] =
        useState<Task | null>(null);

    const [statusTask, setStatusTask] =
        useState<Task | null>(null);

    const [deletingTask, setDeletingTask] =
        useState<Task | null>(null);

    const [members, setMembers] =
        useState<WorkspaceMember[]>([]);

    const [pagination, setPagination] =
        useState<TaskPagination>({
            page: 1,
            limit: PAGE_SIZE,
            total: 0,
            totalPages: 0
        });

    const [search, setSearch] = useState('');

    const [status, setStatus] =
        useState<TaskStatus | 'ALL'>('ALL');

    const [priority, setPriority] =
        useState<TaskPriority | 'ALL'>('ALL');

    const [assigneeId, setAssigneeId] =
        useState('ALL');

    const [sortIndex, setSortIndex] = useState(0);

    const [page, setPage] = useState(1);

    const [reload, setReload] = useState(0);

    const [isLoading, setIsLoading] =
        useState(true);

    const [isMembersLoading, setIsMembersLoading] =
        useState(true);

    const [error, setError] = useState('');

    const [membersError, setMembersError] =
        useState('');

    const debouncedSearch =
        useDebounce(search.trim(), 400);

    const isSearching =
        search.trim() !== debouncedSearch;

    const selectedSort = sortOptions[sortIndex];

    const canCreate = hasPermission(
        workspace.role,
        'TASK_CREATE'
    );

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


    // Load workspace members

    useEffect(() => {

        let cancelled = false;

        const loadMembers = async () => {

            try {

                const response =
                    await getWorkspaceMembers(workspace.id);

                if (cancelled) return;

                const result = response.data.members;

                setMembers(result);
                setMembersError('');

                setAssigneeId(current => {

                    if (
                        current === 'ALL' ||
                        result.some(
                            member => member.userId === current
                        )
                    ) {
                        return current;
                    }

                    return 'ALL';
                });

            } catch (error) {

                if (cancelled) return;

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

    }, [workspace.id, reload]);


    // Load project tasks

    useEffect(() => {

        if (isSearching) return;

        const controller = new AbortController();

        const loadTasks = async () => {

            try {

                const response = await getTasks(

                    workspace.id,
                    projectId,

                    {
                        search:
                            debouncedSearch || undefined,

                        status:
                            status === 'ALL'
                                ? undefined
                                : status,

                        priority:
                            priority === 'ALL'
                                ? undefined
                                : priority,

                        assigneeId:
                            assigneeId === 'ALL'
                                ? undefined
                                : assigneeId,

                        page,
                        limit: PAGE_SIZE,

                        sortBy: selectedSort.sortBy,

                        sortOrder: selectedSort.sortOrder
                    },

                    controller.signal

                );

                if (controller.signal.aborted) return;

                const result = response.data;

                const lastPage = Math.max(
                    1,
                    result.pagination.totalPages
                );

                if (page > lastPage) {

                    setPage(lastPage);

                    return;
                }

                setTasks(result.tasks);

                setPagination(result.pagination);

                setError('');
                setIsLoading(false);

            } catch (error) {

                if (controller.signal.aborted) return;

                setError(getApiErrorMessage(error));

                setIsLoading(false);

            }
        };

        void loadTasks();

        return () => controller.abort();

    }, [
        workspace.id,
        projectId,
        debouncedSearch,
        isSearching,
        status,
        priority,
        assigneeId,
        selectedSort,
        page,
        reload,
        realtimeRevision
    ]);


    const prepareRequest = () => {

        setError('');
        setIsLoading(true);
    };


    const refreshTasks = () => {

        prepareRequest();

        setIsMembersLoading(true);
        setMembersError('');

        setReload(value => value + 1);

        onTasksChanged?.();
    };


    const changePage = (nextPage: number) => {

        if (
            nextPage < 1 ||
            nextPage > pagination.totalPages ||
            nextPage === page
        ) return;

        prepareRequest();

        setPage(nextPage);
    };


    const clearFilters = () => {

        prepareRequest();

        setSearch('');
        setStatus('ALL');
        setPriority('ALL');
        setAssigneeId('ALL');
        setSortIndex(0);
        setPage(1);

        setReload(value => value + 1);
    };

    const handleTaskSaved = () => {

        setShowCreateModal(false);
        setEditingTask(null);
        setAssigningTask(null);
        setStatusTask(null);

        refreshTasks();

    };

    const handleTaskDeleted = () => {

        setDeletingTask(null);

        refreshTasks();

    };

    const busy = isLoading || isSearching;

    const hasFilters =
        search.trim() !== '' ||
        status !== 'ALL' ||
        priority !== 'ALL' ||
        assigneeId !== 'ALL' ||
        sortIndex !== 0;

    const controlClass =
        'rounded-lg border border-slate-700 ' +
        'bg-slate-900 px-3 py-3 text-sm ' +
        'outline-none focus:border-indigo-500';


    return (

        <section className="space-y-5">

            {/* Header */}

            <div className="flex flex-wrap
                            items-center justify-between
                            gap-4">

                <div>

                    <h2 className="text-xl font-semibold">
                        Project tasks
                    </h2>

                    <p className="mt-1 text-sm
                                  text-slate-400">

                        View and organize tasks
                        within this project.

                    </p>

                </div>

                <div className="flex flex-wrap
                items-center gap-3">

                    <Button
                        variant="secondary"
                        disabled={busy}
                        onClick={refreshTasks}
                        aria-label="Refresh tasks"
                    >

                        <RefreshCw size={17} />

                    </Button>

                    {canCreate && (

                        <Button
                            onClick={() => setShowCreateModal(true)}
                        >

                            <Plus size={18} />

                            New task

                        </Button>

                    )}

                </div>

            </div>


            {/* Search and filters */}

            <div className="flex flex-wrap gap-3">

                <div className="relative min-w-48 flex-1">

                    <Search
                        size={18}
                        className="absolute left-3 top-1/2
                                   -translate-y-1/2
                                   text-slate-500"
                    />

                    <input
                        type="search"
                        aria-label="Search tasks"
                        placeholder="Search tasks..."
                        maxLength={200}
                        value={search}
                        onChange={event => {

                            const value = event.target.value;

                            if (
                                value.trim() !== search.trim()
                            ) {

                                prepareRequest();
                                setPage(1);
                            }

                            setSearch(value);
                        }}
                        className={`${controlClass}
                                    w-full pl-10`}
                    />

                </div>


                {/* Status filter */}

                <select
                    aria-label="Filter by status"
                    value={status}
                    onChange={event => {

                        prepareRequest();

                        setStatus(
                            event.target.value as
                            TaskStatus | 'ALL'
                        );

                        setPage(1);
                    }}
                    className={controlClass}
                >

                    <option value="ALL">
                        All statuses
                    </option>

                    {TASK_STATUSES.map(item => (

                        <option key={item} value={item}>

                            {TASK_STATUS_CONFIG[item].label}

                        </option>

                    ))}

                </select>


                {/* Priority filter */}

                <select
                    aria-label="Filter by priority"
                    value={priority}
                    onChange={event => {

                        prepareRequest();

                        setPriority(
                            event.target.value as
                            TaskPriority | 'ALL'
                        );

                        setPage(1);
                    }}
                    className={controlClass}
                >

                    <option value="ALL">
                        All priorities
                    </option>

                    {TASK_PRIORITIES.map(item => (

                        <option key={item} value={item}>

                            {TASK_PRIORITY_CONFIG[item].label}

                        </option>

                    ))}

                </select>


                {/* Assignee filter */}

                <select
                    aria-label="Filter by assignee"
                    value={assigneeId}
                    disabled={
                        isMembersLoading || !!membersError
                    }
                    onChange={event => {

                        prepareRequest();

                        setAssigneeId(event.target.value);

                        setPage(1);
                    }}
                    className={controlClass}
                >

                    <option value="ALL">

                        {isMembersLoading
                            ? 'Loading members...'
                            : 'All assignees'}

                    </option>

                    {members.map(member => (

                        <option
                            key={member.userId}
                            value={member.userId}
                        >

                            {member.user.name}

                        </option>

                    ))}

                </select>


                {/* Sorting */}

                <select
                    aria-label="Sort tasks"
                    value={sortIndex}
                    onChange={event => {

                        prepareRequest();

                        setSortIndex(
                            Number(event.target.value)
                        );

                        setPage(1);
                    }}
                    className={controlClass}
                >

                    {sortOptions.map((option, index) => (

                        <option key={index} value={index}>

                            {option.label}

                        </option>

                    ))}

                </select>


                {hasFilters && (

                    <Button
                        variant="secondary"
                        onClick={clearFilters}
                    >

                        Clear filters

                    </Button>

                )}

            </div>


            {membersError && (

                <p role="alert"
                    className="text-sm text-amber-400">

                    Unable to load assignee filters.
                    Refresh tasks to retry.

                </p>

            )}


            {/* Loading state */}

            {busy ? (

                <div className="flex items-center
                                justify-center gap-3
                                py-20 text-slate-400">

                    <LoaderCircle
                        size={24}
                        className="animate-spin"
                    />

                    Loading tasks...

                </div>


                /* Error state */

            ) : error ? (

                <div className="rounded-xl border
                                border-slate-800
                                bg-slate-900 p-8
                                text-center">

                    <p role="alert"
                        className="text-red-400">

                        {error}

                    </p>

                    <Button
                        className="mt-4"
                        onClick={refreshTasks}
                    >

                        Retry

                    </Button>

                </div>

            ) : (

                <>

                    <p className="text-sm text-slate-400">

                        {pagination.total === 0

                            ? '0 tasks'

                            : `Showing ${(page - 1) * PAGE_SIZE + 1
                            }-${(page - 1) * PAGE_SIZE +
                            tasks.length
                            } of ${pagination.total} tasks`}

                    </p>


                    {/* Empty state */}

                    {tasks.length === 0 ? (

                        <div className="rounded-xl border
                                        border-slate-800
                                        bg-slate-900 p-12
                                        text-center">

                            <ListTodo
                                size={44}
                                className="mx-auto
                                           text-slate-500"
                            />

                            <h3 className="mt-4 text-lg
                                           font-semibold">

                                {hasFilters
                                    ? 'No matching tasks'
                                    : 'No tasks yet'}

                            </h3>

                            <p className="mt-2 text-sm
                                          text-slate-400">

                                {hasFilters
                                    ? 'Try changing your filters.'
                                    : 'Tasks in this project will appear here.'}

                            </p>

                            {hasFilters && (

                                <Button
                                    className="mt-5"
                                    variant="secondary"
                                    onClick={clearFilters}
                                >

                                    Clear filters

                                </Button>

                            )}

                        </div>

                    ) : (

                        <div className="grid grid-cols-1
                                        gap-4 lg:grid-cols-2">

                            {tasks.map(task => (

                                <TaskCard
                                    key={task.id}
                                    task={task}
                                    workspaceId={workspace.id}

                                    canEdit={canEdit}

                                    canAssign={
                                        canAssign &&
                                        !isMembersLoading &&
                                        !membersError
                                    }

                                    canUpdateStatus={
                                        !!userId &&
                                        canUpdateTaskStatus(
                                            workspace.role,
                                            task.assigneeId,
                                            userId
                                        )
                                    }

                                    canDelete={canDelete}

                                    onEdit={setEditingTask}
                                    onAssign={setAssigningTask}
                                    onUpdateStatus={setStatusTask}
                                    onDelete={setDeletingTask}
                                />

                            ))}

                        </div>

                    )}


                    {/* Pagination */}

                    {pagination.totalPages > 1 && (

                        <div className="flex flex-wrap
                                        items-center
                                        justify-between
                                        gap-3 border-t
                                        border-slate-800 pt-5">

                            <Button
                                variant="secondary"
                                disabled={page === 1}
                                onClick={() =>
                                    changePage(page - 1)
                                }
                            >

                                <ChevronLeft size={17} />

                                Previous

                            </Button>

                            <p className="text-sm
                                          text-slate-400">

                                Page {page} of
                                {' '}{pagination.totalPages}

                            </p>

                            <Button
                                variant="secondary"
                                disabled={
                                    page >= pagination.totalPages
                                }
                                onClick={() =>
                                    changePage(page + 1)
                                }
                            >

                                Next

                                <ChevronRight size={17} />

                            </Button>

                        </div>

                    )}

                </>

            )}

            {/* Create task modal */}

            {showCreateModal && canCreate && (

                <TaskFormModal
                    workspaceId={workspace.id}
                    projectId={projectId}
                    onClose={() => setShowCreateModal(false)}
                    onSaved={handleTaskSaved}
                />

            )}


            {/* Edit task modal */}

            {editingTask && canEdit && (

                <TaskFormModal
                    key={editingTask.id}
                    workspaceId={workspace.id}
                    projectId={projectId}
                    task={editingTask}
                    onClose={() => setEditingTask(null)}
                    onSaved={handleTaskSaved}
                />

            )}

            {/* Assignment modal */}

            {assigningTask && canAssign &&
                !isMembersLoading && !membersError && (

                    <AssignTaskModal
                        key={assigningTask.id}
                        workspaceId={workspace.id}
                        projectId={projectId}
                        task={assigningTask}
                        members={members}
                        onClose={() => setAssigningTask(null)}
                        onSaved={handleTaskSaved}
                    />

                )}


            {/* Status update modal */}

            {statusTask && userId &&
                canUpdateTaskStatus(
                    workspace.role,
                    statusTask.assigneeId,
                    userId
                ) && (

                    <TaskStatusModal
                        key={statusTask.id}
                        workspaceId={workspace.id}
                        projectId={projectId}
                        task={statusTask}
                        onClose={() => setStatusTask(null)}
                        onSaved={handleTaskSaved}
                    />

                )}

            {/* Delete task modal */}

            {deletingTask && canDelete && (

                <DeleteTaskModal
                    key={deletingTask.id}
                    workspaceId={workspace.id}
                    projectId={projectId}
                    task={deletingTask}
                    onClose={() => setDeletingTask(null)}
                    onDeleted={handleTaskDeleted}
                />

            )}

        </section>

    );
}