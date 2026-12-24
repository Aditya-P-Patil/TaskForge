import { useEffect, useState } from 'react';

import {
    Search,
    ListTodo,
    RefreshCw,
    LoaderCircle,
    ChevronLeft,
    ChevronRight
} from 'lucide-react';

import Button from '../../components/ui/Button';

import MyTaskCard
    from '../../components/tasks/MyTaskCard';

import TaskStatusModal
    from '../../components/tasks/TaskStatusModal';

import { useAppSelector } from '../../hooks/useRedux';

import { useDebounce } from '../../hooks/useDebounce';

import { getMyTasks } from '../../services/task.service';

import { getApiErrorMessage }
    from '../../utils/apiError';

import {
    TASK_STATUSES,
    TASK_PRIORITIES,
    TASK_STATUS_CONFIG,
    TASK_PRIORITY_CONFIG
} from '../../utils/taskConfig';

import type {
    MyTask,
    TaskStatus,
    TaskPriority,
    TaskPagination,
    TaskSortBy,
    TaskSortOrder
} from '../../types/task.types';

import {
    useMyTasksRevision
} from '../../hooks/useTaskScopeRevision';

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
    }

] as const satisfies readonly {
    label: string;
    sortBy: TaskSortBy;
    sortOrder: TaskSortOrder;
}[];


export default function MyTasksPage() {

    const userId = useAppSelector(
        state => state.auth.user?.id
    );

    return (

        <MyTasks
            key={userId}
            userId={userId ?? ''}
        />

    );

}


function MyTasks({
    userId
}: {
    userId: string;
}) {

    const [tasks, setTasks] =
        useState<MyTask[]>([]);

    const [statusTask, setStatusTask] =
        useState<MyTask | null>(null);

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

    const [sortIndex, setSortIndex] = useState(0);

    const [page, setPage] = useState(1);

    const [reload, setReload] = useState(0);

    const [isLoading, setIsLoading] =
        useState(true);

    const [error, setError] = useState('');


    const debouncedSearch =
        useDebounce(search.trim(), 400);

    const isSearching =
        search.trim() !== debouncedSearch;

    const selectedSort = sortOptions[sortIndex];

    const realtimeRevision =
        useMyTasksRevision(Boolean(userId));


    // Fetch assigned tasks

    useEffect(() => {

        if (isSearching) return;

        const controller = new AbortController();

        const loadTasks = async () => {

            try {

                const response = await getMyTasks(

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
        userId,
        debouncedSearch,
        isSearching,
        status,
        priority,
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

        setReload(value => value + 1);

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

        setSortIndex(0);

        setPage(1);

        setReload(value => value + 1);

    };


    const handleTaskSaved = () => {

        setStatusTask(null);

        refreshTasks();

    };


    const busy = isLoading || isSearching;

    const hasFilters =
        search.trim() !== '' ||
        status !== 'ALL' ||
        priority !== 'ALL' ||
        sortIndex !== 0;


    const controlClass =
        'rounded-lg border border-slate-700 ' +
        'bg-slate-900 px-3 py-3 text-sm ' +
        'outline-none focus:border-indigo-500';


    return (

        <section className="space-y-6">

            {/* Page header */}

            <div className="flex flex-wrap
                            items-center justify-between
                            gap-4">

                <div>

                    <h1 className="text-2xl
                                   font-bold text-white">

                        My Tasks

                    </h1>

                    <p className="mt-2 text-sm
                                  text-slate-400">

                        Manage tasks assigned to you
                        across all workspaces.

                    </p>

                </div>

                <Button
                    variant="secondary"
                    disabled={busy}
                    onClick={refreshTasks}
                >

                    <RefreshCw size={17} />

                    Refresh

                </Button>

            </div>


            {/* Search and filters */}

            <div className="flex flex-wrap gap-3">

                {/* Search */}

                <div className="relative min-w-48 flex-1">

                    <Search
                        size={18}
                        className="absolute left-3 top-1/2
                                   -translate-y-1/2
                                   text-slate-500"
                    />

                    <input
                        type="search"
                        aria-label="Search assigned tasks"
                        placeholder="Search your tasks..."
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


                {/* Sorting */}

                <select
                    aria-label="Sort assigned tasks"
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


            {/* Loading state */}

            {busy ? (

                <div className="flex items-center
                                justify-center gap-3
                                py-20 text-slate-400">

                    <LoaderCircle
                        size={24}
                        className="animate-spin"
                    />

                    Loading your tasks...

                </div>


                /* Error state */

            ) : error ? (

                <div className="rounded-xl border
                                border-slate-800
                                bg-slate-900 p-8
                                text-center">

                    <p
                        role="alert"
                        className="text-red-400"
                    >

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

                    {/* Result count */}

                    <p className="text-sm text-slate-400">

                        {pagination.total === 0

                            ? '0 assigned tasks'

                            : `Showing ${(page - 1) * PAGE_SIZE + 1
                            }-${(page - 1) * PAGE_SIZE +
                            tasks.length
                            } of ${pagination.total
                            } assigned tasks`
                        }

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
                                    : 'No assigned tasks'}

                            </h3>

                            <p className="mt-2 text-sm
                                          text-slate-400">

                                {hasFilters

                                    ? 'Try changing your filters.'

                                    : 'Tasks assigned to you will appear here.'
                                }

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

                                <MyTaskCard
                                    key={task.id}
                                    task={task}
                                    canUpdateStatus={
                                        !!userId &&
                                        task.assigneeId === userId
                                    }
                                    onUpdateStatus={setStatusTask}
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


            {/* Status update modal */}

            {statusTask &&
                userId &&
                statusTask.assigneeId === userId && (

                    <TaskStatusModal
                        key={statusTask.id}
                        workspaceId={
                            statusTask.project.workspace.id
                        }
                        projectId={statusTask.project.id}
                        task={statusTask}
                        onClose={() => setStatusTask(null)}
                        onSaved={handleTaskSaved}
                    />

                )}

        </section>

    );

}