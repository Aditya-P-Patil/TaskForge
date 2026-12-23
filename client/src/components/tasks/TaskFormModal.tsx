import { useEffect, useRef } from 'react';

import {
    ListPlus,
    Pencil,
    X
} from 'lucide-react';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import toast from 'react-hot-toast';

import Button from '../ui/Button';
import Input from '../ui/Input';

import {
    taskFormSchema,
    type TaskFormData
} from '../../features/tasks/task.schema';

import {
    createTask,
    updateTask
} from '../../services/task.service';

import {
    TASK_STATUSES,
    TASK_PRIORITIES,
    TASK_STATUS_CONFIG,
    TASK_PRIORITY_CONFIG
} from '../../utils/taskConfig';

import { getApiErrorMessage }
    from '../../utils/apiError';

import type {
    Task,
    CreateTaskInput
} from '../../types/task.types';


interface Props {
    workspaceId: string;
    projectId: string;
    task?: Task;
    onClose: () => void;
    onSaved: (task: Task) => void;
}


const toDateInput = (value?: string | null) =>
    value ? value.slice(0, 10) : '';

const toISODate = (value: string) =>
    value ? `${value}T00:00:00.000Z` : null;


const controlClass =
    'w-full rounded-lg border border-slate-700 ' +
    'bg-slate-950 p-3 text-sm outline-none ' +
    'focus:border-indigo-500';


export default function TaskFormModal({
    workspaceId,
    projectId,
    task,
    onClose,
    onSaved
}: Props) {

    const isEditing = !!task;

    const dialogRef =
        useRef<HTMLDialogElement>(null);

    const {
        register,
        handleSubmit,
        setError,
        formState: {
            errors,
            isSubmitting
        }
    } = useForm<TaskFormData>({

        resolver: zodResolver(taskFormSchema),

        defaultValues: {
            title: task?.title ?? '',
            description: task?.description ?? '',
            status: task?.status ?? 'TO_DO',
            priority: task?.priority ?? 'MEDIUM',
            startDate: toDateInput(task?.startDate),
            dueDate: toDateInput(task?.dueDate)
        }

    });


    useEffect(() => {

        const dialog = dialogRef.current;

        dialog?.showModal();

        return () => dialog?.close();

    }, []);


    const onSubmit = async (data: TaskFormData) => {

        try {

            const input: CreateTaskInput = {

                title: data.title,
                description: data.description || null,
                status: data.status,
                priority: data.priority,
                startDate: toISODate(data.startDate),
                dueDate: toISODate(data.dueDate)

            };


            // Preserve unchanged timestamps

            if (task) {

                if (
                    data.startDate ===
                    toDateInput(task.startDate)
                ) {
                    input.startDate = task.startDate;
                }

                if (
                    data.dueDate ===
                    toDateInput(task.dueDate)
                ) {
                    input.dueDate = task.dueDate;
                }

            }


            const response = task

                ? await updateTask(
                    workspaceId,
                    projectId,
                    task.id,
                    input
                )

                : await createTask(
                    workspaceId,
                    projectId,
                    input
                );


            toast.success(
                isEditing
                    ? 'Task updated successfully'
                    : 'Task created successfully'
            );

            onSaved(response.data.task);

        } catch (error) {

            setError('root', {
                message: getApiErrorMessage(error)
            });

        }

    };


    return (

        <dialog
            ref={dialogRef}
            aria-labelledby="task-form-title"
            onCancel={event => {

                event.preventDefault();

                if (!isSubmitting) onClose();

            }}
            className="fixed inset-0 m-auto
                       max-h-[90vh] w-[calc(100%-2rem)]
                       max-w-xl overflow-y-auto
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

                    {isEditing
                        ? <Pencil size={24} />
                        : <ListPlus size={24} />}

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
                id="task-form-title"
                className="mt-4 text-xl font-semibold"
            >

                {isEditing ? 'Edit task' : 'Create task'}

            </h2>

            <p className="mt-2 text-sm text-slate-400">

                {isEditing
                    ? 'Update your task information.'
                    : 'Add a new task to this project.'}

            </p>


            <form
                onSubmit={handleSubmit(onSubmit)}
                className="mt-6 space-y-5"
            >

                {/* Task title */}

                <Input
                    label="Task title *"
                    placeholder="e.g. Implement authentication"
                    maxLength={200}
                    autoFocus
                    disabled={isSubmitting}
                    error={errors.title?.message}
                    {...register('title')}
                />


                {/* Description */}

                <div className="space-y-2">

                    <label
                        htmlFor="task-description"
                        className="text-sm font-medium
                                   text-slate-300"
                    >

                        Description (optional)

                    </label>

                    <textarea
                        id="task-description"
                        rows={4}
                        maxLength={5000}
                        disabled={isSubmitting}
                        placeholder="Describe this task..."
                        className={`${controlClass} resize-none`}
                        {...register('description')}
                    />

                    {errors.description && (

                        <p className="text-xs text-red-400">

                            {errors.description.message}

                        </p>

                    )}

                </div>


                {/* Status and priority */}

                <div className="grid gap-4 sm:grid-cols-2">

                    <div className="space-y-2">

                        <label
                            htmlFor="task-status"
                            className="text-sm font-medium"
                        >

                            Status

                        </label>

                        <select
                            id="task-status"
                            disabled={isSubmitting}
                            className={controlClass}
                            {...register('status')}
                        >

                            {TASK_STATUSES.map(status => (

                                <option
                                    key={status}
                                    value={status}
                                >

                                    {TASK_STATUS_CONFIG[status].label}

                                </option>

                            ))}

                        </select>

                        {errors.status && (

                            <p className="text-xs text-red-400">

                                {errors.status.message}

                            </p>

                        )}

                    </div>


                    <div className="space-y-2">

                        <label
                            htmlFor="task-priority"
                            className="text-sm font-medium"
                        >

                            Priority

                        </label>

                        <select
                            id="task-priority"
                            disabled={isSubmitting}
                            className={controlClass}
                            {...register('priority')}
                        >

                            {TASK_PRIORITIES.map(priority => (

                                <option
                                    key={priority}
                                    value={priority}
                                >

                                    {TASK_PRIORITY_CONFIG[priority].label}

                                </option>

                            ))}

                        </select>

                        {errors.priority && (

                            <p className="text-xs text-red-400">

                                {errors.priority.message}

                            </p>

                        )}

                    </div>

                </div>


                {/* Dates */}

                <div className="grid gap-4 sm:grid-cols-2">

                    <Input
                        type="date"
                        label="Start date"
                        disabled={isSubmitting}
                        error={errors.startDate?.message}
                        {...register('startDate')}
                    />

                    <Input
                        type="date"
                        label="Due date"
                        disabled={isSubmitting}
                        error={errors.dueDate?.message}
                        {...register('dueDate')}
                    />

                </div>


                {/* API errors */}

                {errors.root && (

                    <p
                        role="alert"
                        className="rounded-lg bg-red-500/10
                                   p-3 text-sm text-red-400"
                    >

                        {errors.root.message}

                    </p>

                )}


                {/* Actions */}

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
                    >

                        {isEditing
                            ? 'Save changes'
                            : 'Create task'}

                    </Button>

                </div>

            </form>

        </dialog>

    );
}