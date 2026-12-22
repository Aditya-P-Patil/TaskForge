import {
    useEffect,
    useRef
} from 'react';

import {
    FolderPlus,
    X
} from 'lucide-react';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import toast from 'react-hot-toast';

import Button from '../ui/Button';
import Input from '../ui/Input';

import {
    useAppDispatch,
    useAppSelector
} from '../../hooks/useRedux';

import {
    createWorkspaceSchema,
    type CreateWorkspaceFormData
} from '../../features/workspaces/workspace.schema';

import {
    addWorkspace
} from '../../features/workspaces/workspaceSlice';

import {
    createWorkspace
} from '../../services/workspace.service';

import {
    getApiErrorMessage
} from '../../utils/apiError';

interface Props {
    onClose: () => void;
}

export default function CreateWorkspaceModal({
    onClose
}: Props) {

    const dispatch = useAppDispatch();

    const userId = useAppSelector(
        state => state.auth.user?.id
    );

    const dialogRef = useRef<HTMLDialogElement>(null);

    const {
        register,
        handleSubmit,
        setError,
        formState: {
            errors,
            isSubmitting
        }
    } = useForm<CreateWorkspaceFormData>({

        resolver: zodResolver(createWorkspaceSchema),

        defaultValues: {
            name: '',
            description: ''
        }
    });

    useEffect(() => {

        const dialog = dialogRef.current;

        dialog?.showModal();

        return () => {
            dialog?.close();
        };

    }, []);

    const onSubmit = async (
        data: CreateWorkspaceFormData
    ) => {

        if (!userId) return;

        try {

            const response = await createWorkspace({

                name: data.name,

                description:
                    data.description || undefined
            });

            dispatch(addWorkspace({
                userId,
                workspace: response.data.workspace
            }));

            toast.success('Workspace created successfully');

            onClose();

        } catch (error) {

            setError('root', {
                message: getApiErrorMessage(error)
            });
        }
    };

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="create-workspace-title"
            onCancel={event => {
                event.preventDefault();

                if (!isSubmitting) {
                    onClose();
                }
            }}
            className="fixed inset-0 m-auto
                       max-h-[90vh] w-[calc(100%-2rem)]
                       max-w-lg overflow-y-auto
                       rounded-2xl border border-slate-700
                       bg-slate-900 p-6 text-slate-100
                       shadow-2xl backdrop:bg-black/70"
        >

            <div className="flex items-start justify-between">

                <div className="flex h-12 w-12 items-center
                                justify-center rounded-xl
                                bg-indigo-500/10 text-indigo-400">

                    <FolderPlus size={25} />

                </div>

                <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={onClose}
                    aria-label="Close dialog"
                    className="text-slate-400 hover:text-white
                               cursor-pointer disabled:opacity-50"
                >
                    <X size={22} />
                </button>

            </div>

            <h2
                id="create-workspace-title"
                className="mt-4 text-xl font-semibold"
            >
                Create workspace
            </h2>

            <p className="mt-2 text-sm text-slate-400">
                Create a space for your team to organize
                projects and collaborate.
            </p>

            <form
                onSubmit={handleSubmit(onSubmit)}
                className="mt-6 space-y-5"
            >

                <Input
                    label="Workspace name *"
                    placeholder="e.g. Development Team"
                    maxLength={100}
                    autoFocus
                    disabled={isSubmitting}
                    error={errors.name?.message}
                    {...register('name')}
                />

                <div className="space-y-2">

                    <label
                        htmlFor="workspace-description"
                        className="text-sm font-medium
                                   text-slate-300"
                    >
                        Description (optional)
                    </label>

                    <textarea
                        id="workspace-description"
                        rows={4}
                        maxLength={500}
                        disabled={isSubmitting}
                        placeholder="What is this workspace about?"
                        aria-invalid={!!errors.description}
                        aria-describedby={
                            errors.description
                                ? 'workspace-description-error'
                                : undefined
                        }
                        {...register('description')}
                        className="w-full resize-none rounded-lg
                                   border border-slate-700
                                   bg-slate-950 p-3 text-sm
                                   outline-none
                                   focus:border-indigo-500
                                   placeholder:text-slate-600"
                    />

                    {errors.description && (
                        <p
                            id="workspace-description-error"
                            className="text-xs text-red-400"
                        >
                            {errors.description.message}
                        </p>
                    )}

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
                                border-t border-slate-800 pt-5">

                    <Button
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
                        Create workspace
                    </Button>

                </div>

            </form>

        </dialog>
    );
}