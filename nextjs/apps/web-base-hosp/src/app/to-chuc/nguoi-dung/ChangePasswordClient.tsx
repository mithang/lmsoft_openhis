'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useRef, useState } from 'react';
import { validatePersonalPassword } from '@/lib/personal-password';

/**
 * dot-2396 (verify386 X-26/A350): form đổi mật khẩu cá nhân đúng
 * PersonalInfo.cshtml gốc — tài khoản readonly của phiên hiện tại,
 * mật khẩu mới + xác nhận, gốc không hỏi mật khẩu cũ. Gửi BFF
 * /api/doi-mat-khau (server ép khớp/độ phức tạp, tài khoản từ
 * session); form không khai tài khoản khác, không log mật khẩu,
 * thành công thì xóa cả hai ô.
 */
export function ChangePasswordClient({ account }: { account: string }) {
  const [newpwd, setNewpwd] = useState('');
  const [renewpwd, setRenewpwd] = useState('');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function submit() {
    if (busyRef.current) return;
    setError('');
    setNotice('');
    const invalid = validatePersonalPassword(newpwd, renewpwd);
    if (invalid) {
      setError(invalid);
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
      className="mt-6 max-w-xl rounded-md border border-slate-200 bg-white p-4"
      aria-label="Đổi mật khẩu cá nhân"
    >
      <h2 className="text-lg font-semibold text-slate-900">Đổi mật khẩu cá nhân</h2>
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
            className={inputCls}
            type="password"
            autoComplete="new-password"
            value={newpwd}
            disabled={busy}
            onChange={(e) => setNewpwd(e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-slate-700">Xác nhận mật khẩu mới *</span>
          <input
            className={inputCls}
            type="password"
            autoComplete="new-password"
            value={renewpwd}
            disabled={busy}
            onChange={(e) => setRenewpwd(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void submit();
            }}
          />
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
            type="button"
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
