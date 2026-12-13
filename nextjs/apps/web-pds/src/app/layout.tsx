import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'PDS — Hệ thống dược | Viet HIS',
  description:
    'Portal PDS Next.js: nhập kho, tồn kho, phát thuốc ngoại trú/nội trú, kiểm kê, duyệt giá, cảnh báo hết hạn. Dữ liệu thật qua BFF — BaseAPI .NET.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
