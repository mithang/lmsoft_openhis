'use client';

import { useRouter } from 'next/navigation';
import { AppButton } from '@his-next/ui-web';

export function LogoutButton() {
  const router = useRouter();
  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }
  return <AppButton variant="secondary" onClick={logout}>Đăng xuất</AppButton>;
}
