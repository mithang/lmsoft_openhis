'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useRef, useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import { bffErrorText, bffNoteText } from '@/lib/bff-envelope';

/**
 * dot-162 — form đổi mật khẩu cá nhân đúng gốc
 * SubmitPersonalPassword(newpwd, renewpwd): chỉ mật khẩu mới + nhập lại,
 * KHÔNG có mật khẩu cũ (gốc không hỏi). Gửi BFF /api/doi-mat-khau;
 * userCode lấy từ session phía BFF, form không khai tài khoản.
 */
export function ChangePasswordForm() {
  const [newpwd, setNewpwd] = useState('');
  const [renewpwd, setRenewpwd] = useState('');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false); // dot-1692: bấm đúp trước khi nút kịp disabled gửi đổi mật khẩu 2 lần
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function submit() {
    if (busyRef.current) return;
    setError('');
    setNotice('');
    if (!newpwd.trim()) return setError('Vui lòng nhập mật khẩu mới');
    if (renewpwd !== newpwd) return setError('Hai lần nhập mật khẩu không khớp');
    if (!/^(?![0-9]+$)(?![a-zA-Z]+$)[0-9A-Za-z]{6,16}$/.test(newpwd)) {
      return setError('Mật khẩu chưa đủ phức tạp: 6-16 ký tự, phải bao gồm chữ cái và số');
    }
    if (!window.confirm('Đổi mật khẩu của tài khoản đang đăng nhập?')) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const res = await fetch('/api/doi-mat-khau', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newpwd, renewpwd }),
      });
      const json = (await res.json().catch(() => null)) as { ok?: unknown; data?: unknown; error?: unknown } | null; // dot-1796
      // dot-1611: error/data object-blank không thành "[object Object]"/
      // crash notice sau khi đổi đã thành công. Payload giữ nguyên.
      if (!res.ok || json?.ok !== true) throw new Error(bffErrorText(json?.error, `Lỗi ${res.status}`));
      setNotice(bffNoteText(json.data) ?? 'Đặt lại mật khẩu thành công.');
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
    'min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600';
  return (
    <section className="mt-6 max-w-xl rounded-md border border-slate-200 p-4" aria-label="Đổi mật khẩu cá nhân">
      <p className="text-sm text-slate-600">
        Đúng biểu mẫu gốc: chỉ nhập mật khẩu mới và
        nhập lại — gốc không hỏi mật khẩu cũ nên biểu mẫu này cũng không có ô mật khẩu cũ. Mật khẩu mới
        6-16 ký tự, gồm cả chữ cái và số. Tài khoản được đổi là tài khoản trong phiên đăng nhập hiện
        tại (máy chủ lấy từ phiên đăng nhập, không khai được tài khoản khác).
      </p>
      <div className="mt-4 grid gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-slate-700">Mật khẩu mới *</span>
          <input
            className={inputCls}
            type="password"
            autoComplete="new-password"
            value={newpwd}
            onChange={(e) => setNewpwd(e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-slate-700">Nhập lại mật khẩu mới *</span>
          <input
            className={inputCls}
            type="password"
            autoComplete="new-password"
            value={renewpwd}
            onChange={(e) => setRenewpwd(e.target.value)}
          />
        </label>
      </div>
      <div className="mt-4">
        <AppButton loading={busy} onClick={() => void submit()}>
          Đổi mật khẩu
        </AppButton>
      </div>
      {error ? (
        <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="mt-3 rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</p>
      ) : null}
    </section>
  );
}
