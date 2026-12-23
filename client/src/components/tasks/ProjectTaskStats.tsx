import {
    TASK_STATUSES,
    TASK_PRIORITIES,
    TASK_STATUS_CONFIG,
    TASK_PRIORITY_CONFIG
} from '../../utils/taskConfig';

import type { TaskStats } from '../../types/task.types';

interface Props {
    stats: TaskStats;
}

export default function ProjectTaskStats({
    stats
}: Props) {

    return (
        <section className="mt-6 rounded-xl border
                            border-slate-800
                            bg-slate-900 p-6">

            <h2 className="text-lg font-semibold">
                Task statistics
            </h2>

            {/* Completion progress */}

            <div className="mt-6">

                <div className="flex items-center
                                justify-between text-sm">

                    <span className="text-slate-400">
                        Project completion
                    </span>

                    <span className="font-semibold
                                     text-emerald-400">
                        {stats.completionPercentage}%
                    </span>

                </div>

                <div
                    role="progressbar"
                    aria-label="Project completion"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={stats.completionPercentage}
                    className="mt-3 h-3 overflow-hidden
                               rounded-full bg-slate-800"
                >
                    <div
                        className="h-full rounded-full
                                   bg-emerald-500
                                   transition-all duration-300"
                        style={{
                            width: `${stats.completionPercentage}%`
                        }}
                    />
                </div>

                <p className="mt-3 text-sm text-slate-400">

                    {stats.completed} of {stats.total} tasks completed

                </p>

            </div>

            {/* Important metrics */}

            <div className="mt-6 grid gap-4 sm:grid-cols-2">

                <div className="rounded-lg border
                                border-slate-800 p-4">

                    <p className="text-sm text-slate-400">
                        Overdue tasks
                    </p>

                    <p className="mt-2 text-2xl
                                  font-semibold text-red-400">
                        {stats.overdue}
                    </p>

                </div>

                <div className="rounded-lg border
                                border-slate-800 p-4">

                    <p className="text-sm text-slate-400">
                        Unassigned tasks
                    </p>

                    <p className="mt-2 text-2xl
                                  font-semibold text-amber-400">
                        {stats.unassigned}
                    </p>

                </div>

            </div>

            {/* Task distributions */}

            <div className="mt-6 grid gap-6 lg:grid-cols-2">

                <div className="rounded-lg border
                                border-slate-800 p-4">

                    <h3 className="font-medium">
                        Tasks by status
                    </h3>

                    <div className="mt-4 space-y-4">

                        {TASK_STATUSES.map(status => (

                            <div
                                key={status}
                                className="flex items-center
                                           justify-between text-sm"
                            >

                                <span className="text-slate-400">
                                    {TASK_STATUS_CONFIG[status].label}
                                </span>

                                <span className="font-semibold">
                                    {stats.byStatus[status]}
                                </span>

                            </div>

                        ))}

                    </div>

                </div>

                <div className="rounded-lg border
                                border-slate-800 p-4">

                    <h3 className="font-medium">
                        Tasks by priority
                    </h3>

                    <div className="mt-4 space-y-4">

                        {TASK_PRIORITIES.map(priority => (

                            <div
                                key={priority}
                                className="flex items-center
                                           justify-between text-sm"
                            >

                                <span className="text-slate-400">
                                    {TASK_PRIORITY_CONFIG[priority].label}
                                </span>

                                <span className="font-semibold">
                                    {stats.byPriority[priority]}
                                </span>

                            </div>

                        ))}

                    </div>

                </div>

            </div>

        </section>
    );
}