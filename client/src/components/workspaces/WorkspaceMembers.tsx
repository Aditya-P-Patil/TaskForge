import {
    useEffect,
    useState
} from 'react';

import {
    Search,
    Users,
    UserMinus,
    UserPlus,
    RefreshCw,
    LoaderCircle,
    ShieldCheck
} from 'lucide-react';

import Button from '../ui/Button';

import WorkspaceRoleBadge
    from './WorkspaceRoleBadge';

import RemoveMemberModal
    from './RemoveMemberModal';

import ChangeMemberRoleModal
    from './ChangeMemberRoleModal';

import type {
    Workspace,
    WorkspaceMember
} from '../../types/workspace.types';

import {
    getWorkspaceMembers
} from '../../services/workspace.service';

import {
    getApiErrorMessage
} from '../../utils/apiError';

import {
    canManageWorkspace,
    canRemoveMember,
    canChangeMemberRole,
    getAssignableRoles
} from '../../utils/workspacePermissions';

interface Props {
    workspace: Workspace;
    userId: string;
    onMembersChanged: () => void;
    onInvite: () => void;
}

export default function WorkspaceMembers({
    workspace,
    userId,
    onMembersChanged,
    onInvite
}: Props) {

    const [members, setMembers] =
        useState<WorkspaceMember[]>([]);

    const [search, setSearch] = useState('');

    const [isLoading, setIsLoading] =
        useState(true);

    const [error, setError] = useState('');

    const [reload, setReload] = useState(0);

    const [selectedMember, setSelectedMember] =
        useState<WorkspaceMember | null>(null);

    const [roleMember, setRoleMember] =
        useState<WorkspaceMember | null>(null);

    useEffect(() => {

        let cancelled = false;

        const loadMembers = async () => {

            try {

                const response =
                    await getWorkspaceMembers(
                        workspace.id
                    );

                if (cancelled) return;

                setMembers(response.data.members);

            } catch (error) {

                if (cancelled) return;

                setError(getApiErrorMessage(error));

            } finally {

                if (!cancelled) {
                    setIsLoading(false);
                }
            }
        };

        void loadMembers();

        return () => {
            cancelled = true;
        };

    }, [workspace.id, reload]);

    const refreshMembers = () => {

        setError('');
        setIsLoading(true);
        setReload(value => value + 1);
    };

    const handleRemoved = (removedUserId: string) => {

        setMembers(previous =>
            previous.filter(
                member =>
                    member.user.id !== removedUserId
            )
        );

        setSelectedMember(null);

        refreshMembers();
        onMembersChanged();
    };

    const handleRoleUpdated = (
        updatedMember: WorkspaceMember
    ) => {

        setMembers(previous =>
            previous.map(member =>
                member.userId === updatedMember.userId
                    ? updatedMember
                    : member
            )
        );

        setRoleMember(null);

        refreshMembers();
        onMembersChanged();
    };

    const filteredMembers = members.filter(member => {

        const query = search.trim().toLowerCase();

        return (
            member.user.name.toLowerCase()
                .includes(query) ||

            member.user.email.toLowerCase()
                .includes(query)
        );
    });

    const canManage =
        canManageWorkspace(workspace.role);

    return (
        <section className="space-y-5">

            <div className="flex flex-wrap items-center
                            justify-between gap-4">

                <div>

                    <h2 className="text-xl font-semibold">
                        Team members
                    </h2>

                    <p className="mt-1 text-sm
                                  text-slate-400">
                        Manage people in {workspace.name}.
                    </p>

                </div>

                <div className="flex gap-3">

                    <Button
                        variant="secondary"
                        disabled={isLoading}
                        onClick={() => {
                            refreshMembers();
                            onMembersChanged();
                        }}
                        aria-label="Refresh members"
                    >
                        <RefreshCw size={17} />
                    </Button>

                    {canManage && (

                        <Button onClick={onInvite}>

                            <UserPlus size={18} />
                            Invite member

                        </Button>

                    )}

                </div>

            </div>

            <div className="relative">

                <Search
                    size={18}
                    className="absolute left-3 top-1/2
                               -translate-y-1/2
                               text-slate-500"
                />

                <input
                    type="search"
                    aria-label="Search members"
                    placeholder="Search by name or email..."
                    value={search}
                    onChange={event =>
                        setSearch(event.target.value)
                    }
                    className="w-full rounded-lg border
                               border-slate-700
                               bg-slate-900 py-3 pl-10 pr-4
                               text-sm outline-none
                               focus:border-indigo-500"
                />

            </div>

            {isLoading ? (

                <div className="flex items-center
                                justify-center gap-3
                                py-16 text-slate-400">

                    <LoaderCircle
                        size={23}
                        className="animate-spin"
                    />

                    Loading members...

                </div>

            ) : error ? (

                <div className="rounded-xl border
                                border-slate-800
                                bg-slate-900 p-8 text-center">

                    <p className="text-red-400">
                        {error}
                    </p>

                    <Button
                        className="mt-4"
                        onClick={refreshMembers}
                    >
                        Retry
                    </Button>

                </div>

            ) : (

                <>

                    <p className="text-sm text-slate-400">

                        {filteredMembers.length} of
                        {' '}{members.length} members

                    </p>

                    {filteredMembers.length === 0 ? (

                        <div className="rounded-xl border
                                        border-slate-800
                                        bg-slate-900 p-12
                                        text-center">

                            <Users
                                size={40}
                                className="mx-auto
                                           text-slate-500"
                            />

                            <p className="mt-4 text-slate-400">
                                No members found.
                            </p>

                        </div>

                    ) : (

                        <div className="divide-y
                                        divide-slate-800
                                        overflow-hidden
                                        rounded-xl border
                                        border-slate-800
                                        bg-slate-900">

                            {filteredMembers.map(member => {

                                const isCurrentUser =
                                    member.user.id === userId;

                                const canRemove =
                                    canRemoveMember(
                                        workspace.role,
                                        member.role,
                                        userId,
                                        member.user.id
                                    );

                                const canChangeRole =
                                    getAssignableRoles(workspace.role).some(
                                        newRole =>
                                            newRole !== member.role &&
                                            canChangeMemberRole(
                                                workspace.role,
                                                member.role,
                                                newRole,
                                                userId,
                                                member.userId
                                            )
                                    );

                                const initials =
                                    member.user.name
                                        .split(' ')
                                        .filter(Boolean)
                                        .slice(0, 2)
                                        .map(word => word[0])
                                        .join('')
                                        .toUpperCase();

                                return (

                                    <div
                                        key={member.user.id}
                                        className="flex flex-wrap
                                                   items-center
                                                   gap-4 p-5"
                                    >

                                        <div className="flex h-11
                                                        w-11 shrink-0
                                                        items-center
                                                        justify-center
                                                        rounded-full
                                                        bg-indigo-500/15
                                                        font-semibold
                                                        text-indigo-400">

                                            {initials}

                                        </div>

                                        <div className="min-w-0
                                                        flex-1">

                                            <p className="break-words
                                                          font-medium">

                                                {member.user.name}

                                                {isCurrentUser && (

                                                    <span className="ml-2
                                                                     text-xs
                                                                     text-slate-500">
                                                        (You)
                                                    </span>

                                                )}

                                            </p>

                                            <p className="break-all
                                                          text-sm
                                                          text-slate-400">

                                                {member.user.email}

                                            </p>

                                        </div>

                                        <WorkspaceRoleBadge
                                            role={member.role}
                                        />

                                        <div className="hidden w-28
                                                        text-sm
                                                        text-slate-400
                                                        lg:block">

                                            <p className="text-xs">
                                                Joined
                                            </p>

                                            {new Date(
                                                member.joinedAt
                                            ).toLocaleDateString()}

                                        </div>

                                        {canChangeRole && (

                                            <button
                                                type="button"
                                                title="Change member role"
                                                aria-label={
                                                    `Change role of ${member.user.name}`
                                                }
                                                onClick={() =>
                                                    setRoleMember(member)
                                                }
                                                className="cursor-pointer
                   rounded-lg p-2
                   text-slate-500
                   hover:bg-indigo-500/10
                   hover:text-indigo-400"
                                            >

                                                <ShieldCheck size={19} />

                                            </button>

                                        )}

                                        {canRemove && (

                                            <button
                                                type="button"
                                                title="Remove member"
                                                aria-label={
                                                    `Remove ${member.user.name}`
                                                }
                                                onClick={() =>
                                                    setSelectedMember(member)
                                                }
                                                className="cursor-pointer
                                                           rounded-lg p-2
                                                           text-slate-500
                                                           hover:bg-red-500/10
                                                           hover:text-red-400"
                                            >

                                                <UserMinus size={19} />

                                            </button>

                                        )}

                                    </div>
                                );
                            })}

                        </div>

                    )}

                </>

            )}

            {selectedMember && (

                <RemoveMemberModal
                    workspaceId={workspace.id}
                    member={selectedMember}
                    onClose={() => setSelectedMember(null)}
                    onRemoved={handleRemoved}
                />

            )}

            {roleMember && (

                <ChangeMemberRoleModal
                    workspaceId={workspace.id}
                    actorId={userId}
                    actorRole={workspace.role}
                    member={roleMember}
                    onClose={() => setRoleMember(null)}
                    onUpdated={handleRoleUpdated}
                />

            )}

        </section>
    );
}