import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'OR — Hệ thống phòng mổ | Viet HIS',
  description:
    'Cổng OR cổng mới: đơn xin mổ, lịch mổ, sắp xếp ca mổ, phòng mổ, gây mê, đăng ký sau mổ. Dữ liệu thật qua máy chủ — hệ thống gốc.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
