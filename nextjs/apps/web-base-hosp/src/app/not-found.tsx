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
    <main className="flex min-h-dvh w-full flex-col px-4 py-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
      <div className="w-full border border-[#D8DDE0] border-t-4 border-t-[#003087] bg-white text-left"><div className="border-b border-[#D8DDE0] bg-white px-5 py-6 sm:px-8">
          <div>
          <span aria-hidden="true" className="his-state-icon">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6" stroke="currentColor" strokeWidth="1.8" /><path d="m15 15 5 5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /><path d="M8.2 10.5h4.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          </span>
          <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.18em] text-[#4C6272]">Base HOSP · Quản trị bệnh viện</p>
      <p className="mt-2 text-5xl font-extrabold tracking-tight text-[#003087]">404</p>
                    </div></div><div className="px-5 py-6 sm:px-8">
      <h1 className="text-[clamp(1.375rem,6vw,1.75rem)] font-extrabold leading-tight tracking-tight text-slate-900">Không tìm thấy trang</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-slate-700">
        Trang bạn yêu cầu không có trong cổng Base HOSP, hoặc địa chỉ đã thay đổi. Kiểm tra lại địa chỉ đã nhập,
        hoặc quay về trang tổng quan rồi mở chức năng từ menu.
      </p>
      <a
        href="/"
        className="mt-6 inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center rounded bg-[#003087] px-5 py-3 text-[15px] font-semibold text-white hover:bg-[#00215C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] sm:w-auto"
      >
        Về trang tổng quan
      </a>
      </div></div>
    </main>
  );
}
