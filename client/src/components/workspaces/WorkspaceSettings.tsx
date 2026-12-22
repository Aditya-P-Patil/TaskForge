import { useState } from 'react';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { Save, Trash2 } from 'lucide-react';

import toast from 'react-hot-toast';

import Button from '../ui/Button';
import Input from '../ui/Input';

import DeleteWorkspaceModal from './DeleteWorkspaceModal';

import type {
    Workspace
} from '../../types/workspace.types';

import {
    updateWorkspaceSchema,
    type UpdateWorkspaceFormData
} from '../../features/workspaces/workspace.schema';

import {
    updateWorkspace
} from '../../services/workspace.service';

import {
    getApiErrorMessage
} from '../../utils/apiError';

interface Props {
    workspace: Workspace;
    onUpdated: (workspace: Workspace) => void;
    onDeleted: () => void;
}

export default function WorkspaceSettings({
    workspace,
    onUpdated,
    onDeleted
}: Props) {

    const [showDeleteModal, setShowDeleteModal] =
        useState(false);

    const canEdit =
        workspace.role === 'OWNER' ||
        workspace.role === 'ADMIN';

    const canDelete = workspace.role === 'OWNER';

    const {
        register,
        handleSubmit,
        reset,
        setError,
        formState: {
            errors,
            isSubmitting,
            isDirty
        }
    } = useForm<UpdateWorkspaceFormData>({

        resolver: zodResolver(updateWorkspaceSchema),

        defaultValues: {
            name: workspace.name,
            description: workspace.description ?? ''
        }
    });

    const onSubmit = async (
        data: UpdateWorkspaceFormData
    ) => {

        if (!canEdit) return;

        try {

            const response = await updateWorkspace(
                workspace.id,
                {
                    name: data.name,
                    description: data.description || null
                }
            );

            const updated = response.data.workspace;

            onUpdated(updated);

            reset({
                name: updated.name,
                description: updated.description ?? ''
            });

            toast.success('Workspace updated successfully');

        } catch (error) {

            setError('root', {
                message: getApiErrorMessage(error)
            });
        }
    };

    if (!canEdit) {

        return (
            <div className="rounded-xl border
                            border-slate-800
                            bg-slate-900 p-6 text-slate-400">
                You do not have permission to edit
                this workspace.
            </div>
        );
    }

    return (
        <div className="space-y-6">

            <section className="rounded-xl border
                                border-slate-800
                                bg-slate-900 p-6">

                <h2 className="text-lg font-semibold">
                    General settings
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                    Update your workspace information.
                </p>

                <form
                    onSubmit={handleSubmit(onSubmit)}
                    className="mt-6 max-w-2xl space-y-5"
                >

                    <Input
                        label="Workspace name"
                        maxLength={100}
                        disabled={isSubmitting}
                        error={errors.name?.message}
                        {...register('name')}
                    />

                    <div className="space-y-2">

                        <label
                            htmlFor="settings-description"
                            className="text-sm text-slate-300"
                        >
                            Description
                        </label>

                        <textarea
                            id="settings-description"
                            rows={4}
                            maxLength={500}
                            disabled={isSubmitting}
                            {...register('description')}
                            className="w-full resize-none
                                       rounded-lg border
                                       border-slate-700
                                       bg-slate-950 p-3
                                       text-sm outline-none
                                       focus:border-indigo-500"
                        />

                        {errors.description && (
                            <p className="text-xs text-red-400">
                                {errors.description.message}
                            </p>
                        )}

                    </div>

                    {errors.root && (
                        <p
                            role="alert"
                            className="text-sm text-red-400"
                        >
                            {errors.root.message}
                        </p>
                    )}

                    <Button
                        type="submit"
                        loading={isSubmitting}
                        disabled={!isDirty}
                    >
                        <Save size={17} />
                        Save changes
                    </Button>

                </form>

            </section>

            {canDelete && (

                <section className="rounded-xl border
                                    border-red-500/30
                                    bg-slate-900 p-6">

                    <h2 className="text-lg font-semibold
                                   text-red-400">
                        Danger zone
                    </h2>

                    <p className="mt-2 text-sm text-slate-400">
                        Permanently delete this workspace
                        and its associated data.
                        This action cannot be undone.
                    </p>

                    <Button
                        variant="danger"
                        className="mt-5"
                        disabled={isSubmitting}
                        onClick={() => setShowDeleteModal(true)}
                    >
                        <Trash2 size={17} />
                        Delete workspace
                    </Button>

                </section>

            )}

            {showDeleteModal && canDelete && (

                <DeleteWorkspaceModal
                    workspace={workspace}
                    onClose={() => setShowDeleteModal(false)}
                    onDeleted={onDeleted}
                />

            )}

        </div>
    );
}