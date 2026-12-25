import type { Metadata } from 'next';

/**
 * dot-2459 (A067 Error/Forbidden): gốc HOSP.Web
 * ErrorController.Forbidden chỉ trả Content("Forbidden"),
 * không có view riêng; Next trước đây chỉ có error.tsx/
 * not-found.tsx nên không có bề mặt 403 riêng. Trang này là
 * tương đương action gốc cho điều hướng page (403 JSON của
 * BFF giữ nguyên cho API), không lộ chi tiết quyền/lỗi.
 * dot-2532 review78 X-19: thêm metadata, hướng dẫn xin quyền
 * đúng nghiệp vụ và lối đăng nhập tài khoản khác.
 */
export const metadata: Metadata = {
  title: '403 — Không có quyền truy cập | Base HOSP',
  robots: { index: false, follow: false },
};

export default function ForbiddenPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-4 py-8 text-center">
      <p className="text-sm font-semibold tracking-wide text-teal-700">403</p>
      <h1 className="mt-1 text-2xl font-bold text-slate-900">Không có quyền truy cập</h1>
      <p className="mt-2 text-sm text-slate-600">
        Tài khoản hiện tại không có quyền mở nội dung này trong cổng Base HOSP. Nếu công việc cần quyền này, liên
        hệ quản trị hệ thống và cung cấp mã tài khoản cùng chức năng cần dùng — không gửi mật khẩu. Hoặc đăng nhập
        bằng tài khoản khác có quyền.
      </p>
      <a
        href="/"
        className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
      >
        Về trang tổng quan
      </a>
      <a
        href="/login"
        className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
      >
        Đăng nhập tài khoản khác
      </a>
    </main>
  );
}
