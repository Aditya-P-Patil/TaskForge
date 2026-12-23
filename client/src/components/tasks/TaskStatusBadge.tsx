import type {
    TaskStatus
} from '../../types/task.types';

import {
    TASK_STATUS_CONFIG
} from '../../utils/taskConfig';


interface Props {

    status: TaskStatus;

}


export default function TaskStatusBadge({
    status
}: Props) {

    const config = TASK_STATUS_CONFIG[status];

    return (

        <span
            className={`
                inline-flex items-center gap-1.5
                whitespace-nowrap rounded-full
                px-2.5 py-1 text-xs font-medium
                ${config.className}
            `}
        >

            <span
                className={`
                    h-1.5 w-1.5 rounded-full
                    ${config.dotClassName}
                `}
            />

            {config.label}

        </span>

    );
}