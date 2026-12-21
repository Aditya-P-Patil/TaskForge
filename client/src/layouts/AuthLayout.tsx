import { Outlet } from 'react-router-dom';

import {
    Kanban,
    Users,
    Zap,
    ShieldCheck
} from 'lucide-react';

import Logo from '../components/ui/Logo';

const features = [
    {
        icon: Kanban,
        title: 'Organize your work',
        description: 'Manage projects with intuitive Kanban boards.'
    },
    {
        icon: Users,
        title: 'Collaborate with your team',
        description: 'Bring everyone together in shared workspaces.'
    },
    {
        icon: Zap,
        title: 'Stay in sync',
        description: 'Experience real-time updates across your team.'
    },
    {
        icon: ShieldCheck,
        title: 'Work securely',
        description: 'Keep your workspace protected with secure access.'
    }
];

export default function AuthLayout() {

    return (
        <div className="min-h-screen bg-slate-950
                        text-white lg:grid lg:grid-cols-2">

            <aside className="hidden lg:flex flex-col
                              justify-between p-12 xl:p-16
                              border-r border-slate-800
                              bg-linear-to-br
                              from-indigo-950 via-slate-900
                              to-slate-950">

                <Logo />

                <div className="max-w-lg py-12">

                    <span className="text-sm font-medium
                                     text-indigo-400">
                        BUILT FOR TEAMS
                    </span>

                    <h1 className="mt-4 text-5xl font-bold
                                   leading-tight tracking-tight">
                        Great work starts
                        <span className="text-indigo-400">
                            {' '}together.
                        </span>
                    </h1>

                    <p className="mt-5 text-lg text-slate-400">
                        Plan projects, collaborate with your team
                        and turn ideas into results.
                    </p>

                    <div className="mt-10 space-y-6">

                        {features.map(feature => (

                            <div
                                key={feature.title}
                                className="flex items-start gap-4"
                            >

                                <div className="rounded-lg
                                                bg-indigo-500/10
                                                p-3 text-indigo-400">

                                    <feature.icon size={22} />

                                </div>

                                <div>
                                    <h3 className="font-semibold">
                                        {feature.title}
                                    </h3>

                                    <p className="mt-1 text-sm
                                                  text-slate-400">
                                        {feature.description}
                                    </p>
                                </div>

                            </div>

                        ))}

                    </div>

                </div>

                <p className="text-sm text-slate-500">
                    © {new Date().getFullYear()} TaskForge
                </p>

            </aside>

            <main className="flex min-h-screen items-center
                             justify-center px-6 py-12">

                <div className="w-full max-w-md">

                    <div className="mb-10 lg:hidden">
                        <Logo />
                    </div>

                    <Outlet />

                </div>

            </main>

        </div>
    );
}