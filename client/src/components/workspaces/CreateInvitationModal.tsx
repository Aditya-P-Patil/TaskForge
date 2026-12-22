import {
    useEffect,
    useRef,
    useState
} from 'react';

import {
    MailPlus,
    Copy,
    CheckCircle2,
    X
} from 'lucide-react';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import toast from 'react-hot-toast';

import Button from '../ui/Button';
import Input from '../ui/Input';

import type {
    Workspace
} from '../../types/workspace.types';

import type {
    InvitationRole
} from '../../types/invitation.types';

import {
    createInvitationSchema,
    type InvitationFormData
} from '../../features/workspaces/invitation.schema';

import {
    createInvitation
} from '../../services/invitation.service';

import {
    canInviteRole
} from '../../utils/workspacePermissions';

import {
    getApiErrorMessage
} from '../../utils/apiError';

interface Props {
    workspace: Workspace;
    onClose: () => void;
    onCreated: () => void;
}

const roles: {
    value: InvitationRole;
    label: string;
    description: string;
}[] = [
    {
        value: 'MEMBER',
        label: 'Member',
        description: 'Collaborate on projects and tasks'
    },
    {
        value: 'MANAGER',
        label: 'Manager',
        description: 'Manage projects and team tasks'
    },
    {
        value: 'ADMIN',
        label: 'Admin',
        description: 'Manage workspace members and settings'
    }
];

export default function CreateInvitationModal({
    workspace,
    onClose,
    onCreated
}: Props) {

    const dialogRef =
        useRef<HTMLDialogElement>(null);

    const [invitationLink, setInvitationLink] =
        useState('');

    const [copied, setCopied] = useState(false);

    const {
        register,
        handleSubmit,
        setError,
        clearErrors,
        formState: { errors, isSubmitting }
    } = useForm<InvitationFormData>({

        resolver: zodResolver(createInvitationSchema),

        defaultValues: {
            email: '',
            role: 'MEMBER'
        }
    });

    useEffect(() => {

        const dialog = dialogRef.current;

        dialog?.showModal();

        return () => {
            dialog?.close();
        };

    }, []);

    const onSubmit = async (
        data: InvitationFormData
    ) => {

        clearErrors('root');

        try {

            const response =
                await createInvitation(
                    workspace.id,
                    data
                );

            setInvitationLink(
                response.data.invitationLink
            );

            toast.success(
                'Invitation created successfully'
            );

            onCreated();

        } catch (error) {

            setError('root', {
                message: getApiErrorMessage(error)
            });
        }
    };

    const handleCopy = async () => {

        try {

            await navigator.clipboard.writeText(
                invitationLink
            );

            setCopied(true);

            toast.success('Invitation link copied');

        } catch {

            toast.error(
                'Unable to copy. Copy the link manually.'
            );
        }
    };

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="invitation-title"
            onCancel={event => {
                event.preventDefault();

                if (!isSubmitting && !invitationLink)
                    onClose();
            }}
            className="fixed inset-0 m-auto
                       max-h-[90vh] w-[calc(100%-2rem)]
                       max-w-lg overflow-y-auto
                       rounded-2xl border border-slate-700
                       bg-slate-900 p-6 text-slate-100
                       shadow-2xl backdrop:bg-black/70"
        >

            {!invitationLink && (

                <button
                    type="button"
                    aria-label="Close invitation"
                    disabled={isSubmitting}
                    onClick={onClose}
                    className="absolute right-5 top-5
                               cursor-pointer text-slate-400
                               hover:text-white"
                >
                    <X size={22} />
                </button>

            )}

            <div className="flex h-12 w-12 items-center
                            justify-center rounded-xl
                            bg-indigo-500/10 text-indigo-400">

                {invitationLink
                    ? <CheckCircle2 size={26} />
                    : <MailPlus size={26} />}

            </div>

            <h2
                id="invitation-title"
                className="mt-4 text-xl font-semibold"
            >
                {invitationLink
                    ? 'Invitation created'
                    : 'Invite a team member'}
            </h2>

            {invitationLink ? (

                <div className="mt-4 space-y-5">

                    <p className="text-sm text-slate-400">
                        Share this invitation link with
                        the invited user.
                    </p>

                    <div>

                        <label
                            htmlFor="invitation-link"
                            className="text-sm font-medium"
                        >
                            Invitation link
                        </label>

                        <input
                            id="invitation-link"
                            readOnly
                            value={invitationLink}
                            onFocus={event =>
                                event.target.select()
                            }
                            className="mt-2 w-full
                                       rounded-lg border
                                       border-slate-700
                                       bg-slate-950 p-3
                                       text-sm text-indigo-400"
                        />

                    </div>

                    <Button
                        className="w-full"
                        onClick={() => void handleCopy()}
                    >

                        {copied
                            ? <CheckCircle2 size={18} />
                            : <Copy size={18} />}

                        {copied
                            ? 'Link copied'
                            : 'Copy invitation link'}

                    </Button>

                    <div className="rounded-lg border
                                    border-amber-500/20
                                    bg-amber-500/10 p-3
                                    text-sm text-amber-400">

                        Save this link before closing.
                        It cannot be retrieved later.

                    </div>

                    <Button
                        variant="secondary"
                        className="w-full"
                        onClick={onClose}
                    >
                        Done
                    </Button>

                </div>

            ) : (

                <form
                    noValidate
                    onSubmit={handleSubmit(onSubmit)}
                    className="mt-5 space-y-5"
                >

                    <p className="text-sm text-slate-400">

                        Invite someone to collaborate
                        in {workspace.name}.

                    </p>

                    <Input
                        label="Email address"
                        type="email"
                        placeholder="teammate@example.com"
                        error={errors.email?.message}
                        {...register('email')}
                    />

                    <fieldset className="space-y-3">

                        <legend className="mb-3
                                           text-sm font-medium">

                            Workspace role

                        </legend>

                        {roles.filter(role =>
                            canInviteRole(
                                workspace.role,
                                role.value
                            )
                        ).map(role => (

                            <label
                                key={role.value}
                                className="flex cursor-pointer
                                           items-start gap-3
                                           rounded-lg border
                                           border-slate-700
                                           p-3 hover:border-indigo-500"
                            >

                                <input
                                    type="radio"
                                    value={role.value}
                                    {...register('role')}
                                    className="mt-1
                                               accent-indigo-500"
                                />

                                <div>

                                    <p className="text-sm
                                                  font-medium">

                                        {role.label}

                                    </p>

                                    <p className="mt-1 text-xs
                                                  text-slate-400">

                                        {role.description}

                                    </p>

                                </div>

                            </label>

                        ))}

                    </fieldset>

                    {errors.role?.message && (
                        <p className="text-sm text-red-400">
                            {errors.role.message}
                        </p>
                    )}

                    {errors.root?.message && (

                        <p
                            role="alert"
                            className="rounded-lg
                                       bg-red-500/10 p-3
                                       text-sm text-red-400"
                        >

                            {errors.root.message}

                        </p>

                    )}

                    <div className="flex flex-wrap
                                    justify-end gap-3
                                    border-t border-slate-800
                                    pt-5">

                        <Button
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
                            Generate invitation
                        </Button>

                    </div>

                </form>

            )}

        </dialog>
    );
}