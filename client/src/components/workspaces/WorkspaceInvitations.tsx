import {
    useEffect,
    useState
} from 'react';

import {
    Mail,
    MailPlus,
    MailX,
    RefreshCw,
    LoaderCircle
} from 'lucide-react';

import Button from '../ui/Button';

import WorkspaceRoleBadge
    from './WorkspaceRoleBadge';

import CreateInvitationModal
    from './CreateInvitationModal';

import RevokeInvitationModal
    from './RevokeInvitationModal';

import type {
    Workspace
} from '../../types/workspace.types';

import type {
    Invitation,
    InvitationStatus
} from '../../types/invitation.types';

import {
    getWorkspaceInvitations
} from '../../services/invitation.service';

import {
    getApiErrorMessage
} from '../../utils/apiError';

import {
    canManageWorkspace,
    canInviteRole
} from '../../utils/workspacePermissions';

interface Props {
    workspace: Workspace;
}

type Filter = 'ALL' | InvitationStatus;

const statusStyles: Record<InvitationStatus, string> = {

    PENDING: 'bg-amber-500/10 text-amber-400',

    ACCEPTED: 'bg-emerald-500/10 text-emerald-400',

    REVOKED: 'bg-red-500/10 text-red-400',

    EXPIRED: 'bg-slate-800 text-slate-400'
};

export default function WorkspaceInvitations({
    workspace
}: Props) {

    const [invitations, setInvitations] =
        useState<Invitation[]>([]);

    const [isLoading, setIsLoading] =
        useState(true);

    const [error, setError] = useState('');

    const [reload, setReload] = useState(0);

    const [currentTime, setCurrentTime] = useState(
        () => Date.now()
    );

    const [filter, setFilter] =
        useState<Filter>('ALL');

    const [showCreateModal, setShowCreateModal] =
        useState(false);

    const [selectedInvitation, setSelectedInvitation] =
        useState<Invitation | null>(null);

    const canManage =
        canManageWorkspace(workspace.role);

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(Date.now());
        }, 1000);

        return () => clearInterval(timer);
    }, []);

    useEffect(() => {

        if (!canManage) return;

        let cancelled = false;

        const loadInvitations = async () => {

            try {

                const response =
                    await getWorkspaceInvitations(
                        workspace.id
                    );

                if (cancelled) return;

                setInvitations(
                    response.data.invitations
                );

            } catch (error) {

                if (cancelled) return;

                setError(getApiErrorMessage(error));

            } finally {

                if (!cancelled)
                    setIsLoading(false);
            }
        };

        void loadInvitations();

        return () => {
            cancelled = true;
        };

    }, [workspace.id, reload, canManage]);

    const refreshInvitations = () => {

        setError('');
        setIsLoading(true);
        setReload(value => value + 1);
    };

    const handleRevoked = () => {

        setSelectedInvitation(null);
        refreshInvitations();
    };

    const filteredInvitations =
        invitations.filter(invitation =>
            filter === 'ALL' ||
            invitation.status === filter
        );

    const pendingCount =
        invitations.filter(invitation =>
            invitation.status === 'PENDING'
        ).length;

    if (!canManage) {

        return (
            <p className="text-slate-400">
                You do not have permission
                to manage invitations.
            </p>
        );
    }

    return (
        <section className="space-y-5">

            <div className="flex flex-wrap
                            items-center justify-between
                            gap-4">

                <div>

                    <h2 className="text-xl font-semibold">
                        Workspace invitations
                    </h2>

                    <p className="mt-1 text-sm
                                  text-slate-400">

                        Invite people and manage
                        invitation history.

                    </p>

                </div>

                <div className="flex gap-3">

                    <Button
                        variant="secondary"
                        disabled={isLoading}
                        onClick={refreshInvitations}
                        aria-label="Refresh invitations"
                    >

                        <RefreshCw
                            size={17}
                            className={
                                isLoading
                                    ? 'animate-spin'
                                    : ''
                            }
                        />

                    </Button>

                    <Button
                        onClick={() =>
                            setShowCreateModal(true)
                        }
                    >
                        <MailPlus size={18} />
                        Invite member
                    </Button>

                </div>

            </div>

            <div className="grid grid-cols-2
                            gap-4 lg:grid-cols-4">

                {([
                    'PENDING',
                    'ACCEPTED',
                    'REVOKED',
                    'EXPIRED'
                ] as InvitationStatus[]).map(status => (

                    <div
                        key={status}
                        className="rounded-xl border
                                   border-slate-800
                                   bg-slate-900 p-4"
                    >

                        <p className="text-sm
                                      capitalize
                                      text-slate-400">

                            {status.toLowerCase()}

                        </p>

                        <p className="mt-2 text-2xl
                                      font-semibold">

                            {isLoading || error
                                ? '—'
                                : invitations.filter(
                                    invitation =>
                                        invitation.status
                                        === status
                                ).length}

                        </p>

                    </div>

                ))}

            </div>

            <div className="flex flex-wrap
                            items-center justify-between
                            gap-3">

                <p className="text-sm text-slate-400">

                    {isLoading || error
                        ? 'Invitation history'
                        : `${pendingCount} pending invitations`}

                </p>

                <select
                    aria-label="Filter invitations"
                    value={filter}
                    onChange={event =>
                        setFilter(
                            event.target.value as Filter
                        )
                    }
                    className="rounded-lg border
                               border-slate-700
                               bg-slate-900 px-4 py-2
                               text-sm outline-none
                               focus:border-indigo-500"
                >

                    <option value="ALL">
                        All invitations
                    </option>

                    <option value="PENDING">
                        Pending
                    </option>

                    <option value="ACCEPTED">
                        Accepted
                    </option>

                    <option value="REVOKED">
                        Revoked
                    </option>

                    <option value="EXPIRED">
                        Expired
                    </option>

                </select>

            </div>

            {isLoading ? (

                <div className="flex items-center
                                justify-center gap-3
                                py-16 text-slate-400">

                    <LoaderCircle
                        size={23}
                        className="animate-spin"
                    />

                    Loading invitations...

                </div>

            ) : error ? (

                <div className="rounded-xl border
                                border-slate-800
                                bg-slate-900 p-8
                                text-center">

                    <p className="text-red-400">
                        {error}
                    </p>

                    <Button
                        className="mt-4"
                        onClick={refreshInvitations}
                    >
                        Retry
                    </Button>

                </div>

            ) : filteredInvitations.length === 0 ? (

                <div className="rounded-xl border
                                border-slate-800
                                bg-slate-900 p-12
                                text-center">

                    <Mail
                        size={40}
                        className="mx-auto text-slate-500"
                    />

                    <h3 className="mt-4 font-semibold">
                        No invitations found
                    </h3>

                    <p className="mt-2 text-sm
                                  text-slate-400">

                        {filter === 'ALL'
                            ? 'Invite someone to get started.'
                            : 'No invitations match this filter.'}

                    </p>

                </div>

            ) : (

                <div className="divide-y
                                divide-slate-800
                                overflow-hidden
                                rounded-xl border
                                border-slate-800
                                bg-slate-900">

                    {filteredInvitations.map(invitation => {

                        const canRevoke =
                            invitation.status === 'PENDING' &&
                            new Date(
                                invitation.expiresAt
                            ).getTime() > currentTime &&
                            canInviteRole(
                                workspace.role,
                                invitation.role
                            );

                        return (

                            <div
                                key={invitation.id}
                                className="flex flex-wrap
                                           items-center
                                           gap-4 p-5"
                            >

                                <div className="flex h-11
                                                w-11 shrink-0
                                                items-center
                                                justify-center
                                                rounded-xl
                                                bg-indigo-500/10
                                                text-indigo-400">

                                    <Mail size={21} />

                                </div>

                                <div className="min-w-0
                                                flex-1">

                                    <p className="break-all
                                                  font-medium">

                                        {invitation.email}

                                    </p>

                                    <p className="mt-1
                                                  text-xs
                                                  text-slate-400">

                                        Invited by
                                        {' '}
                                        {invitation.invitedBy.name}

                                    </p>

                                </div>

                                <WorkspaceRoleBadge
                                    role={invitation.role}
                                />

                                <span className={`
                                    rounded px-2 py-1
                                    text-xs font-medium
                                    ${statusStyles[
                                    invitation.status
                                    ]}
                                `}>

                                    {invitation.status}

                                </span>

                                <div className="hidden
                                                w-32 text-xs
                                                text-slate-400
                                                lg:block">

                                    <p>Expires</p>

                                    <p className="mt-1">

                                        {new Date(
                                            invitation.expiresAt
                                        ).toLocaleDateString()}

                                    </p>

                                </div>

                                {canRevoke && (

                                    <button
                                        type="button"
                                        title="Revoke invitation"
                                        aria-label={
                                            `Revoke invitation for ${invitation.email}`
                                        }
                                        onClick={() =>
                                            setSelectedInvitation(
                                                invitation
                                            )
                                        }
                                        className="cursor-pointer
                                                   rounded-lg p-2
                                                   text-slate-500
                                                   hover:bg-red-500/10
                                                   hover:text-red-400"
                                    >

                                        <MailX size={19} />

                                    </button>

                                )}

                            </div>

                        );
                    })}

                </div>

            )}

            {showCreateModal && (

                <CreateInvitationModal
                    workspace={workspace}
                    onClose={() =>
                        setShowCreateModal(false)
                    }
                    onCreated={refreshInvitations}
                />

            )}

            {selectedInvitation && (

                <RevokeInvitationModal
                    workspaceId={workspace.id}
                    invitation={selectedInvitation}
                    onClose={() =>
                        setSelectedInvitation(null)
                    }
                    onRevoked={handleRevoked}
                />

            )}

        </section>
    );
}