import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Sett — Kế toán viện phí | Viet HIS',
  description:
    'Portal Sett Next.js: đăng ký khám, thu ngân ngoại trú, ghi sổ nội trú, quyết toán ra viện, bảo hiểm, báo cáo viện phí. Dữ liệu thật qua BFF — BaseAPI .NET + Sett.API.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
