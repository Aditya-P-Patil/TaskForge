import { Link } from 'react-router-dom';

import {
    CalendarDays,
    FolderKanban,
    Users,
    ArrowUpRight,
    RefreshCw,
    Circle,
    CircleCheck
} from 'lucide-react';

import TaskStatusBadge from './TaskStatusBadge';
import TaskPriorityBadge from './TaskPriorityBadge';

import type { MyTask } from '../../types/task.types';


interface Props {
    task: MyTask;
    canUpdateStatus: boolean;
    onUpdateStatus: (task: MyTask) => void;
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


export default function MyTaskCard({
    task,
    canUpdateStatus,
    onUpdateStatus
}: Props) {

    const workspace = task.project.workspace;

    const workspaceUrl =
        `/workspaces/${workspace.id}`;

    const projectUrl =
        `${workspaceUrl}/projects/${task.project.id}`;

    const taskUrl =
        `${projectUrl}/tasks/${task.id}`;

    const isCompleted = task.status === 'DONE';

    const StatusIcon = isCompleted
        ? CircleCheck
        : Circle;


    return (

        <article className="rounded-xl border
                            border-slate-800 bg-slate-900
                            p-5 transition-colors
                            hover:border-slate-700">

            {/* Task title */}

            <div className="flex items-start gap-3">

                <StatusIcon
                    size={20}
                    className={`mt-1 shrink-0 ${
                        isCompleted
                            ? 'text-emerald-400'
                            : 'text-slate-500'
                    }`}
                />

                <div className="min-w-0 flex-1">

                    <Link
                        to={taskUrl}
                        className="break-words
                                   font-semibold text-white
                                   transition-colors
                                   hover:text-indigo-400"
                    >

                        {task.title}

                    </Link>

                    <p className="mt-2 line-clamp-2
                                  break-words text-sm
                                  text-slate-400">

                        {task.description ||
                            'No description provided'}

                    </p>

                </div>

                <Link
                    to={taskUrl}
                    aria-label={`Open ${task.title}`}
                    className="shrink-0 text-slate-500
                               hover:text-indigo-400"
                >

                    <ArrowUpRight size={19} />

                </Link>

            </div>


            {/* Workspace and project */}

            <div className="mt-4 flex flex-wrap
                            items-center gap-2
                            text-xs text-slate-400">

                <Link
                    to={workspaceUrl}
                    className="flex items-center gap-2
                               hover:text-indigo-400"
                >

                    <Users size={14} />

                    {workspace.name}

                </Link>

                <span className="text-slate-600">/</span>

                <Link
                    to={projectUrl}
                    className="flex items-center gap-2
                               hover:text-indigo-400"
                >

                    <FolderKanban
                        size={15}
                        style={{
                            color: task.project.color
                        }}
                    />

                    {task.project.name}

                </Link>

            </div>


            {/* Status and priority */}

            <div className="mt-4 flex flex-wrap
                            items-center gap-2">

                <TaskStatusBadge
                    status={task.status}
                />

                <TaskPriorityBadge
                    priority={task.priority}
                />

            </div>


            {/* Due date and status action */}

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

                {canUpdateStatus && (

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

                        Update status

                    </button>

                )}

            </div>

        </article>

    );

}