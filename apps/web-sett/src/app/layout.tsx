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
      <head>
        {/*
          Trợ năng #24 — script pre-paint: áp lựa chọn đã lưu (localStorage
          `sett-a11y-settings`) lên <html> TRƯỚC khi vẽ trang đầu, khỏi nháy
          giao diện. Chỉ đọc key của chính tính năng này, validate từng field,
          lỗi thì bỏ qua (mặc định). Logic parse đầy đủ nằm ở
          src/lib/accessibility.ts (AccessibilityToolbar đồng bộ lại sau mount).
        */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var raw=window.localStorage.getItem('sett-a11y-settings');if(!raw)return;var s=JSON.parse(raw);var r=document.documentElement;if(s.fontSize===125)r.classList.add('a11y-font-125');if(s.fontSize===150)r.classList.add('a11y-font-150');if(s.contrast==='high')r.classList.add('a11y-high-contrast');if(s.theme==='dark')r.classList.add('a11y-dark');}catch(e){}})();`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
