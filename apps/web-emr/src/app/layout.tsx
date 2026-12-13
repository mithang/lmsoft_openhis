import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'EMR — Bệnh án điện tử | Viet HIS',
  description:
    'Portal EMR Next.js: bệnh nhân, trang bìa bệnh án, ghi chép lâm sàng, y lệnh, điều dưỡng, ký duyệt. Dữ liệu thật qua BFF — BaseAPI .NET.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
