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
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-4 py-8 text-center" role="alert">
      <div className="his-surface w-full max-w-xl">
      <p className="text-sm font-semibold tracking-wide text-teal-700">500</p>
      <h1 ref={headingRef} tabIndex={-1} className="mt-1 text-2xl font-bold text-slate-900 outline-none">
        Đã xảy ra lỗi
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Xin lỗi, hệ thống xử lý ngoại lệ khi tải trang trong cổng Base HOSP. Dữ liệu đã lưu trước đó không bị
        ảnh hưởng. Vui lòng thử lại; nếu lỗi lặp lại, báo bộ phận kỹ thuật kèm mã lỗi bên dưới để đối chiếu nhật
        ký hệ thống.
      </p>
      {error?.digest ? <p className="mt-2 text-xs text-slate-500">Mã lỗi: {error.digest}</p> : null}
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
      >
        Thử lại
      </button>
      <a
        href="/"
        className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
      >
        Về trang tổng quan
      </a>
      </div>
    </main>
  );
}
