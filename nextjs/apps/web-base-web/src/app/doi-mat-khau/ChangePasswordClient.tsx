'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useRef, useState } from 'react';
import { validatePersonalPassword } from '@/lib/personal-password';

/**
 * Vòng 28 S2 (MustChangePassword, mẫu web-base-hosp dot-2396):
 * form đổi mật khẩu cá nhân đúng PersonalInfo.cshtml gốc — tài
 * khoản readonly của phiên hiện tại, mật khẩu mới + xác nhận, gốc
 * không hỏi mật khẩu cũ. Gửi BFF /api/doi-mat-khau (server ép
 * khớp/độ phức tạp, tài khoản từ session); form không khai tài
 * khoản khác, không log mật khẩu, thành công thì xóa cả hai ô.
 * Senior tự approve UI: thẻ trắng ocean đồng bộ đăng nhập, banner
 * hổ phách khi phiên hạn chế, ô nhập/nút tối thiểu 44px, lỗi
 * validate gắn đúng ô + đưa focus về ô sai (mẫu hosp dot-2617).
 */
export function ChangePasswordClient({
  account,
  mustChangePassword = false,
}: {
  account: string;
  /**
   * Phiên hạn chế buộc đổi mật khẩu (mật khẩu tạm quản trị đặt
   * lại) — banner cảnh báo + đổi xong chuyển trang chủ (BFF đã xóa
   * cờ phiên/DB trong cùng response).
   */
  mustChangePassword?: boolean;
}) {
  const [newpwd, setNewpwd] = useState('');
  const [renewpwd, setRenewpwd] = useState('');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [fieldError, setFieldError] = useState<{ name: string; message: string } | null>(null);
  function failField(name: string, message: string) {
    setError(message);
    setFieldError({ name, message });
    requestAnimationFrame(() =>
      document.getElementById(`change-password-${name}`)?.focus(),
    );
  }
  function clearFieldError(name: string) {
    setFieldError((prev) => (prev?.name === name ? null : prev));
  }

  async function submit() {
    if (busyRef.current) return;
    setError('');
    setNotice('');
    setFieldError(null);
    const invalid = validatePersonalPassword(newpwd, renewpwd);
    if (invalid) {
      // Ô sai đầu tiên theo đúng thứ tự validate gốc: thiếu ô mới
      // -> newpwd; thiếu/lệch xác nhận -> renewpwd; độ phức tạp
      // -> newpwd.
      const field = !newpwd.trim()
        ? 'newpwd'
        : !renewpwd.trim() || newpwd.trim() !== renewpwd.trim()
          ? 'renewpwd'
          : 'newpwd';
      failField(field, invalid);
      return;
    }
    if (!window.confirm('Đổi mật khẩu của tài khoản đang đăng nhập?')) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const res = await fetch('/api/doi-mat-khau', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newpwd: newpwd.trim(), renewpwd: renewpwd.trim() }),
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: unknown;
        data?: unknown;
        error?: unknown;
      } | null;
      if (!res.ok || json?.ok !== true) {
        throw new Error(
          typeof json?.error === 'string' && json.error.trim()
            ? json.error
            : `Đổi mật khẩu thất bại (lỗi ${res.status})`,
        );
      }
      setNotice(
        typeof json.data === 'string' && json.data.trim()
          ? json.data
          : 'Đặt lại mật khẩu thành công.',
      );
      setNewpwd('');
      setRenewpwd('');
      if (mustChangePassword) {
        // Cờ đã xóa phía BFF/DB, rời trang hạn chế.
        window.location.assign('/');
        return;
      }
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Đổi mật khẩu thất bại'));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  const inputCls =
    'his-input min-h-[48px] w-full px-3 py-2.5 text-base outline-none focus:border-[#0A4D73] focus:ring-2 focus:ring-[#0A5C8C] disabled:opacity-60';
  const labelCls =
    'text-sm font-semibold text-[var(--his-ocean-text)]';
  return (
    <section
      id="change-password-panel"
      tabIndex={-1}
      aria-busy={busy}
      className="relative mt-4 overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-5 shadow-lg sm:p-6"
      aria-label="Đổi mật khẩu cá nhân"
    >
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#073B5C] via-[#0A5C8C] to-[#1283C3]" />
      <h2 className="text-base font-bold text-[var(--his-ocean-deep)]">
        Đổi mật khẩu cá nhân
      </h2>
      {mustChangePassword ? (
        <p
          className="mt-3 rounded-2xl border border-amber-200 border-l-4 border-l-amber-500 bg-gradient-to-b from-amber-50 to-white px-3 py-2.5 text-sm font-medium text-amber-900 shadow-sm"
          role="alert"
        >
          Hệ thống buộc đổi mật khẩu: tài khoản đang dùng mật khẩu tạm do quản
          trị đặt lại, các chức năng khác bị khóa tới khi đổi xong.
        </p>
      ) : null}
      <p className="mt-2 text-sm leading-relaxed text-[var(--his-ocean-text-muted)]">
        Đúng biểu mẫu gốc: chỉ nhập mật khẩu mới và xác nhận — hệ thống gốc không hỏi mật khẩu cũ.
        Mật khẩu mới 6-16 ký tự, phải bao gồm chữ cái và số. Chỉ đổi được mật khẩu của tài khoản
        đang đăng nhập.
      </p>
      <div className="mt-4 grid gap-4">
        <label className="flex flex-col gap-1.5">
          <span className={labelCls}>Tài khoản</span>
          <input
            className={`${inputCls} bg-[var(--his-ocean-bg)]`}
            type="text"
            value={account}
            readOnly
            aria-readonly="true"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={labelCls}>Mật khẩu mới *</span>
          <input
            id="change-password-newpwd"
            className={inputCls}
            type="password"
            autoComplete="new-password"
            required
            aria-required="true"
            aria-invalid={fieldError?.name === 'newpwd' ? true : undefined}
            aria-describedby={fieldError?.name === 'newpwd' ? 'change-password-newpwd-error' : undefined}
            value={newpwd}
            disabled={busy}
            onChange={(e) => { setNewpwd(e.target.value); clearFieldError('newpwd'); }}
          />
          {fieldError?.name === 'newpwd' ? (
            <span id="change-password-newpwd-error" className="text-sm font-medium text-red-700">{fieldError.message}</span>
          ) : null}
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={labelCls}>Xác nhận mật khẩu mới *</span>
          <input
            id="change-password-renewpwd"
            className={inputCls}
            type="password"
            autoComplete="new-password"
            required
            aria-required="true"
            aria-invalid={fieldError?.name === 'renewpwd' ? true : undefined}
            aria-describedby={fieldError?.name === 'renewpwd' ? 'change-password-renewpwd-error' : undefined}
            value={renewpwd}
            disabled={busy}
            onChange={(e) => { setRenewpwd(e.target.value); clearFieldError('renewpwd'); }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void submit();
            }}
          />
          {fieldError?.name === 'renewpwd' ? (
            <span id="change-password-renewpwd-error" className="text-sm font-medium text-red-700">{fieldError.message}</span>
          ) : null}
        </label>
        {error ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800" role="alert">
            {error}
          </p>
        ) : null}
        {notice ? (
          <p className="rounded-xl border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] px-3 py-2 text-sm font-medium text-[#073B5C]" role="status">
            {notice}
          </p>
        ) : null}
        <div>
          <button
            id="change-password-submit-btn"
            type="button"
            aria-controls="change-password-panel"
            className="his-btn-primary min-h-[48px] w-full px-5 text-base focus:outline-none focus:ring-2 focus:ring-[#0A5C8C] disabled:opacity-60 sm:w-auto"
            disabled={busy}
            onClick={() => void submit()}
          >
            {busy ? 'Đang đổi…' : 'Xác nhận đổi mật khẩu'}
          </button>
        </div>
      </div>
    </section>
  );
}
