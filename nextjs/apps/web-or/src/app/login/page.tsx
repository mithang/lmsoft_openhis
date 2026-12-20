import { Suspense } from 'react';
import { headers } from 'next/headers';
import { LoadingState } from '@his-next/ui-web';
import { LoginForm } from '@/components/LoginForm';
import { resolveLoginNextPath } from '@/lib/safe-next';

interface PageProps {
  searchParams: Promise<{ next?: string | string[] }>;
}

export default async function LoginPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  // dot-1923: deep link bị middleware rewrite sang /login (không có
  // cookie SSO) mang đích qua header nội bộ `x-login-next` — query
  // của URL gốc thuộc trang đích nên header thắng; vào thẳng
  // /login?next=... thì header vắng (middleware đã xóa header giả)
  // và query là fallback như cũ. Đích xấu/đệm khoảng trắng -> `/`
  // (resolveLoginNextPath, không nới luật dot-1852/1911).
  const queryNext = Array.isArray(sp.next) ? sp.next[0] : sp.next;
  const initialNext = resolveLoginNextPath(
    (await headers()).get('x-login-next'),
    queryNext,
  );
  return (
    <Suspense fallback={<LoadingState label="Đang tải trang đăng nhập..." />}>
      <LoginForm initialNext={initialNext} />
    </Suspense>
  );
}
