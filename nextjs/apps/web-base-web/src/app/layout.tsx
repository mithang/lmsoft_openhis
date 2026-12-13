import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Base Web — Quản trị dữ liệu cơ sở | Viet HIS',
  description:
    'Portal Base Web Next.js: quản trị dữ liệu cơ sở (từ điển, cơ sở, dữ liệu cơ bản) với menu tĩnh 3 nhóm. Dữ liệu thật qua BFF — BaseAPI .NET.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
