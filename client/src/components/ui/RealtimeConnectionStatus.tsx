import { useSyncExternalStore } from 'react';

import {
    getConnectionStatus,
    subscribeConnectionStatus,
    type ConnectionStatus
} from '../../lib/realtimeStatus';


interface StatusConfig {

    label: string;

    dotClass: string;

    textClass: string;

    description: string;
}


const statusConfig:
    Record<ConnectionStatus, StatusConfig> = {

        idle: {
            label: 'Disconnected',
            dotClass: 'bg-slate-500',
            textClass: 'text-slate-400',
            description: 'Real-time connection inactive'
        },

        connecting: {
            label: 'Connecting',
            dotClass: 'bg-yellow-400 animate-pulse',
            textClass: 'text-yellow-400',
            description: 'Establishing real-time connection'
        },

        connected: {
            label: 'Connected',
            dotClass: 'bg-emerald-400',
            textClass: 'text-emerald-400',
            description: 'Real-time socket connected'
        },

        reconnecting: {
            label: 'Reconnecting',
            dotClass: 'bg-yellow-400 animate-pulse',
            textClass: 'text-yellow-400',
            description: 'Attempting to reconnect'
        },

        authenticating: {
            label: 'Authenticating',
            dotClass: 'bg-blue-400 animate-pulse',
            textClass: 'text-blue-400',
            description: 'Refreshing authentication'
        },

        offline: {
            label: 'Offline',
            dotClass: 'bg-red-400',
            textClass: 'text-red-400',
            description: 'Browser reports no network connection'
        },

        unavailable: {
            label: 'Unavailable',
            dotClass: 'bg-orange-400',
            textClass: 'text-orange-400',
            description: 'Real-time connection unavailable'
        }
    };


export default function RealtimeConnectionStatus() {

    const status = useSyncExternalStore(

        subscribeConnectionStatus,

        getConnectionStatus
    );

    const config = statusConfig[status];


    return (

        <div
            role="status"
            aria-live="polite"
            title={config.description}
            className="flex shrink-0 items-center gap-2
                       rounded-full border border-slate-800
                       bg-slate-900/60 px-3 py-1.5"
        >

            <span
                aria-hidden="true"
                className={`
                    h-2 w-2 shrink-0 rounded-full
                    ${config.dotClass}
                `}
            />

            <span
                className={`
                    sr-only sm:not-sr-only
                    whitespace-nowrap text-xs font-medium
                    ${config.textClass}
                `}
            >
                {config.label}
            </span>

        </div>
    );
}