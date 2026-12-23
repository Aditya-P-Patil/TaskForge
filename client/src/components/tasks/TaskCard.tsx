import { Link } from 'react-router-dom';

import {
    CalendarDays,
    Circle,
    CircleCheck,
    UserRound,
    Pencil,
    UserRoundPlus,
    RefreshCw,
    Trash2
} from 'lucide-react';

import TaskStatusBadge from './TaskStatusBadge';
import TaskPriorityBadge from './TaskPriorityBadge';

import type { Task } from '../../types/task.types';

interface Props {
    task: Task;

    workspaceId?: string;

    canEdit?: boolean;
    canAssign?: boolean;
    canUpdateStatus?: boolean;
    canDelete?: boolean;

    onEdit?: (task: Task) => void;
    onAssign?: (task: Task) => void;
    onUpdateStatus?: (task: Task) => void;
    onDelete?: (task: Task) => void;
}

const formatDate = (date: string) => {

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

export default function TaskCard({
    task,
    workspaceId,

    canEdit = false,
    canAssign = false,
    canUpdateStatus = false,
    canDelete = false,

    onEdit,
    onAssign,
    onUpdateStatus,
    onDelete
}: Props) {

    const isCompleted = task.status === 'DONE';

    const StatusIcon = isCompleted
        ? CircleCheck
        : Circle;

    const initials = task.assignee?.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(word => word[0])
        .join('')
        .toUpperCase();

    return (

        <article className="rounded-xl border
                            border-slate-800 bg-slate-900
                            p-5 transition-colors
                            hover:border-slate-700">

            <div className="flex items-start gap-3">

                <StatusIcon
                    size={20}
                    className={`mt-1 shrink-0 ${isCompleted
                        ? 'text-emerald-400'
                        : 'text-slate-500'
                        }`}
                />

                <div className="min-w-0 flex-1">

                    <h3 className="break-words
               font-semibold text-white">

                        {workspaceId ? (

                            <Link
                                to={`/workspaces/${workspaceId}/projects/${task.projectId}/tasks/${task.id}`}
                                className="transition-colors
                       hover:text-indigo-400"
                            >

                                {task.title}

                            </Link>

                        ) : (

                            task.title

                        )}

                    </h3>

                    <p className="mt-2 line-clamp-2
                                  break-words text-sm
                                  text-slate-400">

                        {task.description ||
                            'No description provided'}

                    </p>

                </div>

            </div>

            <div className="mt-4 flex flex-wrap
                            items-center gap-2">

                <TaskStatusBadge status={task.status} />

                <TaskPriorityBadge priority={task.priority} />

            </div>

            <div className="mt-4 flex flex-wrap
                            items-center justify-between
                            gap-3 border-t
                            border-slate-800 pt-4">

                <div className="flex items-center gap-2
                                text-xs text-slate-400">

                    <CalendarDays size={15} />

                    {task.dueDate
                        ? formatDate(task.dueDate)
                        : 'No due date'}

                </div>

                <div className="flex items-center gap-2">

                    {task.assignee ? (

                        <>

                            {task.assignee.avatarUrl ? (

                                <img
                                    src={task.assignee.avatarUrl}
                                    alt=""
                                    className="h-8 w-8
                                               rounded-full
                                               object-cover"
                                />

                            ) : (

                                <div className="flex h-8 w-8
                                                items-center
                                                justify-center
                                                rounded-full
                                                bg-indigo-500/15
                                                text-xs font-medium
                                                text-indigo-300">

                                    {initials}

                                </div>

                            )}

                            <span className="text-xs
                                             text-slate-300">

                                {task.assignee.name}

                            </span>

                        </>

                    ) : (

                        <>

                            <UserRound
                                size={17}
                                className="text-slate-500"
                            />

                            <span className="text-xs
                                             text-slate-500">

                                Unassigned

                            </span>

                        </>

                    )}

                </div>

            </div>

            {(
                (canEdit && onEdit) ||
                (canAssign && onAssign) ||
                (canUpdateStatus && onUpdateStatus) ||
                (canDelete && onDelete)
            ) && (

                    <div className="mt-4 flex flex-wrap
                    items-center gap-4
                    border-t border-slate-800 pt-4">

                        {canEdit && onEdit && (

                            <button
                                type="button"
                                onClick={() => onEdit(task)}
                                className="flex cursor-pointer
                           items-center gap-2
                           text-sm text-slate-400
                           transition-colors
                           hover:text-indigo-400"
                            >

                                <Pencil size={15} />

                                Edit

                            </button>

                        )}


                        {canAssign && onAssign && (

                            <button
                                type="button"
                                onClick={() => onAssign(task)}
                                className="flex cursor-pointer
                           items-center gap-2
                           text-sm text-slate-400
                           transition-colors
                           hover:text-indigo-400"
                            >

                                <UserRoundPlus size={15} />

                                {task.assigneeId
                                    ? 'Reassign'
                                    : 'Assign'}

                            </button>

                        )}


                        {canUpdateStatus && onUpdateStatus && (

                            <button
                                type="button"
                                onClick={() => onUpdateStatus(task)}
                                className="flex cursor-pointer
                           items-center gap-2
                           text-sm text-slate-400
                           transition-colors
                           hover:text-indigo-400"
                            >

                                <RefreshCw size={15} />

                                Status

                            </button>

                        )}

                        {canDelete && onDelete && (

                            <button
                                type="button"
                                onClick={() => onDelete(task)}
                                className="flex cursor-pointer
                   items-center gap-2
                   text-sm text-red-400
                   transition-colors
                   hover:text-red-300"
                            >

                                <Trash2 size={15} />

                                Delete

                            </button>

                        )}

                    </div>

                )}

        </article>

    );
}