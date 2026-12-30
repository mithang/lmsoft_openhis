'use client';

import { useEffect, useId, useRef } from 'react';
import { trapFocusIndex } from '@/lib/form-a11y';

/**
 * dot-3359 (slice 5/6 web-base-web vòng 3): hộp thoại xác nhận dùng
 * chung thay hộp thoại xác nhận của trình duyệt — giao diện ocean
 * (token --his-ocean-*), tiếng Việt có dấu, role="alertdialog" +
 * aria-modal + aria-labelledby/describedby cho trình đọc màn hình,
 * nút cao tối thiểu 44px, Esc/bấm nền = hủy, Tab giữ trong hộp
 * thoại, mở thì focus nút Hủy (lựa chọn an toàn, tránh Enter lỡ
 * tay xác nhận thao tác phá hủy), đóng thì trả focus về nút đã mở.
 */

export interface OceanConfirmRequest {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** Thao tác phá hủy (hủy quyền/xóa thay đổi): nút xác nhận đỏ. */
  danger?: boolean;
}

export function OceanConfirmDialog({
  request,
  onConfirm,
  onCancel,
}: {
  request: OceanConfirmRequest | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const titleId = useId();
  const messageId = useId();
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const confirmRef = useRef<HTMLButtonElement | null>(null);
  const openerRef = useRef<Element | null>(null);

  useEffect(() => {
    if (!request) return;
    openerRef.current = document.activeElement;
    cancelRef.current?.focus();
    return () => {
      const opener = openerRef.current;
      if (opener instanceof HTMLElement && document.contains(opener)) {
        opener.focus();
      }
      openerRef.current = null;
    };
  }, [request]);

  if (!request) return null;

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault();
      onCancel();
      return;
    }
    if (e.key !== 'Tab') return;
    const buttons = [cancelRef.current, confirmRef.current].filter(
      (b): b is HTMLButtonElement => b !== null,
    );
    const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const next = trapFocusIndex(current, buttons.length, e.shiftKey);
    if (next >= 0) {
      e.preventDefault();
      buttons[next]?.focus();
    }
  }

  return (
    <div
      className="his-dialog-backdrop fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[rgb(7_59_92/0.45)] p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
      onKeyDown={onKeyDown}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        data-testid="ocean-confirm-dialog"
        className={`his-dialog-card my-auto max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-[var(--his-radius-lg)] border border-[var(--his-ocean-border)] border-t-4 bg-white p-5 shadow-[0_18px_44px_rgb(7_59_92/0.28)] ${request.danger ? 'border-t-red-700' : 'border-t-[var(--his-ocean-primary)]'}`}
      >
        {/* Vòng 17 S4: huy hiệu mức độ kèm chữ, biểu tượng trang trí. */}
        <p className={`his-dialog-badge ${request.danger ? 'his-dialog-badge--danger' : 'his-dialog-badge--info'}`}>
          <span aria-hidden="true" className="his-dialog-badge-mark">{request.danger ? '!' : 'i'}</span>
          {request.danger ? 'Thao tác phá hủy — cần xác nhận' : 'Cần xác nhận trước khi tiếp tục'}
        </p>
        <h2
          id={titleId}
          className="mt-3 break-words text-base font-semibold text-[var(--his-ocean-deep)] [overflow-wrap:anywhere]"
        >
          {request.title}
        </h2>
        <p id={messageId} className="mt-2 whitespace-pre-line break-words text-sm leading-6 text-[var(--his-ocean-text)] [overflow-wrap:anywhere]">
          {request.message}
        </p>
        <p className="mt-2 text-xs text-[var(--his-ocean-text-muted)]">
          Nhấn phím Esc để hủy bỏ và quay lại màn hình trước.
        </p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
          <button
            type="button"
            ref={cancelRef}
            data-testid="ocean-confirm-cancel"
            onClick={onCancel}
            className="inline-flex min-h-[44px] w-full min-w-[44px] items-center justify-center rounded-[var(--his-radius-sm)] border border-[var(--his-control-border)] bg-white px-4 py-2 text-sm font-medium text-[var(--his-ocean-header)] sm:w-auto transition hover:bg-[var(--his-ocean-tint)] focus:outline-none focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]"
          >
            {request.cancelLabel ?? 'Hủy bỏ'}
          </button>
          <button
            type="button"
            ref={confirmRef}
            data-testid="ocean-confirm-ok"
            onClick={onConfirm}
            className={
              request.danger
                ? 'inline-flex min-h-[44px] w-full min-w-[44px] items-center justify-center rounded-[var(--his-radius-sm)] bg-red-700 sm:w-auto px-4 py-2 text-sm font-medium text-white transition hover:bg-red-800 focus:outline-none focus:ring-2 focus:ring-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700'
                : 'inline-flex min-h-[44px] w-full min-w-[44px] items-center justify-center rounded-[var(--his-radius-sm)] bg-[image:var(--his-gradient-primary)] sm:w-auto px-4 py-2 text-sm font-medium text-white transition hover:bg-[image:var(--his-gradient-primary-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]'
            }
          >
            {request.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
