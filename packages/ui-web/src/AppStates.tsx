import type { ReactNode } from 'react';
import { AppButton } from './AppButton.js';

/** Trạng thái chuẩn mọi màn hình (§10.2): loading / empty / error / success. */
export function LoadingState({ label = 'Đang tải...' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex min-h-[160px] flex-col items-center justify-center gap-2 py-8 text-slate-600">
      <span aria-hidden="true" className="text-2xl">⏳</span>
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function EmptyState({ title = 'Chưa có dữ liệu', description, action }: { title?: string | undefined; description?: string | undefined; action?: ReactNode }) {
  return (
    <div role="status" className="flex min-h-[160px] flex-col items-center justify-center gap-2 py-8 text-center">
      <span aria-hidden="true" className="text-2xl">🗂️</span>
      <p className="text-sm font-medium text-slate-800">{title}</p>
      {description ? <p className="max-w-md text-sm text-slate-600">{description}</p> : null}
      {action}
    </div>
  );
}

export function ErrorState({ title = 'Đã xảy ra lỗi', description, onRetry }: { title?: string | undefined; description?: string | undefined; onRetry?: (() => void) | undefined }) {
  return (
    <div role="alert" className="flex min-h-[160px] flex-col items-center justify-center gap-2 py-8 text-center">
      <span aria-hidden="true" className="text-2xl">⚠️</span>
      <p className="text-sm font-medium text-red-800">{title}</p>
      {description ? <p className="max-w-md text-sm text-slate-600">{description}</p> : null}
      {onRetry ? <AppButton variant="secondary" onClick={onRetry}>Thử lại</AppButton> : null}
    </div>
  );
}
