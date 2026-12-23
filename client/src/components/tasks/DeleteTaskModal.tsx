import { useEffect, useRef, useState } from 'react';

import { Trash2 } from 'lucide-react';

import toast from 'react-hot-toast';

import Button from '../ui/Button';
import Input from '../ui/Input';

import { deleteTask } from '../../services/task.service';

import { getApiErrorMessage }
    from '../../utils/apiError';

import type { Task } from '../../types/task.types';


interface Props {
    workspaceId: string;
    projectId: string;
    task: Task;
    onClose: () => void;
    onDeleted: (taskId: string) => void;
}


export default function DeleteTaskModal({
    workspaceId,
    projectId,
    task,
    onClose,
    onDeleted
}: Props) {

    const dialogRef =
        useRef<HTMLDialogElement>(null);

    const [confirmation, setConfirmation] =
        useState('');

    const [isDeleting, setIsDeleting] =
        useState(false);

    const [error, setError] = useState('');


    const canDelete =
        confirmation === task.title;


    useEffect(() => {

        const dialog = dialogRef.current;

        dialog?.showModal();

        return () => dialog?.close();

    }, []);


    const handleDelete = async () => {

        if (!canDelete || isDeleting) return;

        setIsDeleting(true);
        setError('');

        try {

            await deleteTask(
                workspaceId,
                projectId,
                task.id
            );

            toast.success(
                'Task deleted successfully'
            );

            onDeleted(task.id);

        } catch (error) {

            setError(getApiErrorMessage(error));

            setIsDeleting(false);

        }

    };


    return (

        <dialog
            ref={dialogRef}
            aria-labelledby="delete-task-title"
            onCancel={event => {

                event.preventDefault();

                if (!isDeleting) onClose();

            }}
            className="fixed inset-0 m-auto
                       max-h-[90vh] w-[calc(100%-2rem)]
                       max-w-md overflow-y-auto
                       rounded-2xl border border-slate-700
                       bg-slate-900 p-6 text-slate-100
                       shadow-2xl backdrop:bg-black/70"
        >

            <div className="flex h-12 w-12
                            items-center justify-center
                            rounded-xl bg-red-500/10
                            text-red-400">

                <Trash2 size={24} />

            </div>


            <h2
                id="delete-task-title"
                className="mt-4 text-xl font-semibold"
            >

                Delete task?

            </h2>


            <p className="mt-3 text-sm
                          leading-relaxed text-slate-400">

                You are about to permanently delete
                the following task.

            </p>


            <div className="mt-4 rounded-lg
                            border border-slate-800
                            bg-slate-950 p-4">

                <p className="text-xs text-slate-500">
                    Task
                </p>

                <p className="mt-1 break-words
                              font-medium text-white">

                    {task.title}

                </p>

            </div>


            <p className="mt-4 text-sm text-red-400">

                This action cannot be undone.

            </p>


            <div className="mt-5">

                <Input
                    label="Type the task title to confirm"
                    placeholder={task.title}
                    value={confirmation}
                    disabled={isDeleting}
                    onChange={event => {

                        setConfirmation(event.target.value);
                        setError('');

                    }}
                    autoComplete="off"
                    autoFocus
                />

            </div>


            {error && (

                <p
                    role="alert"
                    className="mt-4 rounded-lg
                               bg-red-500/10 p-3
                               text-sm text-red-400"
                >

                    {error}

                </p>

            )}


            <div className="mt-6 flex justify-end gap-3
                            border-t border-slate-800 pt-5">

                <Button
                    variant="secondary"
                    disabled={isDeleting}
                    onClick={onClose}
                >

                    Cancel

                </Button>

                <Button
                    variant="danger"
                    loading={isDeleting}
                    disabled={!canDelete}
                    onClick={handleDelete}
                >

                    Delete task

                </Button>

            </div>

        </dialog>

    );
}