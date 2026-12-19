import { useEffect, useState } from 'react';
import { checkHealth } from './services/health.service';

function App() {
    const [status, setStatus] = useState('Connecting...');
    const [connected, setConnected] = useState<boolean | null>(null);

    useEffect(() => {
        checkHealth()
            .then((data) => {
                setStatus(data.message);
                setConnected(true);
            })
            .catch(() => {
                setStatus('Backend connection failed');
                setConnected(false);
            });
    }, []);

    return (
        <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center">
            <h1 className="text-6xl font-bold text-indigo-500">
                TaskForge
            </h1>

            <p className="mt-4 text-lg text-slate-400 text-center">
                Real-Time Collaborative Project Management Platform
            </p>

            <div className="mt-6 flex items-center gap-3">
                <span className="rounded-full bg-green-500/10 px-4 py-2 text-green-400">
                    Frontend Online
                </span>

                <span className={`rounded-full px-4 py-2 ${
                    connected === null
                        ? 'bg-yellow-500/10 text-yellow-400'
                        : connected
                        ? 'bg-green-500/10 text-green-400'
                        : 'bg-red-500/10 text-red-400'
                }`}>
                    {status}
                </span>
            </div>
        </div>
    );
}

export default App;