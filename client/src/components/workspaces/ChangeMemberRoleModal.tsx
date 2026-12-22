import {
    useState,
    useEffect,
    useRef
} from 'react';

import { ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';

import Button from '../ui/Button';
import WorkspaceRoleBadge from './WorkspaceRoleBadge';

import type {
    WorkspaceMember,
    WorkspaceRole,
    AssignableWorkspaceRole
} from '../../types/workspace.types';

import {
    updateWorkspaceMemberRole
} from '../../services/workspace.service';

import {
    getAssignableRoles,
    canChangeMemberRole
} from '../../utils/workspacePermissions';

import {
    getApiErrorMessage
} from '../../utils/apiError';

interface Props {
    workspaceId: string;
    actorId: string;
    actorRole: WorkspaceRole;
    member: WorkspaceMember;
    onClose: () => void;
    onUpdated: (member: WorkspaceMember) => void;
}

const roleDescriptions: Record<
    AssignableWorkspaceRole,
    string
> = {
    ADMIN: 'Manage workspace settings, members and projects.',
    MANAGER: 'Manage projects, tasks and team assignments.',
    MEMBER: 'Participate in projects and collaborate on assigned tasks.'
};

export default function ChangeMemberRoleModal({
    workspaceId,
    actorId,
    actorRole,
    member,
    onClose,
    onUpdated
}: Props) {

    const dialogRef =
        useRef<HTMLDialogElement>(null);

    const [role, setRole] =
        useState<WorkspaceRole>(member.role);

    const [isUpdating, setIsUpdating] =
        useState(false);

    const [error, setError] = useState('');

    const availableRoles =
        getAssignableRoles(actorRole).filter(newRole =>
            canChangeMemberRole(
                actorRole,
                member.role,
                newRole,
                actorId,
                member.userId
            )
        );

    const canSubmit =
        role !== member.role &&
        role !== 'OWNER' &&
        availableRoles.includes(role);

    useEffect(() => {

        const dialog = dialogRef.current;

        dialog?.showModal();

        return () => {
            dialog?.close();
        };

    }, []);

    const handleUpdate = async () => {

        if (isUpdating || !canSubmit) return;

        setIsUpdating(true);
        setError('');

        try {

            const response =
                await updateWorkspaceMemberRole(
                    workspaceId,
                    member.userId,
                    { role }
                );

            toast.success(
                'Member role updated successfully'
            );

            onUpdated(response.data.member);

        } catch (error) {

            setError(getApiErrorMessage(error));
            setIsUpdating(false);
        }
    };

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="change-role-title"
            onCancel={event => {
                event.preventDefault();

                if (!isUpdating) onClose();
            }}
            className="fixed inset-0 m-auto
                       w-[calc(100%-2rem)] max-w-lg
                       rounded-2xl border border-slate-700
                       bg-slate-900 p-6 text-slate-100
                       shadow-2xl backdrop:bg-black/70"
        >

            <div className="flex h-12 w-12 items-center
                            justify-center rounded-xl
                            bg-indigo-500/10 text-indigo-400">

                <ShieldCheck size={25} />

            </div>

            <h2
                id="change-role-title"
                className="mt-4 text-xl font-semibold"
            >
                Change member role
            </h2>

            <p className="mt-2 text-sm text-slate-400">

                Update workspace permissions for
                {' '}<strong>{member.user.name}</strong>.

            </p>

            <div className="mt-4 flex items-center
                            justify-between rounded-lg
                            border border-slate-800
                            bg-slate-950 p-3">

                <span className="text-sm text-slate-400">
                    Current role
                </span>

                <WorkspaceRoleBadge role={member.role} />

            </div>

            <fieldset
                disabled={isUpdating}
                className="mt-5 space-y-3"
            >

                <legend className="mb-3 text-sm font-medium">
                    Select new role
                </legend>

                {availableRoles.map(option => (

                    <label
                        key={option}
                        className={`
                            flex cursor-pointer items-start
                            gap-3 rounded-xl border p-4
                            transition-colors
                            ${role === option
                                ? 'border-indigo-500 bg-indigo-500/10'
                                : 'border-slate-700 hover:border-slate-500'}
                        `}
                    >

                        <input
                            type="radio"
                            name="workspace-role"
                            value={option}
                            checked={role === option}
                            onChange={() => setRole(option)}
                            className="mt-1 accent-indigo-500"
                        />

                        <div>

                            <p className="text-sm font-medium">
                                {option}
                            </p>

                            <p className="mt-1 text-xs
                                          text-slate-400">

                                {roleDescriptions[option]}

                            </p>

                        </div>

                    </label>

                ))}

            </fieldset>

            {availableRoles.length === 0 && (

                <p className="mt-4 text-sm text-slate-400">
                    You cannot modify this member's role.
                </p>

            )}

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
                    disabled={isUpdating}
                    onClick={onClose}
                >
                    Cancel
                </Button>

                <Button
                    disabled={!canSubmit}
                    loading={isUpdating}
                    onClick={() => void handleUpdate()}
                >
                    Save changes
                </Button>

            </div>

        </dialog>
    );
}