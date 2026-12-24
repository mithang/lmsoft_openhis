/**
 * dot-2459 (A067 Error/Forbidden): gốc HOSP.Web
 * ErrorController.Forbidden chỉ trả Content("Forbidden"),
 * không có view riêng; Next trước đây chỉ có error.tsx/
 * not-found.tsx nên không có bề mặt 403 riêng. Trang này là
 * tương đương action gốc cho điều hướng page (403 JSON của
 * BFF giữ nguyên cho API), không lộ chi tiết quyền/lỗi.
 */
export default function ForbiddenPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-4 py-8 text-center">
      <h1 className="text-2xl font-bold text-slate-900">403 — Không có quyền truy cập</h1>
      <p className="mt-2 text-sm text-slate-600">
        Tài khoản hiện tại không có quyền mở nội dung này trong cổng Base HOSP.
        Nếu cần quyền, liên hệ quản trị hệ thống; hoặc quay về trang tổng quan.
      </p>
      <a
        href="/"
        className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
      >
        Về trang tổng quan
      </a>
    </main>
  );
}
