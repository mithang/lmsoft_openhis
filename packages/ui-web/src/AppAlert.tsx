import type { ReactNode } from 'react';

/**
 * Alert theo pattern EMR an toàn: cảnh báo nghiêm trọng KHÔNG dismiss được
 * bằng toast — phải hiển thị cố định kèm text + icon, màu không đứng một mình.
 */
export type AlertTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';
const toneClass: Record<AlertTone, string> = {
  success: 'border-green-300 bg-green-50 text-green-800',
  warning: 'border-yellow-300 bg-yellow-50 text-yellow-800',
  danger: 'border-red-300 bg-red-50 text-red-800',
  info: 'border-blue-300 bg-blue-50 text-blue-800',
  neutral: 'border-slate-300 bg-slate-50 text-slate-800',
};
const toneIcon: Record<AlertTone, string> = { success: '✓', warning: '⚠', danger: '⛔', info: 'ℹ', neutral: '•' };

export function AppAlert({ tone = 'info', title, children, dismissible = false, onDismiss }: { tone?: AlertTone; title?: string; children: ReactNode; dismissible?: boolean; onDismiss?: () => void }) {
  return (
    <div role="alert" className={`flex items-start gap-3 rounded-md border px-4 py-3 text-sm ${toneClass[tone]}`}>
      <span aria-hidden="true" className="text-base leading-none">{toneIcon[tone]}</span>
      <div className="min-w-0 flex-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div>{children}</div>
      </div>
      {dismissible ? (
        <button type="button" onClick={onDismiss} aria-label="Đóng thông báo" className="min-h-[44px] min-w-[44px] rounded-md px-2 hover:bg-black/5">✕</button>
      ) : null}
    </div>
  );
}
