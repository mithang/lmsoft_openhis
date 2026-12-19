'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppButton } from '@his-next/ui-web';

export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function logout() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      // dot-1631: HTTP lỗi/mạng hỏng từng vẫn đẩy về /login như đã
      // đăng xuất trong khi phiên server còn sống (quay lại là vào
      // thẳng); chỉ chuyển trang khi server xác nhận đã hủy phiên.
      // dot-1640: HTTP 200 kèm ok:false cũng chưa hủy phiên.
      const json = (await res.json().catch(() => null)) as { ok?: boolean } | null;
      if (!res.ok || json?.ok !== true) throw new Error(`HTTP ${res.status}`);
      router.push('/login');
      router.refresh();
    } catch {
      setError('Chưa đăng xuất được, vui lòng thử lại.');
      setBusy(false);
    }
  }
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <AppButton variant="secondary" onClick={logout} disabled={busy}>
        {busy ? 'Đang đăng xuất…' : 'Đăng xuất'}
      </AppButton>
      {error ? (
        <span role="alert" className="text-xs text-red-700">
          {error}
        </span>
      ) : null}
    </span>
  );
}
