'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppButton } from '@his-next/ui-web';

export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // dot-1966: khóa đồng bộ double-click (POST logout hai lần +
  // push/refresh đua nhau); lỗi mạng/HTTP không giả vờ đã đăng
  // xuất — ở lại trang kèm lỗi, phiên có thể còn sống.
  const busyRef = useRef(false);
  // Vòng 28 S4 a11y: nút đăng xuất không tự vô hiệu bằng
  // disabled/loading gốc khi đang giữ tiêu điểm (tiêu điểm rơi
  // về đầu trang, lỗi hiện ra mà không ai nhận) — aria-disabled
  // + guard busyRef đúng điều kiện cũ theo mẫu vòng 25 S4b,
  // lỗi kết quả nhận tiêu điểm qua vùng tabIndex -1.
  // Vòng 70 S3 a11y: mọi viền tiêu điểm kèm Highlight ở
  // forced-colors; hộp lỗi nhận tiêu điểm chương trình sau
  // bấm chuột nên có ring focus: thật + Highlight ép.
  // Vòng 63 S3 a11y: aria-disabled không phải disabled gốc nên
  // ở forced-colors trình duyệt không tự xám nút đang khóa —
  // chữ/viền khóa lấy GrayText hệ thống như vòng 58/61/62,
  // giao diện thường giữ nguyên.
  const errorRef = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    if (error && !busy) errorRef.current?.focus();
  }, [error, busy]);
  async function logout() {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      router.push('/login');
      router.refresh();
    } catch {
      setError('Đăng xuất thất bại, vui lòng thử lại');
      busyRef.current = false;
      setBusy(false);
    }
  }
  return (
    <>
      {/* Vòng 31 S1: chữ xanh biển đậm semibold tường minh, khớp
          nút Đổi mật khẩu/Về trang chủ SSO kề bên; trong thanh
          bên máy tính, ngoại lệ globals.css cho
          .his-session-action.text-slate-800 giữ chữ đậm này
          thay vì chữ sáng của thanh bên trên nền nút trắng. */}
      <AppButton variant="secondary" className="his-session-action min-h-[44px] min-w-[44px] font-semibold text-[#003087] aria-disabled:cursor-not-allowed aria-disabled:border-[#d0d7de] aria-disabled:bg-[#f0f4f5] aria-disabled:text-[#425466] aria-disabled:hover:bg-[#f0f4f5] aria-disabled:forced-colors:border-[GrayText] aria-disabled:forced-colors:text-[GrayText] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight]" aria-disabled={busy} aria-busy={busy || undefined} onClick={() => void logout()}>
        {busy ? 'Đang đăng xuất…' : 'Đăng xuất'}
      </AppButton>
      {/* dot-3352 mục #7 ReturnSSOHome: về trang chủ SSO sau đăng nhập
          (hủy phiên cổng này, giữ phiên đăng nhập chung). Thẻ <a>
          thường, không next/link — prefetch không được GET hủy phiên.
          Vòng 35 S2 mẫu 3: nút trắng chữ #003087, viền xám. */}
      {/* Vòng 88 S3 a11y: liên kết tắt outline + ring box-shadow ở focus: thêm bộ bốn lớp focus:forced-colors:!outline… Highlight như hộp lỗi dưới (mẫu vòng 67/82), tiêu điểm chuột không vô hình ở forced-colors. */}
      <a
        href="/api/auth/return-sso-home"
        aria-label="Về trang chủ SSO, giữ phiên đăng nhập chung"
        className="his-session-action inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-4 py-2 text-sm font-medium text-[#003087] shadow-none transition hover:border-[#003087] hover:bg-[#F0F4F5] focus:outline-none focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]"
      >
        Về trang chủ SSO
      </a>
      {/* Vòng 68 S2 mẫu 3: hộp lỗi trắng hết ngang, viền xám
          nhạt + vạch trái đỏ lỗi như Mau3States/mọi hộp lỗi
          khác của cổng, bỏ viền hồng mỏng border-red-200 còn
          sót từ vòng 41, không nền hồng. Vòng 77 S3 a11y: vạch
          trái đỏ có Highlight ở forced-colors. */}
      {error ? (
        <span ref={errorRef} tabIndex={-1} role="alert" className="inline-flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words rounded-sm border border-[#d8dde0] border-l-4 border-l-red-700 bg-white px-3 py-2 text-left text-sm font-medium text-red-800 shadow-none forced-colors:border-l-[Highlight] [overflow-wrap:anywhere] focus:outline-none focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight]">
          {error}
        </span>
      ) : null}
    </>
  );
}
