import { Flag } from 'lucide-react';

import type {
    TaskPriority
} from '../../types/task.types';

import {
    TASK_PRIORITY_CONFIG
} from '../../utils/taskConfig';


interface Props {

    priority: TaskPriority;

}


export default function TaskPriorityBadge({
    priority
}: Props) {

    const config = TASK_PRIORITY_CONFIG[priority];

    return (

        <span
            className={`
                inline-flex items-center gap-1.5
                whitespace-nowrap rounded-full
                px-2.5 py-1 text-xs font-medium
                ${config.className}
            `}
        >

            <Flag className="h-3 w-3" />

            {config.label}

        </span>

    );
}