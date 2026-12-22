import {
    useState,
    useEffect,
    useRef
} from 'react';

import { UserMinus } from 'lucide-react';
import toast from 'react-hot-toast';

import Button from '../ui/Button';

import type {
    WorkspaceMember
} from '../../types/workspace.types';

import {
    removeWorkspaceMember
} from '../../services/workspace.service';

import {
    getApiErrorMessage
} from '../../utils/apiError';

interface Props {
    workspaceId: string;
    member: WorkspaceMember;
    onClose: () => void;
    onRemoved: (userId: string) => void;
}

export default function RemoveMemberModal({
    workspaceId,
    member,
    onClose,
    onRemoved
}: Props) {

    const dialogRef =
        useRef<HTMLDialogElement>(null);

    const [isRemoving, setIsRemoving] =
        useState(false);

    const [error, setError] = useState('');

    useEffect(() => {

        const dialog = dialogRef.current;

        dialog?.showModal();

        return () => {
            dialog?.close();
        };

    }, []);

    const handleRemove = async () => {

        if (isRemoving) return;

        setIsRemoving(true);
        setError('');

        try {

            await removeWorkspaceMember(
                workspaceId,
                member.user.id
            );

            toast.success(
                'Member removed successfully'
            );

            onRemoved(member.user.id);

        } catch (error) {

            setError(getApiErrorMessage(error));
            setIsRemoving(false);
        }
    };

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="remove-member-title"
            onCancel={event => {
                event.preventDefault();

                if (!isRemoving) onClose();
            }}
            className="fixed inset-0 m-auto
                       w-[calc(100%-2rem)] max-w-lg
                       rounded-2xl border border-slate-700
                       bg-slate-900 p-6 text-slate-100
                       shadow-2xl backdrop:bg-black/70"
        >

            <div className="flex h-12 w-12 items-center
                            justify-center rounded-xl
                            bg-red-500/10 text-red-400">

                <UserMinus size={25} />

            </div>

            <h2
                id="remove-member-title"
                className="mt-4 text-xl font-semibold"
            >
                Remove team member?
            </h2>

            <p className="mt-3 text-sm text-slate-400">

                Are you sure you want to remove
                {' '}<strong>{member.user.name}</strong>
                {' '}from this workspace?

            </p>

            <p className="mt-2 text-sm text-slate-400">
                This member will lose access to the
                workspace and its associated resources.
            </p>

            {error && (
                <p
                    role="alert"
                    className="mt-4 text-sm text-red-400"
                >
                    {error}
                </p>
            )}

            <div className="mt-6 flex flex-wrap
                            justify-end gap-3
                            border-t border-slate-800 pt-5">

                <Button
                    variant="secondary"
                    disabled={isRemoving}
                    onClick={onClose}
                >
                    Cancel
                </Button>

                <Button
                    variant="danger"
                    loading={isRemoving}
                    onClick={() => void handleRemove()}
                >
                    Remove member
                </Button>

            </div>

        </dialog>
    );
}