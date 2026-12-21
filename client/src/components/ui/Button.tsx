import type { ButtonHTMLAttributes } from 'react';
import { LoaderCircle } from 'lucide-react';

interface ButtonProps
    extends ButtonHTMLAttributes<HTMLButtonElement> {
    loading?: boolean;
    variant?: 'primary' | 'secondary' | 'danger';
}

export default function Button({
    children,
    loading = false,
    disabled,
    variant = 'primary',
    className = '',
    type = 'button',
    ...props
}: ButtonProps) {

    const variants = {
        primary: 'bg-indigo-600 hover:bg-indigo-500 text-white',
        secondary: 'bg-slate-800 hover:bg-slate-700 text-slate-200',
        danger: 'bg-red-600 hover:bg-red-500 text-white'
    };

    return (
        <button
            {...props}
            type={type}
            disabled={disabled || loading}
            aria-busy={loading}
            className={`
                flex items-center justify-center gap-2
                rounded-lg px-4 py-3 font-medium
                transition-colors cursor-pointer
                disabled:opacity-50 disabled:cursor-not-allowed
                focus-visible:outline-2 focus-visible:outline-indigo-400
                ${variants[variant]} ${className}
            `}
        >
            {loading && (
                <LoaderCircle
                    size={18}
                    className="animate-spin"
                />
            )}

            {children}
        </button>
    );
}