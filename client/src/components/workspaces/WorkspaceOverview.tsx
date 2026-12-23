import { FolderKanban } from 'lucide-react';

import type {
    Workspace
} from '../../types/workspace.types';

import WorkspaceRoleBadge from './WorkspaceRoleBadge';

import Button from '../ui/Button';

interface Props {
    workspace: Workspace;
    onViewProjects: () => void;
}

export default function WorkspaceOverview({
    workspace,
    onViewProjects
}: Props) {

    return (
        <div className="space-y-6">

            <section className="rounded-xl border
                                border-slate-800
                                bg-slate-900 p-6">

                <h2 className="text-lg font-semibold">
                    Workspace information
                </h2>

                <div className="mt-5 grid gap-6
                                border-t border-slate-800
                                pt-5 sm:grid-cols-2">

                    <div>
                        <p className="text-sm text-slate-400">
                            Workspace name
                        </p>

                        <p className="mt-1 font-medium">
                            {workspace.name}
                        </p>
                    </div>

                    <div>
                        <p className="text-sm text-slate-400">
                            Workspace owner
                        </p>

                        <p className="mt-1 font-medium">
                            {workspace.owner.name}
                        </p>
                    </div>

                    <div>
                        <p className="text-sm text-slate-400">
                            Created on
                        </p>

                        <p className="mt-1 font-medium">
                            {new Date(
                                workspace.createdAt
                            ).toLocaleDateString()}
                        </p>
                    </div>

                    <div>
                        <p className="mb-2 text-sm text-slate-400">
                            Your role
                        </p>

                        <WorkspaceRoleBadge
                            role={workspace.role}
                        />
                    </div>

                    <div className="sm:col-span-2">
                        <p className="text-sm text-slate-400">
                            Description
                        </p>

                        <p className="mt-1 whitespace-pre-wrap
                                      break-words text-slate-200">

                            {workspace.description ||
                                'No description provided'}

                        </p>
                    </div>

                </div>

            </section>

            <section className="rounded-xl border
                                border-slate-800 bg-slate-900
                                p-12 text-center">

                <FolderKanban
                    size={42}
                    className="mx-auto text-indigo-400"
                />

                <h2 className="mt-4 text-xl font-semibold">
                    Workspace projects
                </h2>

                <p className="mt-2 text-sm text-slate-400">

                    View and organize projects within this workspace.

                </p>

                <Button
                    className="mt-5"
                    onClick={onViewProjects}
                >
                    View projects
                </Button>

            </section>

        </div>
    );
}