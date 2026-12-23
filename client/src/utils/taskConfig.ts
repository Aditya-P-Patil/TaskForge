import type {
    TaskStatus,
    TaskPriority
} from '../types/task.types';


interface TaskConfig {

    label: string;
    className: string;
    dotClassName: string;

}


export const TASK_STATUS_CONFIG:
    Record<TaskStatus, TaskConfig> = {

    TO_DO: {
        label: 'To do',
        className: 'bg-slate-500/10 text-slate-400',
        dotClassName: 'bg-slate-400'
    },

    IN_PROGRESS: {
        label: 'In progress',
        className: 'bg-blue-500/10 text-blue-400',
        dotClassName: 'bg-blue-400'
    },

    IN_REVIEW: {
        label: 'In review',
        className: 'bg-amber-500/10 text-amber-400',
        dotClassName: 'bg-amber-400'
    },

    DONE: {
        label: 'Done',
        className: 'bg-emerald-500/10 text-emerald-400',
        dotClassName: 'bg-emerald-400'
    }

};


export const TASK_PRIORITY_CONFIG:
    Record<TaskPriority, TaskConfig> = {

    LOW: {
        label: 'Low',
        className: 'bg-slate-500/10 text-slate-400',
        dotClassName: 'bg-slate-400'
    },

    MEDIUM: {
        label: 'Medium',
        className: 'bg-blue-500/10 text-blue-400',
        dotClassName: 'bg-blue-400'
    },

    HIGH: {
        label: 'High',
        className: 'bg-orange-500/10 text-orange-400',
        dotClassName: 'bg-orange-400'
    },

    URGENT: {
        label: 'Urgent',
        className: 'bg-red-500/10 text-red-400',
        dotClassName: 'bg-red-400'
    }

};


export const TASK_STATUSES: TaskStatus[] = [

    'TO_DO',
    'IN_PROGRESS',
    'IN_REVIEW',
    'DONE'

];


export const TASK_PRIORITIES: TaskPriority[] = [

    'LOW',
    'MEDIUM',
    'HIGH',
    'URGENT'

];