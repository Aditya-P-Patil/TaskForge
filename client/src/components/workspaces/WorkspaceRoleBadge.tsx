import type {
    WorkspaceRole
} from '../../types/workspace.types';

interface Props {
    role: WorkspaceRole;
}

const roleStyles: Record<WorkspaceRole, string> = {
    OWNER: 'bg-indigo-500/10 text-indigo-400',
    ADMIN: 'bg-blue-500/10 text-blue-400',
    MANAGER: 'bg-emerald-500/10 text-emerald-400',
    MEMBER: 'bg-slate-800 text-slate-400'
};

export default function WorkspaceRoleBadge({
    role
}: Props) {

    return (
        <span className={`
            inline-flex rounded-md px-2.5 py-1
            text-xs font-medium
            ${roleStyles[role]}
        `}>
            {role}
        </span>
    );
}