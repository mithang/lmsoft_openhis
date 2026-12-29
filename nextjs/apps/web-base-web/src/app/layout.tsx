import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

// dot-3377 (vòng 6 web-base-web, slice 2/6): biểu tượng + manifest
// ocean xanh biển #073B5C + trắng theo quy ước file của Next.js
// (src/app/icon.svg, src/app/favicon.ico, src/app/apple-icon.png,
// src/app/manifest.ts) — Next tự chèn thẻ icon/manifest nên không
// khai icons/manifest tại đây để tránh trùng thẻ. Không bịa logo
// hay tên bệnh viện cụ thể; openGraph vi_VN không khai url vì chưa
// có tên miền production được duyệt. Mọi chữ hiển thị có dấu đầy đủ.
export const metadata: Metadata = {
  title: 'Base Web — Quản trị dữ liệu cơ sở | Viet HIS',
  description:
    'Cổng quản trị dữ liệu cơ sở: từ điển, cơ sở, dữ liệu cơ bản. Dữ liệu thật từ hệ thống gốc.',
  applicationName: 'Viet HIS — Base Web',
  openGraph: {
    title: 'Base Web — Quản trị dữ liệu cơ sở | Viet HIS',
    description:
      'Cổng quản trị dữ liệu cơ sở: từ điển, cơ sở, dữ liệu cơ bản.',
    siteName: 'Viet HIS — Base Web',
    locale: 'vi_VN',
    type: 'website',
    images: [
      {
        url: '/icon-512.png',
        width: 512,
        height: 512,
        alt: 'Biểu tượng Viet HIS — Base Web',
      },
    ],
  },
  // iOS cài từ màn hình chính dùng tên ngắn trùng short_name của
  // manifest; thẻ chia sẻ dùng cùng biểu tượng 512 và chữ có dấu.
  appleWebApp: {
    capable: true,
    title: 'Base Web',
    statusBarStyle: 'default',
  },
  twitter: {
    card: 'summary',
    title: 'Base Web — Quản trị dữ liệu cơ sở | Viet HIS',
    description:
      'Cổng quản trị dữ liệu cơ sở: từ điển, cơ sở, dữ liệu cơ bản.',
    images: [
      {
        url: '/icon-512.png',
        alt: 'Biểu tượng Viet HIS — Base Web',
      },
    ],
  },
  robots: { index: false, follow: false },
};

// Viewport tường minh cho mobile; không khóa zoom
// (maximumScale/userScalable) để người dùng phóng to được (WCAG 1.4.4).
// themeColor #073B5C là xanh biển đậm ocean của biểu tượng/manifest
// (trắng trên nền này tương phản 11,74:1). colorScheme sáng tường
// minh — giao diện chỉ có nền sáng nên thanh cuộn và điều khiển mặc
// định của trình duyệt không tự chuyển tối lệch nền.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#073B5C',
  colorScheme: 'light',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
