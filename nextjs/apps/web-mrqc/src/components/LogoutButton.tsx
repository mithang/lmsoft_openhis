'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppButton } from '@his-next/ui-web';

/**
 * dot-1616: chỉ chuyển về /login khi máy chủ xác nhận đã đăng xuất
 * (HTTP ok + body ok). Trước đây fetch lỗi HTTP vẫn điều hướng như đã
 * đăng xuất (phiên có thể còn), còn lỗi mạng thành unhandled rejection
 * không thông báo. Chặn bấm đúp trong lúc đang đăng xuất.
 */
export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);
  async function logout() {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean } | null;
      if (!res.ok || json?.ok !== true) throw new Error('logout failed');
      router.push('/login');
      router.refresh();
    } catch {
      setError('Chưa đăng xuất được — phiên có thể vẫn còn. Vui lòng thử lại.');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  return (
    <span className="inline-flex max-w-full min-w-0 flex-col items-start gap-1">
      {/* MRQC r13 S3: aria-disabled thay disabled/loading tự khóa —
          focus không rơi về body khi đang đăng xuất/lỗi, guard
          busyRef vẫn chặn bấm đúp. */}
      {/* MRQC r49 S3: Label-in-Name khi bận — aria-label bắt đầu
          bằng đúng chữ đang hiện + ngữ cảnh đăng xuất.
          MRQC r70 S3: vùng status sr-only luôn mounted thông
          báo tiến trình đăng xuất (đổi tên nút đang giữ focus
          không được thông báo tin cậy) và là đích
          aria-describedby lý do khóa của nút khi đang xử lý. */}
      <AppButton variant="secondary" aria-label={busy ? 'Đang xử lý… đăng xuất' : undefined} aria-describedby={busy ? 'mrqc-logout-status' : undefined} aria-disabled={busy || undefined} aria-busy={busy || undefined} className={`min-w-[44px] max-w-full whitespace-normal break-words [overflow-wrap:anywhere] ${busy ? 'cursor-not-allowed opacity-50' : ''}`} onClick={() => void logout()}>
        {busy ? 'Đang xử lý…' : 'Đăng xuất'}
      </AppButton>
      <span id="mrqc-logout-status" role="status" className="sr-only">
        {busy ? 'Đang đăng xuất, vui lòng chờ…' : ''}
      </span>
      {/* MRQC r39 S3: vùng role="alert" luôn mounted, trống
          sr-only — chèn kèm nội dung không được thông báo
          tin cậy khi đăng xuất lỗi. */}
      <span role="alert" className={error ? 'max-w-full min-w-0 break-words [overflow-wrap:anywhere] rounded-md bg-white px-2 py-1 text-sm font-medium text-red-800' : 'sr-only'}>
        {error ?? ''}
      </span>
    </span>
  );
}
