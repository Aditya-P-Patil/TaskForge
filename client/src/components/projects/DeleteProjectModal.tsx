import {
    useEffect,
    useRef,
    useState
} from 'react';

import { Trash2 } from 'lucide-react';

import toast from 'react-hot-toast';

import Button from '../ui/Button';
import Input from '../ui/Input';

import { deleteProject }
    from '../../services/project.service';

import { getApiErrorMessage }
    from '../../utils/apiError';

import type {
    Project
} from '../../types/project.types';

interface Props {
    project: Project;
    onClose: () => void;
    onDeleted: (projectId: string) => void;
}

export default function DeleteProjectModal({
    project,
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
        confirmation === project.name;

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

            await deleteProject(
                project.workspaceId,
                project.id
            );

            toast.success('Project deleted successfully');

            onDeleted(project.id);

        } catch (error) {

            setError(getApiErrorMessage(error));

            setIsDeleting(false);
        }
    };

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="delete-project-title"
            onCancel={event => {

                event.preventDefault();

                if (!isDeleting) onClose();
            }}
            className="fixed inset-0 m-auto
                       w-[calc(100%-2rem)] max-w-md
                       rounded-2xl border border-slate-700
                       bg-slate-900 p-6 text-slate-100
                       shadow-2xl backdrop:bg-black/70"
        >

            <div className="flex h-12 w-12 items-center
                            justify-center rounded-xl
                            bg-red-500/10 text-red-400">

                <Trash2 size={24} />

            </div>

            <h2
                id="delete-project-title"
                className="mt-4 text-xl font-semibold"
            >
                Delete project?
            </h2>

            <p className="mt-3 break-words text-sm
                          leading-relaxed text-slate-400">

                You are about to permanently delete

                <strong className="text-white">
                    {' '}{project.name}
                </strong>.

                This action cannot be undone.

            </p>

            <div className="mt-5">

                <Input
                    label="Type the project name to confirm"
                    placeholder={project.name}
                    value={confirmation}
                    disabled={isDeleting}
                    onChange={event =>
                        setConfirmation(event.target.value)
                    }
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
                    Delete project
                </Button>

            </div>

        </dialog>
    );
}