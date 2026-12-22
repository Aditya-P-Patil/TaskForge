import {
    Users,
    CircleCheck
} from 'lucide-react';

import type {
    Workspace
} from '../../types/workspace.types';

import WorkspaceRoleBadge from './WorkspaceRoleBadge';

interface Props {
    workspace: Workspace;
    isActive: boolean;
    onSelect: () => void;
}

export default function WorkspaceCard({
    workspace,
    isActive,
    onSelect
}: Props) {

    return (
        <button
            type="button"
            onClick={onSelect}
            aria-pressed={isActive}
            className={`
                w-full rounded-xl border p-5 text-left
                bg-slate-900 transition-colors cursor-pointer
                focus-visible:outline-2
                focus-visible:outline-indigo-400
                ${isActive
                    ? 'border-indigo-500'
                    : 'border-slate-800 hover:border-slate-600'}
            `}
        >

            <div className="flex items-start gap-3">

                <div className="flex h-12 w-12 shrink-0
                                items-center justify-center
                                rounded-xl bg-indigo-500/10
                                text-xl font-bold text-indigo-400">

                    {workspace.name[0].toUpperCase()}

                </div>

                <div className="min-w-0 flex-1">

                    <h3 className="truncate font-semibold">
                        {workspace.name}
                    </h3>

                    <p className="mt-1 line-clamp-2
                                  break-words text-sm text-slate-400">

                        {workspace.description ||
                            'No description provided'}

                    </p>

                </div>

                {isActive && (
                    <CircleCheck
                        size={20}
                        className="shrink-0 text-indigo-400"
                    />
                )}

            </div>

            <div className="mt-5 flex items-center
                            justify-between gap-2 border-t
                            border-slate-800 pt-4">

                <WorkspaceRoleBadge role={workspace.role} />

                <span className="flex items-center gap-2
                                 text-sm text-slate-400">

                    <Users size={16} />

                    {workspace._count.members}

                    {workspace._count.members === 1
                        ? ' member'
                        : ' members'}

                </span>

            </div>

        </button>
    );
}