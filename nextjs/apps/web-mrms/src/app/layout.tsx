import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'MRMS — Quản lý hồ sơ bệnh án | Viet HIS',
  description:
    'Cổng MRMS cổng mới: trang đầu bệnh án, ký nhận / mượn-trả hồ sơ, số hóa, danh mục, báo cáo thống kê. Dữ liệu thật qua máy chủ — hệ thống gốc.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
