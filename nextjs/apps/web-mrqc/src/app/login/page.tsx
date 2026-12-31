import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoadingState } from '@his-next/ui-web';
import { LoginForm } from '@/components/LoginForm';

export const metadata: Metadata = {
  title: 'Đăng nhập — MRQC | Viet HIS',
};

export default function LoginPage() {
  return (
    <Suspense fallback={<LoadingState label="Đang tải trang đăng nhập…" />}>
      <LoginForm />
    </Suspense>
  );
}
