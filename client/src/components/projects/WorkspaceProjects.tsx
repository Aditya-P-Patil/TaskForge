import {
    useEffect,
    useState
} from 'react';

import {
    Search,
    FolderKanban,
    RefreshCw,
    LoaderCircle,
    ChevronLeft,
    ChevronRight,
    Plus
} from 'lucide-react';

import Button from '../ui/Button';
import ProjectCard from './ProjectCard';

import toast from 'react-hot-toast';

import ProjectFormModal from './ProjectFormModal';

import DeleteProjectModal from './DeleteProjectModal';

import { hasPermission }
    from '../../utils/workspacePermissions';

import { useDebounce }
    from '../../hooks/useDebounce';

import {
    getProjects,
    updateProject
} from '../../services/project.service';

import { getApiErrorMessage }
    from '../../utils/apiError';

import type {
    Workspace
} from '../../types/workspace.types';

import type {
    Project,
    ProjectStatus,
    ProjectPagination,
    ProjectSortBy,
    ProjectSortOrder
} from '../../types/project.types';

interface Props {
    workspace: Workspace;
    onProjectsChanged: () => void;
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
        label: 'Name A-Z',
        sortBy: 'name',
        sortOrder: 'asc'
    },
    {
        label: 'Name Z-A',
        sortBy: 'name',
        sortOrder: 'desc'
    },
    {
        label: 'Due date',
        sortBy: 'dueDate',
        sortOrder: 'asc'
    }
] as const satisfies readonly {
    label: string;
    sortBy: ProjectSortBy;
    sortOrder: ProjectSortOrder;
}[];

export default function WorkspaceProjects({
    workspace,
    onProjectsChanged
}: Props) {

    const [projects, setProjects] =
        useState<Project[]>([]);

    const [pagination, setPagination] =
        useState<ProjectPagination>({
            page: 1,
            limit: PAGE_SIZE,
            total: 0,
            totalPages: 0
        });

    const [search, setSearch] = useState('');

    const [status, setStatus] =
        useState<ProjectStatus | 'ALL'>('ALL');

    const [sortIndex, setSortIndex] = useState(0);

    const [page, setPage] = useState(1);

    const [reload, setReload] = useState(0);

    const [isLoading, setIsLoading] =
        useState(true);

    const [error, setError] = useState('');

    const [isCreateOpen, setIsCreateOpen] =
        useState(false);

    const [editingProject, setEditingProject] =
        useState<Project | null>(null);

    const [deletingProject, setDeletingProject] =
        useState<Project | null>(null);

    const [updatingProjectId, setUpdatingProjectId] =
        useState<string | null>(null);

    const canCreate = hasPermission(
        workspace.role,
        'PROJECT_CREATE'
    );

    const canEdit = hasPermission(
        workspace.role,
        'PROJECT_UPDATE'
    );

    const canDelete = hasPermission(
        workspace.role,
        'PROJECT_DELETE'
    );

    const debouncedSearch =
        useDebounce(search.trim(), 400);

    const isSearching =
        search.trim() !== debouncedSearch;

    const selectedSort = sortOptions[sortIndex];

    useEffect(() => {

        if (isSearching) return;

        const controller = new AbortController();

        const loadProjects = async () => {

            try {

                const response = await getProjects(
                    workspace.id,
                    {
                        search:
                            debouncedSearch || undefined,

                        status:
                            status === 'ALL'
                                ? undefined
                                : status,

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

                setProjects(result.projects);

                setPagination(result.pagination);

                setError('');
                setIsLoading(false);

            } catch (error) {

                if (controller.signal.aborted) return;

                setError(getApiErrorMessage(error));

                setIsLoading(false);
            }
        };

        void loadProjects();

        return () => controller.abort();

    }, [
        workspace.id,
        debouncedSearch,
        isSearching,
        status,
        selectedSort,
        page,
        reload
    ]);

    const prepareRequest = () => {

        setError('');
        setIsLoading(true);
    };

    const refreshProjects = () => {

        prepareRequest();

        setReload(value => value + 1);
    };

    const handleProjectSaved = () => {

        setIsCreateOpen(false);
        setEditingProject(null);

        refreshProjects();
        onProjectsChanged();
    };

    const handleProjectDeleted = () => {

        setDeletingProject(null);

        refreshProjects();
        onProjectsChanged();
    };

    const handleToggleArchive = async (
        project: Project
    ) => {

        if (!canEdit || updatingProjectId) return;

        setUpdatingProjectId(project.id);

        const isArchived =
            project.status === 'ARCHIVED';

        try {

            await updateProject(
                workspace.id,
                project.id,
                {
                    status: isArchived
                        ? 'PLANNING'
                        : 'ARCHIVED'
                }
            );

            toast.success(
                isArchived
                    ? 'Project restored to Planning'
                    : 'Project archived successfully'
            );

            refreshProjects();

        } catch (error) {

            toast.error(getApiErrorMessage(error));

        } finally {

            setUpdatingProjectId(null);
        }
    };

    const changePage = (nextPage: number) => {

        if (
            nextPage < 1 ||
            nextPage > pagination.totalPages
        ) return;

        prepareRequest();

        setPage(nextPage);
    };

    const clearFilters = () => {

        if (
            search === '' &&
            status === 'ALL' &&
            sortIndex === 0 &&
            page === 1
        ) return;

        prepareRequest();

        setSearch('');
        setStatus('ALL');
        setSortIndex(0);
        setPage(1);

        setReload(value => value + 1);
    };

    const busy = isLoading || isSearching;

    const hasFilters =
        search.trim() !== '' ||
        status !== 'ALL' ||
        sortIndex !== 0;

    const controlClass =
        'rounded-lg border border-slate-700 ' +
        'bg-slate-900 px-3 py-3 text-sm ' +
        'outline-none focus:border-indigo-500';

    return (
        <section className="space-y-5">

            <div className="flex flex-wrap items-center
                            justify-between gap-4">

                <div>

                    <h2 className="text-xl font-semibold">
                        Projects
                    </h2>

                    <p className="mt-1 text-sm
                                  text-slate-400">

                        Manage projects in {workspace.name}.

                    </p>

                </div>

                <div className="flex gap-3">

                    <Button
                        variant="secondary"
                        disabled={busy || !!updatingProjectId}
                        onClick={refreshProjects}
                        aria-label="Refresh projects"
                    >
                        <RefreshCw size={17} />
                    </Button>

                    {canCreate && (

                        <Button
                            disabled={!!updatingProjectId}
                            onClick={() => setIsCreateOpen(true)}
                        >

                            <Plus size={18} />

                            New project

                        </Button>

                    )}

                </div>

            </div>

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
                        aria-label="Search projects"
                        placeholder="Search projects..."
                        maxLength={100}
                        value={search}
                        onChange={event => {

                            const value = event.target.value;

                            if (value.trim() !== search.trim()) {

                                prepareRequest();

                                setPage(1);
                            }

                            setSearch(value);
                        }}
                        className={`${controlClass}
                                    w-full pl-10`}
                    />

                </div>

                <select
                    aria-label="Filter by status"
                    value={status}
                    onChange={event => {

                        prepareRequest();

                        setStatus(
                            event.target.value as
                            ProjectStatus | 'ALL'
                        );

                        setPage(1);
                    }}
                    className={controlClass}
                >

                    <option value="ALL">
                        All statuses
                    </option>

                    <option value="PLANNING">
                        Planning
                    </option>

                    <option value="ACTIVE">
                        Active
                    </option>

                    <option value="ON_HOLD">
                        On hold
                    </option>

                    <option value="COMPLETED">
                        Completed
                    </option>

                    <option value="ARCHIVED">
                        Archived
                    </option>

                </select>

                <select
                    aria-label="Sort projects"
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

            {busy ? (

                <div className="flex items-center
                                justify-center gap-3
                                py-20 text-slate-400">

                    <LoaderCircle
                        size={24}
                        className="animate-spin"
                    />

                    Loading projects...

                </div>

            ) : error ? (

                <div className="rounded-xl border
                                border-slate-800
                                bg-slate-900 p-8
                                text-center">

                    <p role="alert" className="text-red-400">
                        {error}
                    </p>

                    <Button
                        className="mt-4"
                        onClick={refreshProjects}
                    >
                        Retry
                    </Button>

                </div>

            ) : (

                <>

                    <p className="text-sm text-slate-400">

                        {pagination.total === 0
                            ? '0 projects'
                            : `Showing ${(page - 1) * PAGE_SIZE + 1
                            }-${(page - 1) * PAGE_SIZE +
                            projects.length
                            } of ${pagination.total} projects`
                        }

                    </p>

                    {projects.length === 0 ? (

                        <div className="rounded-xl border
                                        border-slate-800
                                        bg-slate-900 p-12
                                        text-center">

                            <FolderKanban
                                size={44}
                                className="mx-auto
                                           text-slate-500"
                            />

                            <h3 className="mt-4 text-lg
                                           font-semibold">

                                {hasFilters
                                    ? 'No matching projects'
                                    : 'No projects yet'}

                            </h3>

                            <p className="mt-2 text-sm
                                          text-slate-400">

                                {hasFilters
                                    ? 'Try changing your search or filters.'
                                    : 'Projects in this workspace will appear here.'}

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

                            {!hasFilters && canCreate && (

                                <Button
                                    className="mt-5"
                                    onClick={() => setIsCreateOpen(true)}
                                >

                                    <Plus size={18} />

                                    Create first project

                                </Button>

                            )}

                        </div>

                    ) : (

                        <div className="grid grid-cols-1
                                        gap-4 sm:grid-cols-2
                                        xl:grid-cols-3">

                            {projects.map(project => (

                                <ProjectCard
                                    key={project.id}
                                    project={project}
                                    canEdit={canEdit}
                                    canDelete={canDelete}
                                    isUpdating={!!updatingProjectId}
                                    onEdit={() => setEditingProject(project)}
                                    onDelete={() => setDeletingProject(project)}
                                    onToggleArchive={() =>
                                        void handleToggleArchive(project)
                                    }
                                />

                            ))}

                        </div>

                    )}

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

            {isCreateOpen && canCreate && (

                <ProjectFormModal
                    workspaceId={workspace.id}
                    onClose={() => setIsCreateOpen(false)}
                    onSaved={handleProjectSaved}
                />

            )}

            {editingProject && canEdit && (

                <ProjectFormModal
                    key={editingProject.id}
                    workspaceId={workspace.id}
                    project={editingProject}
                    onClose={() => setEditingProject(null)}
                    onSaved={handleProjectSaved}
                />

            )}

            {deletingProject && canDelete && (

                <DeleteProjectModal
                    project={deletingProject}
                    onClose={() => setDeletingProject(null)}
                    onDeleted={handleProjectDeleted}
                />

            )}

        </section>
    );
}