import { useId, useState } from 'react';

import type {
    InputHTMLAttributes,
    ReactNode,
    Ref
} from 'react';

import { Eye, EyeOff } from 'lucide-react';

interface InputProps
    extends InputHTMLAttributes<HTMLInputElement> {

    label: string;
    error?: string;
    icon?: ReactNode;
    ref?: Ref<HTMLInputElement>;
}

export default function Input({
    label,
    error,
    icon,
    type = 'text',
    id,
    ref,
    className = '',
    ...props
}: InputProps) {

    const generatedId = useId();
    const inputId = id || generatedId;

    const [showPassword, setShowPassword] =
        useState(false);

    const isPassword = type === 'password';

    return (
        <div className="space-y-1.5">

            <label
                htmlFor={inputId}
                className="text-sm font-medium text-slate-300"
            >
                {label}
            </label>

            <div className="relative">

                {icon && (
                    <span className="absolute left-3 top-1/2
                                     -translate-y-1/2 text-slate-500">
                        {icon}
                    </span>
                )}

                <input
                    {...props}
                    id={inputId}
                    ref={ref}
                    type={
                        isPassword && showPassword
                            ? 'text'
                            : type
                    }
                    aria-invalid={!!error}
                    aria-describedby={
                        error ? `${inputId}-error` : undefined
                    }
                    className={`
                        w-full rounded-lg border bg-slate-950
                        py-3 text-sm text-white
                        placeholder:text-slate-600
                        outline-none transition-colors
                        ${icon ? 'pl-10' : 'pl-3'}
                        ${isPassword ? 'pr-10' : 'pr-3'}
                        ${error
                            ? 'border-red-500 focus:border-red-400'
                            : 'border-slate-700 focus:border-indigo-500'}
                        ${className}
                    `}
                />

                {isPassword && (
                    <button
                        type="button"
                        onClick={() =>
                            setShowPassword(value => !value)
                        }
                        aria-label={
                            showPassword
                                ? 'Hide password'
                                : 'Show password'
                        }
                        className="absolute right-3 top-1/2
                                   -translate-y-1/2
                                   text-slate-500 hover:text-white
                                   cursor-pointer"
                    >
                        {showPassword
                            ? <EyeOff size={18} />
                            : <Eye size={18} />}
                    </button>
                )}

            </div>

            {error && (
                <p
                    id={`${inputId}-error`}
                    className="text-xs text-red-400"
                    role="alert"
                >
                    {error}
                </p>
            )}

        </div>
    );
}