import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'CIS — Khám chữa bệnh ngoại trú | Viet HIS',
  description:
    'Cổng CIS cổng mới: đăng ký khám, khám ngoại trú, chỉ định, đơn thuốc, truyền dịch, nhập viện. Dữ liệu thật qua máy chủ — hệ thống gốc.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
