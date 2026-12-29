'use client';

import { useEffect, useRef } from 'react';

/**
 * dot-2532 review78 X-19: tương đương ExceptionHandleMiddleware prod —
 * client chỉ nhận thông điệp chung, chi tiết/stack chỉ ở nhật ký
 * server đã scrub token/password/JWT (LogTrackingAttribute). Ở đây
 * chỉ ghi digest vào console để đối chiếu nhật ký, tuyệt đối không
 * ghi/hiển thị thông điệp gốc hay stack (có thể chứa dữ liệu nhạy cảm).
 */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    console.error('[base-hosp] error-boundary', { digest: error?.digest ?? null });
    headingRef.current?.focus();
  }, [error]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col items-center justify-center px-4 py-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] text-center" role="alert">
      <div className="his-surface his-premium-card w-full max-w-xl overflow-hidden !p-0 text-left sm:text-center"><div className="bg-gradient-to-br from-red-900 via-red-800 to-red-700 relative overflow-hidden px-5 py-7 text-white sm:px-8"><div aria-hidden="true" className="his-hero-shade" />
          <div aria-hidden="true" className="his-hero-rings -right-16 -top-20 h-44 w-44" />
          <div className="relative">
          <span aria-hidden="true" className="his-state-icon">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" aria-hidden="true"><path d="M12 4 3.5 19.5h17L12 4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M12 10v4.2" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /><circle cx="12" cy="17" r="1.1" fill="currentColor" /></svg>
          </span>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-red-100">Base HOSP · Quản trị bệnh viện</p>
      <p className="mt-2 text-6xl font-extrabold tracking-tight drop-shadow-sm">500</p>
          <span aria-hidden="true" className="his-accent-line mt-3 sm:mx-auto" />
          </div></div><div className="px-5 py-6 sm:px-8">
      <h1 ref={headingRef} tabIndex={-1} className="text-[clamp(1.375rem,6vw,1.75rem)] font-extrabold leading-tight tracking-tight text-slate-900 outline-none">
        Đã xảy ra lỗi
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-slate-700">
        Xin lỗi, hệ thống xử lý ngoại lệ khi tải trang trong cổng Base HOSP. Dữ liệu đã lưu trước đó không bị
        ảnh hưởng. Vui lòng thử lại; nếu lỗi lặp lại, báo bộ phận kỹ thuật kèm mã lỗi bên dưới để đối chiếu nhật
        ký hệ thống.
      </p>
      {error?.digest ? <p className="mt-2 text-xs text-slate-500">Mã lỗi: {error.digest}</p> : null}
      <button
        type="button"
        onClick={reset}
        className="his-btn-shine mt-6 inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center rounded-xl bg-gradient-to-b from-[#0A4D73] to-[#073B5C] px-5 py-3 text-[15px] font-semibold text-white shadow-lg shadow-[#062F49]/20 hover:from-[#073B5C] hover:to-[#062F49] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2 sm:w-auto"
      >
        Thử lại
      </button>
      <a
        href="/"
        className="mt-3 inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-3 text-[15px] font-semibold text-slate-800 shadow-sm hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#073B5C] sm:ml-3 sm:w-auto"
      >
        Về trang tổng quan
      </a>
      </div></div>
    </main>
  );
}
