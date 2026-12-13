'use client';

import { useRouter } from 'next/navigation';
import { AppButton } from '@his-next/ui-web';
import { clearRecentLookups } from '@/lib/recent-lookups';

export function LogoutButton() {
  const router = useRouter();
  async function logout() {
    // Lịch sử tra cứu gần đây (#27) chỉ có ý nghĩa trong ca làm việc: xóa
    // khỏi máy này khi đăng xuất để ca sau không thấy tên BN của ca trước.
    clearRecentLookups();
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }
  return <AppButton variant="secondary" onClick={logout}>Đăng xuất</AppButton>;
}
