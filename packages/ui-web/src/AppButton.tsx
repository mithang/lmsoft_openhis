import type { ButtonHTMLAttributes, ReactNode } from 'react';

/** Nút chuẩn: min-height 44px (touch target), trạng thái loading/disabled rõ ràng. */
export interface AppButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  loading?: boolean;
  children: ReactNode;
}

const variantClass: Record<NonNullable<AppButtonProps['variant']>, string> = {
  primary: 'bg-teal-700 text-white hover:bg-teal-800 focus-visible:ring-teal-600',
  secondary: 'bg-white text-slate-800 border border-slate-300 hover:bg-slate-100 focus-visible:ring-teal-600',
  danger: 'bg-red-700 text-white hover:bg-red-800 focus-visible:ring-red-600',
  ghost: 'bg-transparent text-teal-700 hover:bg-teal-50 focus-visible:ring-teal-600',
};

export function AppButton({ variant = 'primary', loading = false, disabled, children, className = '', ...rest }: AppButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${variantClass[variant]} ${className}`}
      {...rest}
    >
      {loading ? <span aria-hidden="true">⏳</span> : null}
      {loading ? 'Đang xử lý...' : children}
    </button>
  );
}
