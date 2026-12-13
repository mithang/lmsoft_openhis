import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Herp — Vật tư & Kho | Viet HIS',
  description:
    'Portal Herp Next.js: mua hàng, nhập kho, xuất kho, tồn kho, kiểm kê, điều chuyển, báo cáo vật tư. Dữ liệu thật qua BFF — BaseAPI .NET.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
