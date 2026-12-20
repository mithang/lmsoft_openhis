'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppButton } from '@his-next/ui-web';

export function LogoutButton() {
  const router = useRouter();
  // dot-1954: bấm đúp/xếp hàng trước khi nút kịp khóa thì hai
  // POST đăng xuất + hai lần push/refresh chồng nhau — ref claim
  // đồng bộ chặn lần thứ hai, loading khóa nút sau render; cùng
  // endpoint và điều hướng /login + refresh như cũ, lỗi fetch
  // vẫn nổi lên như cũ nhưng finally mở khóa để bấm lại được.
  const logoutBusyRef = useRef(false);
  const [loading, setLoading] = useState(false);
  async function logout() {
    if (logoutBusyRef.current) return;
    logoutBusyRef.current = true;
    setLoading(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } finally {
      logoutBusyRef.current = false;
      setLoading(false);
    }
  }
  return <AppButton variant="secondary" loading={loading} onClick={logout}>Đăng xuất</AppButton>;
}
