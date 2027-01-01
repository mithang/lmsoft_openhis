import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoadingState } from '@his-next/ui-web';
import { LoginForm } from '@/components/LoginForm';

export const metadata: Metadata = {
  title: 'Đăng nhập — MRQC | Viet HIS',
};

export default function LoginPage() {
  // MRQC r40 S3: fallback giữ landmark main + h1 sr-only khớp
  // title, tránh mất mốc định vị trong lúc chờ LoginForm.
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center px-4 py-8">
          <h1 className="sr-only">Đăng nhập</h1>
          <LoadingState label="Đang tải trang đăng nhập…" />
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
