import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoadingState } from '@his-next/ui-web';
import { LoginForm } from '@/components/LoginForm';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Đăng nhập | Base HOSP',
};

export default function LoginPage() {
  // dot-3337 OCEAN: nền trắng xanh nhạt sạch quanh biểu mẫu thật;
  // LoginForm/chức năng đăng nhập giữ nguyên (ngoài phạm vi slice).
  return (
    <div className="min-h-dvh bg-[#F2F8FC]">
      <Suspense fallback={<LoadingState label="Đang tải trang đăng nhập…" />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
