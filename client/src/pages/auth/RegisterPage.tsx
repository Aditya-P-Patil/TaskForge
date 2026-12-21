import { Link, useNavigate } from 'react-router-dom';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import {
    UserRound,
    Mail,
    LockKeyhole
} from 'lucide-react';

import toast from 'react-hot-toast';

import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

import {
    registerSchema,
    type RegisterFormData
} from '../../features/auth/auth.schema';

import {
    register as registerUser
} from '../../services/auth.service';

import { getApiErrorMessage } from '../../utils/apiError';

export default function RegisterPage() {

    const navigate = useNavigate();

    const {
        register,
        handleSubmit,
        setError,
        clearErrors,
        formState: { errors, isSubmitting }
    } = useForm<RegisterFormData>({
        resolver: zodResolver(registerSchema),
        defaultValues: {
            name: '',
            email: '',
            password: '',
            confirmPassword: ''
        }
    });

    const onSubmit = async (
        data: RegisterFormData
    ) => {

        clearErrors('root');

        try {

            await registerUser({
                name: data.name,
                email: data.email,
                password: data.password
            });

            toast.success(
                'Account created! Please sign in.'
            );

            navigate('/login', {
                replace: true
            });

        } catch (error) {

            setError('root', {
                message: getApiErrorMessage(error)
            });

        }
    };

    return (
        <div>

            <h1 className="text-3xl font-bold tracking-tight">
                Create your account
            </h1>

            <p className="mt-2 text-slate-400">
                Start building something great together.
            </p>

            <form
                noValidate
                onSubmit={handleSubmit(onSubmit)}
                className="mt-8 space-y-5"
            >

                <Input
                    label="Full name"
                    placeholder="John Doe"
                    autoComplete="name"
                    icon={<UserRound size={18} />}
                    error={errors.name?.message}
                    {...register('name')}
                />

                <Input
                    label="Email address"
                    type="email"
                    placeholder="you@example.com"
                    autoComplete="email"
                    icon={<Mail size={18} />}
                    error={errors.email?.message}
                    {...register('email')}
                />

                <Input
                    label="Password"
                    type="password"
                    placeholder="Minimum 8 characters"
                    autoComplete="new-password"
                    icon={<LockKeyhole size={18} />}
                    error={errors.password?.message}
                    {...register('password')}
                />

                <Input
                    label="Confirm password"
                    type="password"
                    placeholder="Repeat your password"
                    autoComplete="new-password"
                    icon={<LockKeyhole size={18} />}
                    error={errors.confirmPassword?.message}
                    {...register('confirmPassword')}
                />

                {errors.root?.message && (
                    <div
                        role="alert"
                        className="rounded-lg border
                                   border-red-500/20
                                   bg-red-500/10 p-3
                                   text-sm text-red-400"
                    >
                        {errors.root.message}
                    </div>
                )}

                <Button
                    type="submit"
                    loading={isSubmitting}
                    className="w-full"
                >
                    {isSubmitting
                        ? 'Creating account...'
                        : 'Create account'}
                </Button>

            </form>

            <p className="mt-8 text-center
                          text-sm text-slate-400">

                Already have an account?{' '}

                <Link
                    to="/login"
                    className="font-medium text-indigo-400
                               hover:text-indigo-300"
                >
                    Sign in
                </Link>

            </p>

        </div>
    );
}