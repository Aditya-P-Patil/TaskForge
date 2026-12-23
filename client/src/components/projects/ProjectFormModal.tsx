import {
    useEffect,
    useRef
} from 'react';

import {
    FolderPlus,
    Pencil,
    Check,
    X
} from 'lucide-react';

import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import toast from 'react-hot-toast';

import Button from '../ui/Button';
import Input from '../ui/Input';

import {
    projectFormSchema,
    type ProjectFormData
} from '../../features/projects/project.schema';

import {
    createProject,
    updateProject
} from '../../services/project.service';

import { getApiErrorMessage }
    from '../../utils/apiError';

import type {
    Project,
    CreateProjectInput
} from '../../types/project.types';

interface Props {
    workspaceId: string;
    project?: Project;
    onClose: () => void;
    onSaved: (project: Project) => void;
}

const COLORS = [
    '#6366f1',
    '#3b82f6',
    '#06b6d4',
    '#10b981',
    '#f59e0b',
    '#ef4444',
    '#ec4899',
    '#8b5cf6'
];

const toDateInput = (value?: string | null) =>
    value ? value.slice(0, 10) : '';

const toISODate = (value: string) =>
    value ? `${value}T00:00:00.000Z` : null;

const controlClass =
    'w-full rounded-lg border border-slate-700 ' +
    'bg-slate-950 p-3 text-sm outline-none ' +
    'focus:border-indigo-500';

export default function ProjectFormModal({
    workspaceId,
    project,
    onClose,
    onSaved
}: Props) {

    const isEditing = !!project;

    const dialogRef =
        useRef<HTMLDialogElement>(null);

    const {
        register,
        handleSubmit,
        control,
        setValue,
        setError,
        formState: {
            errors,
            isSubmitting
        }
    } = useForm<ProjectFormData>({

        resolver: zodResolver(projectFormSchema),

        defaultValues: {
            name: project?.name ?? '',
            description: project?.description ?? '',
            status: project?.status ?? 'PLANNING',
            color: project?.color ?? '#6366f1',
            startDate: toDateInput(project?.startDate),
            dueDate: toDateInput(project?.dueDate)
        }
    });

    const selectedColor = useWatch({
        control,
        name: 'color'
    });

    useEffect(() => {

        const dialog = dialogRef.current;

        dialog?.showModal();

        return () => dialog?.close();

    }, []);

    const onSubmit = async (
        data: ProjectFormData
    ) => {

        try {

            const input: CreateProjectInput = {
                name: data.name,
                description: data.description || null,
                status: data.status,
                color: data.color,
                startDate: toISODate(data.startDate),
                dueDate: toISODate(data.dueDate)
            };

            // Preserve existing timestamps when dates
            // have not been changed.

            if (project) {

                if (
                    data.startDate ===
                    toDateInput(project.startDate)
                ) {
                    input.startDate = project.startDate;
                }

                if (
                    data.dueDate ===
                    toDateInput(project.dueDate)
                ) {
                    input.dueDate = project.dueDate;
                }
            }

            const response = project

                ? await updateProject(
                    workspaceId,
                    project.id,
                    input
                )

                : await createProject(
                    workspaceId,
                    input
                );

            toast.success(
                isEditing
                    ? 'Project updated successfully'
                    : 'Project created successfully'
            );

            onSaved(response.data.project);

        } catch (error) {

            setError('root', {
                message: getApiErrorMessage(error)
            });
        }
    };

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="project-form-title"
            onCancel={event => {

                event.preventDefault();

                if (!isSubmitting) onClose();
            }}
            className="fixed inset-0 m-auto
                       max-h-[90vh] w-[calc(100%-2rem)]
                       max-w-xl overflow-y-auto
                       rounded-2xl border border-slate-700
                       bg-slate-900 p-6 text-slate-100
                       shadow-2xl backdrop:bg-black/70"
        >

            <div className="flex items-start
                            justify-between">

                <div
                    style={{
                        backgroundColor: `${selectedColor}20`,
                        color: selectedColor
                    }}
                    className="flex h-12 w-12 items-center
                               justify-center rounded-xl"
                >

                    {isEditing
                        ? <Pencil size={24} />
                        : <FolderPlus size={24} />
                    }

                </div>

                <button
                    type="button"
                    aria-label="Close dialog"
                    disabled={isSubmitting}
                    onClick={onClose}
                    className="cursor-pointer text-slate-400
                               hover:text-white
                               disabled:opacity-50"
                >
                    <X size={22} />
                </button>

            </div>

            <h2
                id="project-form-title"
                className="mt-4 text-xl font-semibold"
            >

                {isEditing
                    ? 'Edit project'
                    : 'Create project'}

            </h2>

            <p className="mt-2 text-sm text-slate-400">

                {isEditing
                    ? 'Update your project information.'
                    : 'Organize your team’s work into a project.'}

            </p>

            <form
                onSubmit={handleSubmit(onSubmit)}
                className="mt-6 space-y-5"
            >

                <Input
                    label="Project name *"
                    placeholder="e.g. TaskForge Development"
                    maxLength={100}
                    autoFocus
                    disabled={isSubmitting}
                    error={errors.name?.message}
                    {...register('name')}
                />

                <div className="space-y-2">

                    <label
                        htmlFor="project-description"
                        className="text-sm font-medium
                                   text-slate-300"
                    >
                        Description (optional)
                    </label>

                    <textarea
                        id="project-description"
                        rows={4}
                        maxLength={2000}
                        disabled={isSubmitting}
                        placeholder="What is this project about?"
                        className={`${controlClass} resize-none`}
                        {...register('description')}
                    />

                    {errors.description && (

                        <p className="text-xs text-red-400">
                            {errors.description.message}
                        </p>

                    )}

                </div>

                <div className="space-y-2">

                    <label
                        htmlFor="project-status"
                        className="text-sm font-medium"
                    >
                        Project status
                    </label>

                    <select
                        id="project-status"
                        disabled={isSubmitting}
                        className={controlClass}
                        {...register('status')}
                    >

                        <option value="PLANNING">
                            Planning
                        </option>

                        <option value="ACTIVE">
                            Active
                        </option>

                        <option value="ON_HOLD">
                            On hold
                        </option>

                        <option value="COMPLETED">
                            Completed
                        </option>

                        <option value="ARCHIVED">
                            Archived
                        </option>

                    </select>

                    {errors.status && (
                        <p className="text-xs text-red-400">
                            {errors.status.message}
                        </p>
                    )}

                </div>

                <fieldset
                    disabled={isSubmitting}
                    className="space-y-3"
                >

                    <legend className="text-sm font-medium">
                        Project color
                    </legend>

                    <input
                        type="hidden"
                        {...register('color')}
                    />

                    <div className="flex flex-wrap gap-3">

                        {COLORS.map(color => (

                            <button
                                key={color}
                                type="button"
                                aria-label={`Select color ${color}`}
                                aria-pressed={
                                    selectedColor === color
                                }
                                onClick={() =>
                                    setValue('color', color, {
                                        shouldValidate: true,
                                        shouldDirty: true
                                    })
                                }
                                style={{
                                    backgroundColor: color
                                }}
                                className="flex h-9 w-9
                                           cursor-pointer
                                           items-center
                                           justify-center
                                           rounded-full
                                           text-white
                                           hover:scale-110
                                           transition-transform"
                            >

                                {selectedColor === color && (
                                    <Check size={19} />
                                )}

                            </button>

                        ))}

                    </div>

                    {errors.color && (
                        <p className="text-xs text-red-400">
                            {errors.color.message}
                        </p>
                    )}

                </fieldset>

                <div className="grid gap-4 sm:grid-cols-2">

                    <Input
                        type="date"
                        label="Start date"
                        disabled={isSubmitting}
                        error={errors.startDate?.message}
                        {...register('startDate')}
                    />

                    <Input
                        type="date"
                        label="Due date"
                        disabled={isSubmitting}
                        error={errors.dueDate?.message}
                        {...register('dueDate')}
                    />

                </div>

                {errors.root && (

                    <p
                        role="alert"
                        className="rounded-lg bg-red-500/10
                                   p-3 text-sm text-red-400"
                    >
                        {errors.root.message}
                    </p>

                )}

                <div className="flex justify-end gap-3
                                border-t border-slate-800
                                pt-5">

                    <Button
                        type="button"
                        variant="secondary"
                        disabled={isSubmitting}
                        onClick={onClose}
                    >
                        Cancel
                    </Button>

                    <Button
                        type="submit"
                        loading={isSubmitting}
                    >

                        {isEditing
                            ? 'Save changes'
                            : 'Create project'}

                    </Button>

                </div>

            </form>

        </dialog>
    );
}