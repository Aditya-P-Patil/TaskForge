import type {
    ProjectStatus
} from '../../types/project.types';

const statusConfig: Record<ProjectStatus, {
    label: string;
    className: string;
}> = {

    PLANNING: {
        label: 'Planning',
        className: 'bg-blue-500/10 text-blue-400'
    },

    ACTIVE: {
        label: 'Active',
        className: 'bg-emerald-500/10 text-emerald-400'
    },

    ON_HOLD: {
        label: 'On hold',
        className: 'bg-amber-500/10 text-amber-400'
    },

    COMPLETED: {
        label: 'Completed',
        className: 'bg-violet-500/10 text-violet-400'
    },

    ARCHIVED: {
        label: 'Archived',
        className: 'bg-slate-500/10 text-slate-400'
    }
};

interface Props {
    status: ProjectStatus;
}

export default function ProjectStatusBadge({
    status
}: Props) {

    const config = statusConfig[status];

    return (
        <span
            className={`
                inline-flex items-center gap-1.5
                rounded-full px-2.5 py-1
                text-xs font-medium
                ${config.className}
            `}
        >
            <span className="h-1.5 w-1.5 rounded-full
                             bg-current" />

            {config.label}
        </span>
    );
}