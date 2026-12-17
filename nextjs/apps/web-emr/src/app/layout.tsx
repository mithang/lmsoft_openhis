import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'EMR — Bệnh án điện tử | Viet HIS',
  description:
    'Cổng EMR cổng mới: bệnh nhân, trang bìa bệnh án, ghi chép lâm sàng, y lệnh, điều dưỡng, ký duyệt. Dữ liệu thật qua máy chủ — hệ thống gốc.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
