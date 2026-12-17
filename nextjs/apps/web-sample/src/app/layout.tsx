import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Viet HIS — Trang mẫu Phase 0',
  description: 'Ứng dụng mẫu chứng minh máy chủ + xác thực SSO qua API thật.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
