import { useEffect, useRef, useState } from 'react';

import { RefreshCw, X } from 'lucide-react';

import toast from 'react-hot-toast';

import Button from '../ui/Button';
import TaskStatusBadge from './TaskStatusBadge';

import { updateTaskStatus }
    from '../../services/task.service';

import {
    TASK_STATUSES,
    TASK_STATUS_CONFIG
} from '../../utils/taskConfig';

import { getApiErrorMessage }
    from '../../utils/apiError';

import type {
    Task,
    TaskStatus
} from '../../types/task.types';


interface Props {
    workspaceId: string;
    projectId: string;
    task: Task;
    onClose: () => void;
    onSaved: (task: Task) => void;
}


export default function TaskStatusModal({
    workspaceId,
    projectId,
    task,
    onClose,
    onSaved
}: Props) {

    const dialogRef =
        useRef<HTMLDialogElement>(null);

    const [status, setStatus] =
        useState<TaskStatus>(task.status);

    const [isSubmitting, setIsSubmitting] =
        useState(false);

    const [error, setError] = useState('');


    const canSubmit = status !== task.status;


    useEffect(() => {

        const dialog = dialogRef.current;

        dialog?.showModal();

        return () => dialog?.close();

    }, []);


    const handleUpdate = async () => {

        if (isSubmitting || !canSubmit) return;

        setIsSubmitting(true);
        setError('');

        try {

            const response = await updateTaskStatus(
                workspaceId,
                projectId,
                task.id,
                { status }
            );

            toast.success(
                'Task status updated successfully'
            );

            onSaved(response.data.task);

        } catch (error) {

            setError(getApiErrorMessage(error));

        } finally {

            setIsSubmitting(false);

        }

    };


    return (

        <dialog
            ref={dialogRef}
            aria-labelledby="task-status-title"
            onCancel={event => {

                event.preventDefault();

                if (!isSubmitting) onClose();

            }}
            className="fixed inset-0 m-auto
                       max-h-[90vh] w-[calc(100%-2rem)]
                       max-w-md overflow-y-auto
                       rounded-2xl border border-slate-700
                       bg-slate-900 p-6 text-slate-100
                       shadow-2xl backdrop:bg-black/70"
        >

            <div className="flex items-start
                            justify-between">

                <div className="flex h-12 w-12
                                items-center justify-center
                                rounded-xl bg-indigo-500/10
                                text-indigo-400">

                    <RefreshCw size={24} />

                </div>

                <button
                    type="button"
                    aria-label="Close dialog"
                    disabled={isSubmitting}
                    onClick={onClose}
                    className="cursor-pointer
                               text-slate-400
                               hover:text-white
                               disabled:opacity-50"
                >

                    <X size={22} />

                </button>

            </div>


            <h2
                id="task-status-title"
                className="mt-4 text-xl font-semibold"
            >

                Update task status

            </h2>

            <p className="mt-2 text-sm text-slate-400">

                Change the current progress of this task.

            </p>


            <div className="mt-5 rounded-lg
                            border border-slate-800
                            bg-slate-950 p-4">

                <p className="text-xs text-slate-500">
                    Task
                </p>

                <p className="mt-1 break-words
                              font-medium">

                    {task.title}

                </p>

                <div className="mt-3">

                    <TaskStatusBadge status={task.status} />

                </div>

            </div>


            <form
                className="mt-5 space-y-5"
                onSubmit={event => {

                    event.preventDefault();

                    void handleUpdate();

                }}
            >

                <div className="space-y-2">

                    <label
                        htmlFor="new-task-status"
                        className="text-sm font-medium"
                    >

                        New status

                    </label>

                    <select
                        id="new-task-status"
                        value={status}
                        disabled={isSubmitting}
                        onChange={event => {

                            setStatus(
                                event.target.value as TaskStatus
                            );

                            setError('');

                        }}
                        className="w-full rounded-lg
                                   border border-slate-700
                                   bg-slate-950 p-3 text-sm
                                   outline-none
                                   focus:border-indigo-500"
                    >

                        {TASK_STATUSES.map(item => (

                            <option key={item} value={item}>

                                {TASK_STATUS_CONFIG[item].label}

                            </option>

                        ))}

                    </select>

                </div>


                {status === 'DONE' &&
                    task.status !== 'DONE' && (

                    <p className="rounded-lg
                                  bg-emerald-500/10
                                  p-3 text-sm
                                  text-emerald-400">

                        This task will be marked as completed.

                    </p>

                )}


                {task.status === 'DONE' &&
                    status !== 'DONE' && (

                    <p className="rounded-lg
                                  bg-amber-500/10
                                  p-3 text-sm
                                  text-amber-400">

                        This will reopen the completed task.

                    </p>

                )}


                {error && (

                    <p
                        role="alert"
                        className="rounded-lg bg-red-500/10
                                   p-3 text-sm text-red-400"
                    >

                        {error}

                    </p>

                )}


                <div className="flex justify-end gap-3
                                border-t border-slate-800
                                pt-5">

                    <Button
                        type="button"
                        variant="secondary"
                        disabled={isSubmitting}
                        onClick={onClose}
                    >

                        Cancel

                    </Button>

                    <Button
                        type="submit"
                        loading={isSubmitting}
                        disabled={!canSubmit}
                    >

                        Update status

                    </Button>

                </div>

            </form>

        </dialog>

    );
}