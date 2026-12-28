import type { Metadata } from 'next';

/**
 * dot-2532 review78 X-19: gốc ErrorController.NotFound chỉ
 * Content("Not Found"). Bề mặt Next tiếng Việt, không xác nhận
 * nội dung có tồn tại hay không (tránh lộ thông tin qua 404/403).
 */
export const metadata: Metadata = {
  title: '404 — Không tìm thấy trang | Base HOSP',
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-4 py-8 text-center">
      <div className="his-surface w-full max-w-xl">
      <p className="text-sm font-semibold tracking-wide text-teal-700">404</p>
      <h1 className="mt-1 text-2xl font-bold text-slate-900">Không tìm thấy trang</h1>
      <p className="mt-2 text-sm text-slate-600">
        Trang bạn yêu cầu không có trong cổng Base HOSP, hoặc địa chỉ đã thay đổi. Kiểm tra lại địa chỉ đã nhập,
        hoặc quay về trang tổng quan rồi mở chức năng từ menu.
      </p>
      <a
        href="/"
        className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
      >
        Về trang tổng quan
      </a>
      </div>
    </main>
  );
}
