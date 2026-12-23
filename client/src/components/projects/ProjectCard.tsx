import {
    FolderKanban,
    CalendarDays,
    UserRound,
    Pencil,
    Trash2,
    Archive,
    ArchiveRestore,
    ArrowRight
} from 'lucide-react';

import { Link } from 'react-router-dom';

import type {
    Project
} from '../../types/project.types';

import ProjectStatusBadge
    from './ProjectStatusBadge';

interface Props {
    project: Project;
    canEdit: boolean;
    canDelete: boolean;
    isUpdating: boolean;
    onEdit: () => void;
    onDelete: () => void;
    onToggleArchive: () => void;
}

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

export default function ProjectCard({
    project,
    canEdit,
    canDelete,
    isUpdating,
    onEdit,
    onDelete,
    onToggleArchive
}: Props) {

    return (
        <article
            className="flex min-w-0 flex-col
                       rounded-xl border border-slate-800
                       bg-slate-900 p-5
                       transition-colors
                       hover:border-slate-600"
        >

            <div className="flex items-center
                            justify-between gap-3">

                <div
                    style={{
                        backgroundColor: `${project.color}20`,
                        color: project.color
                    }}
                    className="flex h-12 w-12 shrink-0
                               items-center justify-center
                               rounded-xl"
                >
                    <FolderKanban size={24} />
                </div>

                <ProjectStatusBadge
                    status={project.status}
                />

            </div>

            {(canEdit || canDelete) && (

                <div className="mt-3 flex justify-end gap-1">

                    {canEdit && (

                        <>

                            <button
                                type="button"
                                title="Edit project"
                                aria-label={`Edit ${project.name}`}
                                disabled={isUpdating}
                                onClick={onEdit}
                                className="cursor-pointer rounded-lg
                               p-2 text-slate-400
                               hover:bg-indigo-500/10
                               hover:text-indigo-400
                               disabled:opacity-50"
                            >
                                <Pencil size={17} />
                            </button>

                            <button
                                type="button"
                                title={
                                    project.status === 'ARCHIVED'
                                        ? 'Restore project'
                                        : 'Archive project'
                                }
                                aria-label={
                                    `${project.status === 'ARCHIVED'
                                        ? 'Restore'
                                        : 'Archive'} ${project.name}`
                                }
                                disabled={isUpdating}
                                onClick={onToggleArchive}
                                className="cursor-pointer rounded-lg
                               p-2 text-slate-400
                               hover:bg-amber-500/10
                               hover:text-amber-400
                               disabled:opacity-50"
                            >

                                {project.status === 'ARCHIVED'
                                    ? <ArchiveRestore size={17} />
                                    : <Archive size={17} />
                                }

                            </button>

                        </>

                    )}

                    {canDelete && (

                        <button
                            type="button"
                            title="Delete project"
                            aria-label={`Delete ${project.name}`}
                            disabled={isUpdating}
                            onClick={onDelete}
                            className="cursor-pointer rounded-lg
                           p-2 text-slate-400
                           hover:bg-red-500/10
                           hover:text-red-400
                           disabled:opacity-50"
                        >
                            <Trash2 size={17} />
                        </button>

                    )}

                </div>

            )}

            <h3 className="mt-4 break-words
               text-lg font-semibold">

                <Link
                    to={`/workspaces/${project.workspaceId}/projects/${project.id}`}
                    className="transition-colors
                   hover:text-indigo-400"
                >
                    {project.name}
                </Link>

            </h3>

            <p className="mt-2 line-clamp-2
                          min-h-10 break-words
                          text-sm text-slate-400">

                {project.description ||
                    'No description provided'}

            </p>

            <div className="mt-5 grid grid-cols-2
                            gap-3 border-t
                            border-slate-800 pt-4">

                <div>
                    <p className="text-xs text-slate-500">
                        Start date
                    </p>

                    <p className="mt-1 text-sm
                                  text-slate-300">

                        {formatDate(project.startDate)}

                    </p>
                </div>

                <div>
                    <p className="text-xs text-slate-500">
                        Due date
                    </p>

                    <p className="mt-1 flex items-center
                                  gap-1.5 text-sm
                                  text-slate-300">

                        <CalendarDays size={14} />

                        {formatDate(project.dueDate)}

                    </p>
                </div>

            </div>

            <div className="mt-auto pt-5">

                <div className="flex items-center
                                gap-2 border-t
                                border-slate-800 pt-4">

                    <div className="flex h-8 w-8 shrink-0
                                    items-center justify-center
                                    rounded-full
                                    bg-indigo-500/10
                                    text-indigo-400">

                        <UserRound size={16} />

                    </div>

                    <div className="min-w-0">

                        <p className="text-xs text-slate-500">
                            Created by
                        </p>

                        <p className="truncate text-sm
                                      font-medium">

                            {project.createdBy.name}

                        </p>

                    </div>

                </div>

            </div>

            <Link
                to={`/workspaces/${project.workspaceId}/projects/${project.id}`}
                className="mt-5 flex items-center
               justify-between rounded-lg
               border border-slate-700
               px-4 py-2.5 text-sm font-medium
               text-indigo-400 transition-colors
               hover:border-indigo-500
               hover:bg-indigo-500/10"
            >

                Open project

                <ArrowRight size={17} />

            </Link>

        </article>
    );
}