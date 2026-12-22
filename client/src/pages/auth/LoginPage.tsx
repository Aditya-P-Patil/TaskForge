import { Link, useNavigate } from 'react-router-dom';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { Mail, LockKeyhole } from 'lucide-react';
import toast from 'react-hot-toast';

import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

import {
    loginSchema,
    type LoginFormData
} from '../../features/auth/auth.schema';

import { login } from '../../services/auth.service';

import {
    setCredentials
} from '../../features/auth/authSlice';

import { useAppDispatch } from '../../hooks/useRedux';
import { getApiErrorMessage } from '../../utils/apiError';

import {
    getPostLoginPath
} from '../../utils/invitationToken';

export default function LoginPage() {

    const dispatch = useAppDispatch();
    const navigate = useNavigate();

    const {
        register,
        handleSubmit,
        setError,
        clearErrors,
        formState: { errors, isSubmitting }
    } = useForm<LoginFormData>({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            email: '',
            password: ''
        }
    });

    const onSubmit = async (data: LoginFormData) => {

        clearErrors('root');

        try {

            const response = await login(data);

            dispatch(setCredentials(response.data));

            toast.success('Welcome back!');

            navigate(getPostLoginPath(), {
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
                Welcome back
            </h1>

            <p className="mt-2 text-slate-400">
                Sign in to continue to TaskForge.
            </p>

            <form
                noValidate
                onSubmit={handleSubmit(onSubmit)}
                className="mt-8 space-y-5"
            >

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
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    icon={<LockKeyhole size={18} />}
                    error={errors.password?.message}
                    {...register('password')}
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
                        ? 'Signing in...'
                        : 'Sign in'}
                </Button>

            </form>

            <p className="mt-8 text-center
                          text-sm text-slate-400">

                Don't have an account?{' '}

                <Link
                    to="/register"
                    className="font-medium text-indigo-400
                               hover:text-indigo-300"
                >
                    Sign up
                </Link>

            </p>

        </div>
    );
}