import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'PDS — Hệ thống dược | Viet HIS',
  description:
    'Cổng PDS cổng mới: nhập kho, tồn kho, phát thuốc ngoại trú/nội trú, kiểm kê, duyệt giá, cảnh báo hết hạn. Dữ liệu thật qua máy chủ — hệ thống gốc.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
