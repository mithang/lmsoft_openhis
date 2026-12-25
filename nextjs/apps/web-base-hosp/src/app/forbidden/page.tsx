import type { Metadata } from 'next';
import { forbidden } from 'next/navigation';

/**
 * dot-2459 (A067 Error/Forbidden): gốc HOSP.Web
 * ErrorController.Forbidden chỉ trả Content("Forbidden") với HTTP 403.
 * dot-2532 review78 X-19 dựng bề mặt 403 tiếng Việt nhưng page thường
 * nên status vẫn 200 (residual ghi trong report r78 slice2).
 * dot-2535 review79 đóng residual: bật experimental.authInterrupts
 * (next.config.ts) và gọi forbidden() đồng bộ ngay đầu render — root
 * không có loading.tsx/Suspense nên interrupt xảy ra trước streaming,
 * Next trả HTTP 403 thật và render boundary src/app/forbidden.tsx
 * (UI dot-2532). Không bọc khối bắt lỗi quanh forbidden() (nuốt interrupt),
 * không đọc session/cookie ở đây: middleware giữ nguyên — thiếu
 * session vẫn rewrite /login hoặc sso-adopt, chỉ phiên đã đăng nhập
 * mà thiếu quyền mới tới bề mặt 403 này. 403 JSON của BFF không đổi.
 */
export const metadata: Metadata = {
  title: '403 — Không có quyền truy cập | Base HOSP',
  robots: { index: false, follow: false },
};

export default function ForbiddenPage(): never {
  forbidden();
}
