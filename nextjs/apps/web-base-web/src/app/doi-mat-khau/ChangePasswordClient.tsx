'use client';
// Vòng 83 S3 (a11y): đích nhận tiêu điểm chương trình trong tệp
// này thêm vòng nhấn khi nhận tiêu điểm và đủ bốn lớp viền
// Highlight ở forced-colors — trước đây nhánh tiêu điểm thường
// tắt viền, chỉ còn viền bàn phím nên sau bấm chuột vô hình.
import { friendlyErrorMessage } from '@his-next/i18n';

import { useEffect, useRef, useState } from 'react';
import { validatePersonalPassword } from '@/lib/personal-password';

/**
 * Vòng 28 S2 (MustChangePassword, mẫu web-base-hosp dot-2396):
 * form đổi mật khẩu cá nhân đúng PersonalInfo.cshtml gốc — tài
 * khoản readonly của phiên hiện tại, mật khẩu mới + xác nhận, gốc
 * không hỏi mật khẩu cũ. Gửi BFF /api/doi-mat-khau (server ép
 * khớp/độ phức tạp, tài khoản từ session); form không khai tài
 * khoản khác, không log mật khẩu, thành công thì xóa cả hai ô.
 * Vòng 37 S5 mẫu 3: thẻ trắng phẳng viền xám, vạch đỉnh một xanh
 * #003087 duy nhất, banner trắng viền trái xanh khi phiên hạn chế,
 * ô nhập/nút tối thiểu 44px, lỗi
 * validate gắn đúng ô + đưa focus về ô sai (mẫu hosp dot-2617).
 * Vòng 29 S3 a11y: thẻ form thật (Enter gửi ở mọi ô), nút gửi
 * aria-disabled + guard busyRef và ô mật khẩu readOnly khi đang
 * gửi để tiêu điểm không rơi về đầu trang (mẫu vòng 28 S4), lỗi
 * máy chủ/thông báo thành công nhận tiêu điểm qua vùng tabIndex
 * -1, lỗi validate chỉ hiện ở đúng ô (không banner trùng), gợi
 * ý quy tắc gắn aria-describedby, nhãn htmlFor tường minh.
 * Vòng 58 S3 (a11y): nút gửi aria-disabled khi đang gửi lấy chữ
 * GrayText và bỏ mờ opacity trong forced-colors (trình duyệt
 * không tự xám aria-disabled như disabled gốc, opacity còn làm
 * mờ thêm màu hệ thống); giao diện thường giữ nguyên.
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
  // Vòng 29 S3: lỗi máy chủ/thông báo thành công nhận tiêu điểm
  // sau khi hết bận — nút gửi/ô nhập không còn disabled gốc nên
  // tiêu điểm không rơi về đầu trang trong lúc chờ, và kết quả
  // hiện ra được đưa thẳng tới người dùng bàn phím.
  const errorRef = useRef<HTMLParagraphElement | null>(null);
  const noticeRef = useRef<HTMLParagraphElement | null>(null);
  const pendingResultFocusRef = useRef(false);
  useEffect(() => {
    if (busy || !pendingResultFocusRef.current) return;
    pendingResultFocusRef.current = false;
    (errorRef.current ?? noticeRef.current)?.focus();
  }, [busy, error, notice]);

  function failField(name: string, message: string) {
    // Vòng 29 S3: chỉ dòng lỗi dưới ô sai, không banner trùng
    // (banner cũ không xóa khi sửa ô, đọc trùng rồi đọc lỗi cũ).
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
      pendingResultFocusRef.current = true;
    } catch (e) {
      pendingResultFocusRef.current = true;
      setError(friendlyErrorMessage(e, 'Đổi mật khẩu thất bại'));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  const inputCls =
    'his-input min-h-[48px] w-full rounded-sm border border-[#768692] bg-white px-3 py-2.5 text-base text-[#1F2A33] outline-none focus:border-[#003087] focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003087] disabled:opacity-70';
  const labelCls = 'text-sm font-semibold text-[#1F2A33]';
  return (
    <section
      id="change-password-panel"
      tabIndex={-1}
      aria-busy={busy || undefined}
      className="mt-4 w-full max-w-none rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white p-5 shadow-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:forced-colors:outline-[Highlight] sm:p-6"
      aria-labelledby="change-password-heading"
    >
      {/* Vòng 91 S2: section bổ sung ring khi nhận tiêu điểm và
          viền forced-colors như thông báo lỗi/thành công cùng tệp. */}
      {/* Vòng 46 S3 (a11y): section tabIndex -1 nay có viền tiêu
          điểm khi nhận focus và lấy tên từ chính tiêu đề h2 qua
          aria-labelledby thay aria-label trùng chữ tiêu đề. */}
      <h2 id="change-password-heading" className="text-base font-bold text-[#1F2A33]">
        Đổi mật khẩu cá nhân
      </h2>
      {mustChangePassword ? (
        <p
          className="mt-3 w-full min-w-0 max-w-none break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-3 py-2.5 text-left text-sm font-medium text-[#003087] shadow-none"
          role="alert"
        >
          <span className="text-[#1F2A33]">Hệ thống buộc đổi mật khẩu: tài khoản đang dùng mật khẩu tạm do quản
          trị đặt lại, các chức năng khác bị khóa tới khi đổi xong.</span>
        </p>
      ) : null}
      <p id="change-password-hint" className="mt-2 w-full max-w-none text-sm leading-relaxed text-[#42525E]">
        Đúng biểu mẫu gốc: chỉ nhập mật khẩu mới và xác nhận — hệ thống gốc không hỏi mật khẩu cũ.
        Mật khẩu mới 6-16 ký tự, phải bao gồm chữ cái và số. Chỉ đổi được mật khẩu của tài khoản
        đang đăng nhập.
      </p>
      <form
        noValidate
        aria-label="Biểu mẫu đổi mật khẩu cá nhân"
        aria-busy={busy || undefined}
        onSubmit={(e) => { e.preventDefault(); void submit(); }}
        className="mt-4 grid gap-4"
      >
        {/* Vòng 100 S2 mẫu 3: dòng giải thích sao bắt buộc như
            biểu mẫu CRUD và hai sao nhãn mật khẩu về họ sao
            xanh đậm font-bold #003087 toàn cổng (trước đây sao
            không class, chìm theo mực nhãn và không dòng nào
            giải thích dấu *); giữ nguyên required/aria và logic. */}
        <p className="text-sm text-[#42525E]">
          Trường có dấu <span aria-hidden="true" className="font-bold text-[#003087]">*</span> là bắt buộc.
        </p>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="change-password-account" className={labelCls}>Tài khoản</label>
          <input
            id="change-password-account"
            name="username"
            autoComplete="username"
            className={`${inputCls} bg-[#F0F4F5]`}
            type="text"
            value={account}
            readOnly
            aria-readonly="true"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="change-password-newpwd" className={labelCls}>Mật khẩu mới<span aria-hidden="true" className="font-bold text-[#003087]"> *</span></label>
          <input
            id="change-password-newpwd"
            className={inputCls}
            type="password"
            autoComplete="new-password"
            required
            aria-required="true"
            aria-invalid={fieldError?.name === 'newpwd' ? true : undefined}
            aria-describedby={fieldError?.name === 'newpwd' ? 'change-password-hint change-password-newpwd-error' : 'change-password-hint'}
            value={newpwd}
            readOnly={busy}
            aria-readonly={busy ? true : undefined}
            onChange={(e) => { setNewpwd(e.target.value); clearFieldError('newpwd'); }}
          />
          {fieldError?.name === 'newpwd' ? (
            <span id="change-password-newpwd-error" className="text-sm font-medium text-red-700">{fieldError.message}</span>
          ) : null}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="change-password-renewpwd" className={labelCls}>Xác nhận mật khẩu mới<span aria-hidden="true" className="font-bold text-[#003087]"> *</span></label>
          <input
            id="change-password-renewpwd"
            className={inputCls}
            type="password"
            autoComplete="new-password"
            required
            aria-required="true"
            aria-invalid={fieldError?.name === 'renewpwd' ? true : undefined}
            aria-describedby={fieldError?.name === 'renewpwd' ? 'change-password-hint change-password-renewpwd-error' : 'change-password-hint'}
            value={renewpwd}
            readOnly={busy}
            aria-readonly={busy ? true : undefined}
            onChange={(e) => { setRenewpwd(e.target.value); clearFieldError('renewpwd'); }}
          />
          {fieldError?.name === 'renewpwd' ? (
            <span id="change-password-renewpwd-error" className="text-sm font-medium text-red-700">{fieldError.message}</span>
          ) : null}
        </div>
        {error ? (
          <p ref={errorRef} tabIndex={-1} className="w-full min-w-0 max-w-none break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#B91C1C] bg-white px-3 py-2 text-left text-sm font-medium text-[#B91C1C] shadow-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:forced-colors:outline-[Highlight]" role="alert">
            {error}
          </p>
        ) : null}
        {notice ? (
          <p ref={noticeRef} tabIndex={-1} className="w-full min-w-0 max-w-none break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-3 py-2 text-left text-sm font-medium text-[#003087] shadow-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:forced-colors:outline-[Highlight]" role="status">
            <span className="text-[#1F2A33]">{notice}</span>
          </p>
        ) : null}
        <div>
          <button
            id="change-password-submit-btn"
            type="submit"
            aria-controls="change-password-panel"
            aria-disabled={busy}
            aria-busy={busy || undefined}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-sm bg-[#003087] px-5 py-2 text-base font-semibold text-white shadow-none hover:bg-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 aria-disabled:cursor-not-allowed aria-disabled:opacity-70 aria-disabled:forced-colors:text-[GrayText] aria-disabled:forced-colors:opacity-100 sm:w-auto"
          >
            {busy ? 'Đang đổi…' : 'Xác nhận đổi mật khẩu'}
          </button>
        </div>
      </form>
    </section>
  );
}
