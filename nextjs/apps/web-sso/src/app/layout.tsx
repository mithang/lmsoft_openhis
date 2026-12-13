import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'SSO — Cổng đăng nhập tập trung | Viet HIS',
  description:
    'Portal SSO Next.js: danh sách hồ sơ chờ kiểm soát chất lượng, chấm điểm, tin nhắn phản hồi, đơn xin bệnh án. Dữ liệu thật qua BFF — BaseAPI .NET.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
