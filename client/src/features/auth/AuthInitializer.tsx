import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import axios from 'axios';

import { useAppSelector } from '../../hooks/useRedux';
import { refreshAccessToken } from '../../lib/api';

import { LoaderCircle } from 'lucide-react';

interface AuthInitializerProps {
    children: ReactNode;
}

export default function AuthInitializer({
    children
}: AuthInitializerProps) {

    const isInitialized = useAppSelector(
        state => state.auth.isInitialized
    );

    const [failed, setFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {

        if (isInitialized) return;

        let active = true;

        refreshAccessToken().catch(error => {

            if (!active) return;

            if (
                axios.isAxiosError(error) &&
                error.response?.status === 401
            ) {
                return;
            }

            setFailed(true);
        });

        return () => {
            active = false;
        };

    }, [isInitialized, attempt]);

    if (isInitialized) {
        return <>{children}</>;
    }

    return (
        <div className="min-h-screen bg-slate-950
                        flex flex-col items-center
                        justify-center text-white">

            <h1 className="text-4xl font-bold
                           text-indigo-500 mb-6">
                TaskForge
            </h1>

            {failed ? (
                <>
                    <p className="text-slate-400 mb-4">
                        Unable to restore your session.
                    </p>

                    <button
                        onClick={() => {
                            setFailed(false);
                            setAttempt(value => value + 1);
                        }}
                        className="bg-indigo-600 px-5 py-2
                                   rounded-lg hover:bg-indigo-500
                                   cursor-pointer"
                    >
                        Try again
                    </button>
                </>
            ) : (
                <>
                    <LoaderCircle
                        className="animate-spin
                                   text-indigo-400 mb-4"
                        size={32}
                    />

                    <p className="text-slate-400">
                        Restoring your session...
                    </p>
                </>
            )}

        </div>
    );
}