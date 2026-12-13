import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Base HOSP — Quản trị bệnh viện | Viet HIS',
  description:
    'Portal Base HOSP Next.js: quản trị bệnh viện — tổ chức, khoa/phòng, nhân viên, vai trò/quyền, danh mục dùng chung. Dữ liệu thật qua BFF — BaseAPI .NET.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
