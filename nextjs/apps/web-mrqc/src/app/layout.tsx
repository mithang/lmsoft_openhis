import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'MRQC — Kiểm soát chất lượng hồ sơ bệnh án | Viet HIS',
  description:
    'Cổng kiểm soát chất lượng hồ sơ bệnh án MRQC: danh sách hồ sơ chờ kiểm soát chất lượng, chấm điểm, tin nhắn phản hồi và đơn xin bệnh án. Dữ liệu thật từ hệ thống gốc.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
