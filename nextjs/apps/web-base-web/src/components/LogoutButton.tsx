'use client';

import { useRef, useState } from 'react';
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
      <AppButton variant="secondary" disabled={busy} loading={busy} onClick={() => void logout()}>
        {busy ? 'Đang đăng xuất…' : 'Đăng xuất'}
      </AppButton>
      {error ? (
        <span role="alert" className="text-sm text-red-700">
          {error}
        </span>
      ) : null}
    </>
  );
}
