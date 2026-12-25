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
      <p className="text-sm font-semibold tracking-wide text-teal-700">404</p>
      <h1 className="mt-1 text-2xl font-bold text-slate-900">Không tìm thấy trang</h1>
      <p className="mt-2 text-sm text-slate-600">
        Trang bạn yêu cầu không có trong cổng Base HOSP, hoặc địa chỉ đã thay đổi. Kiểm tra lại địa chỉ đã nhập,
        hoặc quay về trang tổng quan rồi mở chức năng từ menu.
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
