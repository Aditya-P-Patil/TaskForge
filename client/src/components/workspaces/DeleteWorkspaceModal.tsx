import {
    useState,
    useEffect,
    useRef
} from 'react';

import { TriangleAlert } from 'lucide-react';

import toast from 'react-hot-toast';

import Button from '../ui/Button';
import Input from '../ui/Input';

import type {
    Workspace
} from '../../types/workspace.types';

import {
    deleteWorkspace
} from '../../services/workspace.service';

import {
    getApiErrorMessage
} from '../../utils/apiError';

interface Props {
    workspace: Workspace;
    onClose: () => void;
    onDeleted: () => void;
}

export default function DeleteWorkspaceModal({
    workspace,
    onClose,
    onDeleted
}: Props) {

    const dialogRef = useRef<HTMLDialogElement>(null);

    const [confirmation, setConfirmation] = useState('');
    const [isDeleting, setIsDeleting] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {

        const dialog = dialogRef.current;

        dialog?.showModal();

        return () => {
            dialog?.close();
        };

    }, []);

    const handleDelete = async () => {

        if (
            confirmation !== workspace.name ||
            workspace.role !== 'OWNER' ||
            isDeleting
        ) return;

        setIsDeleting(true);
        setError('');

        try {

            await deleteWorkspace(workspace.id);

            toast.success('Workspace deleted successfully');

            onDeleted();

        } catch (error) {

            setError(getApiErrorMessage(error));
            setIsDeleting(false);
        }
    };

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="delete-workspace-title"
            onCancel={event => {

                event.preventDefault();

                if (!isDeleting) onClose();
            }}
            className="fixed inset-0 m-auto
                       max-h-[90vh] w-[calc(100%-2rem)]
                       max-w-lg overflow-y-auto
                       rounded-2xl border border-slate-700
                       bg-slate-900 p-6 text-slate-100
                       shadow-2xl backdrop:bg-black/70"
        >

            <div className="flex h-12 w-12 items-center
                            justify-center rounded-xl
                            bg-red-500/10 text-red-400">

                <TriangleAlert size={26} />

            </div>

            <h2
                id="delete-workspace-title"
                className="mt-4 text-xl font-semibold"
            >
                Delete workspace?
            </h2>

            <p className="mt-3 text-sm text-slate-400">

                You are about to permanently delete
                {' '}<strong>{workspace.name}</strong>.
                This action cannot be undone.

            </p>

            <form
                className="mt-6 space-y-5"
                onSubmit={event => {

                    event.preventDefault();

                    void handleDelete();
                }}
            >

                <p className="text-sm text-slate-300">

                    Type <strong>{workspace.name}</strong>
                    {' '}to confirm deletion.

                </p>

                <Input
                    label="Workspace name"
                    placeholder={workspace.name}
                    value={confirmation}
                    disabled={isDeleting}
                    autoComplete="off"
                    onChange={event =>
                        setConfirmation(event.target.value)
                    }
                />

                {error && (
                    <p
                        role="alert"
                        className="text-sm text-red-400"
                    >
                        {error}
                    </p>
                )}

                <div className="flex flex-wrap
                                justify-end gap-3
                                border-t border-slate-800 pt-5">

                    <Button
                        variant="secondary"
                        disabled={isDeleting}
                        onClick={onClose}
                    >
                        Cancel
                    </Button>

                    <Button
                        type="submit"
                        variant="danger"
                        loading={isDeleting}
                        disabled={
                            confirmation !== workspace.name
                        }
                    >
                        Delete workspace
                    </Button>

                </div>

            </form>

        </dialog>
    );
}