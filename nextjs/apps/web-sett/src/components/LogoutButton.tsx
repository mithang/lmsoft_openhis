'use client';

import { useRef } from 'react';
import { useRouter } from 'next/navigation';
import { AppButton } from '@his-next/ui-web';
import { clearRecentLookups } from '@/lib/recent-lookups';

export function LogoutButton() {
  const router = useRouter();
  const busyRef = useRef(false); // dot-1692: bấm đúp gửi đăng xuất 2 lần
  async function logout() {
    if (busyRef.current) return;
    busyRef.current = true;
    // Lịch sử tra cứu gần đây (#27) chỉ có ý nghĩa trong ca làm việc: xóa
    // khỏi máy này khi đăng xuất để ca sau không thấy tên BN của ca trước.
    clearRecentLookups();
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Mạng lỗi: vẫn về /login; phiên còn hiệu lực thì middleware đưa
      // ngược lại trang trong, không kẹt unhandled rejection ở trang cũ.
    }
    router.push('/login');
    router.refresh();
  }
  return <AppButton variant="secondary" onClick={logout}>Đăng xuất</AppButton>;
}
