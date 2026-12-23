import { useEffect, useRef, useState } from 'react';

import { UserRoundPlus, X } from 'lucide-react';

import toast from 'react-hot-toast';

import Button from '../ui/Button';

import { assignTask } from '../../services/task.service';

import { getApiErrorMessage }
    from '../../utils/apiError';

import type { Task } from '../../types/task.types';

import type { WorkspaceMember }
    from '../../types/workspace.types';


interface Props {
    workspaceId: string;
    projectId: string;
    task: Task;
    members: WorkspaceMember[];
    onClose: () => void;
    onSaved: (task: Task) => void;
}


export default function AssignTaskModal({
    workspaceId,
    projectId,
    task,
    members,
    onClose,
    onSaved
}: Props) {

    const dialogRef =
        useRef<HTMLDialogElement>(null);

    const [assigneeId, setAssigneeId] =
        useState(task.assigneeId ?? '');

    const [isSubmitting, setIsSubmitting] =
        useState(false);

    const [error, setError] = useState('');


    const canSubmit =
        assigneeId !== (task.assigneeId ?? '') &&
        (
            assigneeId === '' ||
            members.some(
                member => member.userId === assigneeId
            )
        );


    useEffect(() => {

        const dialog = dialogRef.current;

        dialog?.showModal();

        return () => dialog?.close();

    }, []);


    const handleAssign = async () => {

        if (isSubmitting || !canSubmit) return;

        setIsSubmitting(true);
        setError('');

        try {

            const response = await assignTask(
                workspaceId,
                projectId,
                task.id,
                {
                    assigneeId: assigneeId || null
                }
            );

            toast.success(
                assigneeId
                    ? 'Task assigned successfully'
                    : 'Task unassigned successfully'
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
            aria-labelledby="assign-task-title"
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

                    <UserRoundPlus size={24} />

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
                id="assign-task-title"
                className="mt-4 text-xl font-semibold"
            >

                Assign task

            </h2>

            <p className="mt-2 text-sm text-slate-400">

                Select a workspace member to assign
                this task to.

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

                <p className="mt-2 text-xs
                              text-slate-400">

                    Current assignee:
                    {' '}
                    {task.assignee?.name ?? 'Unassigned'}

                </p>

            </div>


            <form
                className="mt-5 space-y-5"
                onSubmit={event => {

                    event.preventDefault();

                    void handleAssign();

                }}
            >

                <div className="space-y-2">

                    <label
                        htmlFor="task-assignee"
                        className="text-sm font-medium"
                    >

                        Assignee

                    </label>

                    <select
                        id="task-assignee"
                        value={assigneeId}
                        disabled={isSubmitting}
                        onChange={event => {

                            setAssigneeId(event.target.value);
                            setError('');

                        }}
                        className="w-full rounded-lg
                                   border border-slate-700
                                   bg-slate-950 p-3 text-sm
                                   outline-none
                                   focus:border-indigo-500"
                    >

                        <option value="">
                            Unassigned
                        </option>

                        {task.assigneeId &&
                            !members.some(
                                member =>
                                    member.userId === task.assigneeId
                            ) && (

                                <option
                                    value={task.assigneeId}
                                    disabled
                                >
                                    Previous assignee (unavailable)
                                </option>

                            )}

                        {members.map(member => (

                            <option
                                key={member.userId}
                                value={member.userId}
                            >

                                {member.user.name}
                                {' — '}
                                {member.user.email}

                            </option>

                        ))}

                    </select>

                    <p className="text-xs text-slate-500">

                        Select Unassigned to remove
                        the current assignee.

                    </p>

                </div>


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

                        Save assignment

                    </Button>

                </div>

            </form>

        </dialog>

    );
}