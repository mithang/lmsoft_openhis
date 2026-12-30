import type { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

// dot-3327 (PREMIUM typography/token, senior tự approve): Be Vietnam
// Pro THẬT cho toàn portal — trước đây token design-tokens chỉ khai
// tên 'Be Vietnam Pro' trong font stack mà không nơi nào nạp font,
// nên máy không cài sẵn font này sẽ rơi về Segoe UI/Roboto và dấu
// tiếng Việt hiển thị lệch nhịp. next/font/google tải + tự host
// file font lúc BUILD (kèm subset vietnamese cho đủ dấu), runtime
// không gọi mạng ra Google; display swap + fallback hệ thống giữ
// chữ đọc được ngay cả khi font chưa kịp áp. Chỉ nạp 5 độ đậm dùng
// thật trong portal (400 thân bài, 500/600 nhãn-nút, 700/800 tiêu
// đề/KPI) để nhẹ payload; biến --font-be-vietnam-pro nối vào token
// --his-font-sans ở globals.css.
const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['vietnamese', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-be-vietnam-pro',
  fallback: [
    'system-ui',
    '-apple-system',
    'Segoe UI',
    'Roboto',
    'Noto Sans',
    'sans-serif',
  ],
});

// dot-3039 (a11y/assets): biểu tượng + manifest chung Viet HIS
// (public/icon.svg, public/manifest.webmanifest) — không bịa logo
// hay tên bệnh viện cụ thể; openGraph vi_VN không khai url vì chưa
// có tên miền production được duyệt.
export const metadata: Metadata = {
  title: 'Base HOSP — Quản trị bệnh viện | Viet HIS',
  description:
    'Cổng Base HOSP: quản trị bệnh viện — tổ chức, khoa/phòng, nhân viên, vai trò/quyền, danh mục dùng chung. Dữ liệu thật qua máy chủ — hệ thống gốc.',
  applicationName: 'Viet HIS — Base HOSP',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      // dot-3109: khai tường minh favicon.ico (16/32/48/64) cho
      // trình duyệt cũ không nhận icon SVG; file thật ở public/.
      {
        url: '/favicon.ico',
        sizes: '16x16 32x32 48x48 64x64',
        type: 'image/x-icon',
      },
    ],
    shortcut: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    // dot-3115: iOS không nhận apple-touch-icon dạng SVG nên
    // khai PNG 180x180 nền đầy (public/apple-touch-icon.png,
    // cùng hình học icon.svg); manifest bổ sung PNG 192/512 +
    // maskable 512 cho cài đặt PWA/OG không nhận SVG.
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  openGraph: {
    title: 'Base HOSP — Quản trị bệnh viện | Viet HIS',
    description:
      'Cổng Base HOSP: quản trị bệnh viện — tổ chức, khoa/phòng, nhân viên, vai trò/quyền, danh mục dùng chung.',
    siteName: 'Viet HIS — Base HOSP',
    locale: 'vi_VN',
    type: 'website',
    images: [
      {
        url: '/icon-512.png',
        width: 512,
        height: 512,
        alt: 'Biểu tượng Viet HIS — Base HOSP',
      },
    ],
  },
  // dot-3143: iOS cài từ màn hình chính dùng tên ngắn trùng
  // short_name của manifest; thẻ chia sẻ dùng cùng biểu tượng
  // 512 và chữ có dấu như openGraph, không khai tên miền.
  appleWebApp: {
    capable: true,
    title: 'Base HOSP',
    statusBarStyle: 'default',
  },
  twitter: {
    card: 'summary',
    title: 'Base HOSP — Quản trị bệnh viện | Viet HIS',
    description:
      'Cổng Base HOSP: quản trị bệnh viện — tổ chức, khoa/phòng, nhân viên, vai trò/quyền, danh mục dùng chung.',
    images: [
      {
        url: '/icon-512.png',
        alt: 'Biểu tượng Viet HIS — Base HOSP',
      },
    ],
  },
  robots: { index: false, follow: false },
};

// dot-2542 (X-21): viewport tường minh cho mobile; không khóa zoom
// (maximumScale/userScalable) để người dùng phóng to được (WCAG 1.4.4).
// dot-3335 (OCEAN): themeColor #003087 là xanh biển đậm của
// sidebar/hero/header (trắng trên nền này tương phản 11,74:1);
// manifest/icon thuộc slice assets riêng, parent đồng bộ khi merge.
// MẪU 3 S1: themeColor #003087 là xanh đậm duy nhất của thanh trên;
// nền trang xám nhạt #f0f4f5, nội dung full màn hình (Shell đệm
// 16/24px, không max-width gom giữa).
// dot-3151: colorScheme sáng tường minh — giao diện chỉ có nền sáng
// nên thanh cuộn và
// điều khiển mặc định của trình duyệt không tự chuyển tối lệch nền.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#003087',
  colorScheme: 'light',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" className={beVietnamPro.variable}>
      <body>{children}</body>
    </html>
  );
}
