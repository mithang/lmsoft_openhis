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
    <main className="flex min-h-dvh w-full flex-col px-4 py-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6" role="alert">
      <div className="w-full border border-[#D8DDE0] border-t-4 border-t-red-800 bg-white text-left"><div className="border-b border-[#D8DDE0] bg-white px-5 py-6 sm:px-8">
          <div>
          <span aria-hidden="true" className="his-state-icon">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" aria-hidden="true"><path d="M12 4 3.5 19.5h17L12 4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M12 10v4.2" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /><circle cx="12" cy="17" r="1.1" fill="currentColor" /></svg>
          </span>
          <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.18em] text-[#4C6272]">Base HOSP · Quản trị bệnh viện</p>
      <p className="mt-2 text-5xl font-extrabold tracking-tight text-red-800">500</p>
                    </div></div><div className="px-5 py-6 sm:px-8">
      <h1 ref={headingRef} tabIndex={-1} className="text-[clamp(1.375rem,6vw,1.75rem)] font-extrabold leading-tight tracking-tight text-slate-900 outline-none">
        Đã xảy ra lỗi
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-slate-700">
        Xin lỗi, hệ thống đã gặp lỗi khi tải trang trong cổng Base HOSP. Dữ liệu đã lưu trước đó không bị
        ảnh hưởng. Vui lòng thử lại; nếu lỗi lặp lại, báo bộ phận kỹ thuật kèm mã lỗi bên dưới để đối chiếu nhật
        ký hệ thống.
      </p>
      {error?.digest ? <p className="mt-2 break-all text-xs text-slate-600">Mã lỗi: {error.digest}</p> : null}
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center rounded bg-[#003087] px-5 py-3 text-[15px] font-semibold text-white hover:bg-[#00215C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] sm:w-auto"
      >
        Thử lại
      </button>
      <a
        href="/"
        className="mt-3 inline-flex sm:mt-6 min-h-[44px] w-full touch-manipulation items-center justify-center rounded border border-[#003087] bg-white px-4 py-3 text-[15px] font-semibold text-[#003087] hover:bg-[#F0F4F5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] sm:ml-3 sm:w-auto"
      >
        Về trang tổng quan
      </a>
      </div></div>
    </main>
  );
}
