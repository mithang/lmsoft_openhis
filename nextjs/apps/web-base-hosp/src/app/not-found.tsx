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
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col items-center justify-center px-4 py-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] text-center">
      <div className="his-surface his-premium-card w-full max-w-xl overflow-hidden !p-0 text-left sm:text-center"><div className="bg-gradient-to-br from-[#062F49] via-[#073B5C] to-[#0A4D73] relative overflow-hidden px-5 py-7 text-white sm:px-8"><div aria-hidden="true" className="his-hero-shade" />
          <div aria-hidden="true" className="his-hero-rings -right-16 -top-20 h-44 w-44" />
          <div className="relative">
          <span aria-hidden="true" className="his-state-icon">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6" stroke="currentColor" strokeWidth="1.8" /><path d="m15 15 5 5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /><path d="M8.2 10.5h4.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          </span>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#E3F0F7]">Base HOSP · Quản trị bệnh viện</p>
      <p className="mt-2 text-6xl font-extrabold tracking-tight drop-shadow-sm">404</p>
          <span aria-hidden="true" className="his-accent-line mt-3 sm:mx-auto" />
          </div></div><div className="px-5 py-6 sm:px-8">
      <h1 className="text-[clamp(1.375rem,6vw,1.75rem)] font-extrabold leading-tight tracking-tight text-slate-900">Không tìm thấy trang</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-slate-700">
        Trang bạn yêu cầu không có trong cổng Base HOSP, hoặc địa chỉ đã thay đổi. Kiểm tra lại địa chỉ đã nhập,
        hoặc quay về trang tổng quan rồi mở chức năng từ menu.
      </p>
      <a
        href="/"
        className="his-btn-shine mt-6 inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center rounded-xl bg-gradient-to-b from-[#0A4D73] to-[#073B5C] px-5 py-3 text-[15px] font-semibold text-white shadow-lg shadow-[#062F49]/20 hover:from-[#073B5C] hover:to-[#062F49] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2 sm:w-auto"
      >
        Về trang tổng quan
      </a>
      </div></div>
    </main>
  );
}
