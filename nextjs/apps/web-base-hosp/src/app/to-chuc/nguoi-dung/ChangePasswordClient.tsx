'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useEffect, useRef, useState } from 'react';
import { validatePersonalPassword } from '@/lib/personal-password';

/**
 * dot-2396 (verify386 X-26/A350): form đổi mật khẩu cá nhân đúng
 * PersonalInfo.cshtml gốc — tài khoản readonly của phiên hiện tại,
 * mật khẩu mới + xác nhận, gốc không hỏi mật khẩu cũ. Gửi BFF
 * /api/doi-mat-khau (server ép khớp/độ phức tạp, tài khoản từ
 * session); form không khai tài khoản khác, không log mật khẩu,
 * thành công thì xóa cả hai ô.
 */
export function ChangePasswordClient({
  account,
  mustChangePassword = false,
}: {
  account: string;
  /**
   * dot-2865 (X-26): phiên hạn chế buộc đổi mật khẩu (mật khẩu tạm
   * admin đặt lại) — banner cảnh báo + đổi xong chuyển trang chủ
   * (BFF đã xóa cờ phiên/DB trong cùng response).
   */
  mustChangePassword?: boolean;
}) {
  const [newpwd, setNewpwd] = useState('');
  const [renewpwd, setRenewpwd] = useState('');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  // dot-2617 (review106 X-21): lỗi validate gắn ô sai + focus,
  // mẫu BaseCrudClient dot-2614; lỗi máy chủ vẫn banner trần.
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
  // dot-2849 (review152 X-21): nút kích hoạt disabled={busy}/
  // unmount cùng nhánh lỗi/thành công làm focus rơi BODY suốt
  // chu kỳ bất đồng bộ, xong không ai trả — pending {gốc, kề,
  // panel} + armed gate theo chu kỳ thật, chỉ trả khi focus đã
  // rơi BODY (mẫu dot-2752/2811/2823/2828/2840).
  const pendingFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null);
  const pendingFocusArmedRef = useRef(false);
  useEffect(() => {
    if (!pendingFocusRef.current) return;
    if (busy) {
      pendingFocusArmedRef.current = true;
      return;
    }
    if (!pendingFocusArmedRef.current) return;
    const target = pendingFocusRef.current;
    pendingFocusRef.current = null;
    pendingFocusArmedRef.current = false;
    if (document.activeElement === document.body) {
      const origin = document.getElementById(target.id) as HTMLButtonElement | null;
      const fallback = document.getElementById(target.fallbackId) as
        | HTMLButtonElement
        | HTMLInputElement
        | HTMLSelectElement
        | null;
      if (origin && !origin.disabled) origin.focus();
      else if (fallback && !fallback.disabled) fallback.focus();
      else document.getElementById(target.panelId)?.focus();
    }
  }, [busy]);

  async function submit() {
    if (busyRef.current) return;
    setError('');
    setNotice('');
    setFieldError(null);
    const invalid = validatePersonalPassword(newpwd, renewpwd);
    if (invalid) {
      // Ô sai đầu tiên theo đúng thứ tự validate gốc: thiếu ô mới ->
      // newpwd; thiếu/lệch xác nhận -> renewpwd; độ phức tạp -> newpwd.
      const field = !newpwd.trim()
        ? 'newpwd'
        : !renewpwd.trim() || newpwd.trim() !== renewpwd.trim()
          ? 'renewpwd'
          : 'newpwd';
      failField(field, invalid);
      return;
    }
    if (!window.confirm('Đổi mật khẩu của tài khoản đang đăng nhập?')) return;
    // dot-2849: pending sau validate+confirm — lỗi validate giữ
    // focus ô sai, hủy confirm không cướp focus.
    pendingFocusRef.current = { id: 'change-password-submit-btn', fallbackId: 'change-password-newpwd', panelId: 'change-password-panel' };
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
        // dot-2865: cờ đã xóa phía BFF/DB, rời trang hạn chế.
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
    'min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600 disabled:opacity-60';
  return (
    <section
      id="change-password-panel"
      tabIndex={-1}
      aria-busy={busy}
      className="mt-6 max-w-xl rounded-md border border-slate-200 bg-white p-4"
      aria-label="Đổi mật khẩu cá nhân"
    >
      <h2 className="text-lg font-semibold text-slate-900">Đổi mật khẩu cá nhân</h2>
      {mustChangePassword ? (
        <p
          className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
          role="alert"
        >
          Hệ thống buộc đổi mật khẩu: tài khoản đang dùng mật khẩu tạm do quản
          trị đặt lại, các chức năng khác bị khóa tới khi đổi xong.
        </p>
      ) : null}
      <p className="mt-1 text-sm text-slate-600">
        Đúng biểu mẫu gốc: chỉ nhập mật khẩu mới và xác nhận — hệ thống gốc không hỏi mật khẩu cũ.
        Mật khẩu mới 6-16 ký tự, phải bao gồm chữ cái và số. Chỉ đổi được mật khẩu của tài khoản
        đang đăng nhập.
      </p>
      <div className="mt-4 grid gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-slate-700">Tài khoản</span>
          <input
            className={`${inputCls} bg-slate-50`}
            type="text"
            value={account}
            readOnly
            aria-readonly="true"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-slate-700">Mật khẩu mới *</span>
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
            <span id="change-password-newpwd-error" className="text-sm text-red-800">{fieldError.message}</span>
          ) : null}
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-slate-700">Xác nhận mật khẩu mới *</span>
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
            <span id="change-password-renewpwd-error" className="text-sm text-red-800">{fieldError.message}</span>
          ) : null}
        </label>
        {error ? (
          <p className="text-sm text-red-700" role="alert">
            {error}
          </p>
        ) : null}
        {notice ? (
          <p className="text-sm text-teal-800" role="status">
            {notice}
          </p>
        ) : null}
        <div>
          <button
            id="change-password-submit-btn"
            type="button"
            aria-controls="change-password-panel"
            className="min-h-[44px] rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
            disabled={busy}
            onClick={() => void submit()}
          >
            {busy ? 'Đang đổi…' : 'Xác nhận sửa'}
          </button>
        </div>
      </div>
    </section>
  );
}
