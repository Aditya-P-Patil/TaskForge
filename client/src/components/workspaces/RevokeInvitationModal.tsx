import {
    useEffect,
    useRef,
    useState
} from 'react';

import { MailX } from 'lucide-react';
import toast from 'react-hot-toast';

import Button from '../ui/Button';

import type {
    Invitation
} from '../../types/invitation.types';

import {
    revokeInvitation
} from '../../services/invitation.service';

import {
    getApiErrorMessage
} from '../../utils/apiError';

interface Props {
    workspaceId: string;
    invitation: Invitation;
    onClose: () => void;
    onRevoked: () => void;
}

export default function RevokeInvitationModal({
    workspaceId,
    invitation,
    onClose,
    onRevoked
}: Props) {

    const dialogRef =
        useRef<HTMLDialogElement>(null);

    const [isRevoking, setIsRevoking] =
        useState(false);

    const [error, setError] = useState('');

    useEffect(() => {

        const dialog = dialogRef.current;

        dialog?.showModal();

        return () => {
            dialog?.close();
        };

    }, []);

    const handleRevoke = async () => {

        if (isRevoking) return;

        setIsRevoking(true);
        setError('');

        try {

            await revokeInvitation(
                workspaceId,
                invitation.id
            );

            toast.success(
                'Invitation revoked successfully'
            );

            onRevoked();

        } catch (error) {

            setError(getApiErrorMessage(error));
            setIsRevoking(false);
        }
    };

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="revoke-title"
            onCancel={event => {
                event.preventDefault();

                if (!isRevoking) onClose();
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

                <MailX size={25} />

            </div>

            <h2
                id="revoke-title"
                className="mt-4 text-xl font-semibold"
            >
                Revoke invitation?
            </h2>

            <p className="mt-3 break-words
                          text-sm text-slate-400">

                Are you sure you want to revoke the
                invitation sent to
                {' '}<strong>{invitation.email}</strong>?

            </p>

            <p className="mt-2 text-sm text-slate-400">

                The existing invitation link will
                no longer work.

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
                    disabled={isRevoking}
                    onClick={onClose}
                >
                    Cancel
                </Button>

                <Button
                    variant="danger"
                    loading={isRevoking}
                    onClick={() => void handleRevoke()}
                >
                    Revoke invitation
                </Button>

            </div>

        </dialog>
    );
}