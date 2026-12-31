'use client';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-svh w-full max-w-none flex-col items-start justify-center bg-white px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-slate-900">Đã xảy ra lỗi</h1>
      <p className="mt-2 text-sm text-slate-600">
        Cổng MRQC gặp lỗi khi tải trang. Vui lòng thử lại;
        {error?.digest ? ' nếu lỗi lặp lại, báo cho bộ phận kỹ thuật kèm mã lỗi bên dưới.' : ' nếu lỗi lặp lại, báo cho bộ phận kỹ thuật.'}
      </p>
      {error?.digest ? <p className="mt-2 break-all text-sm text-slate-600">Mã lỗi: {error.digest}</p> : null}
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#003087] px-4 py-2 text-sm font-medium text-white shadow-none hover:bg-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2"
      >
        Thử lại
      </button>
      <a
        href="/"
        className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
      >
        Về trang tổng quan
      </a>
    </main>
  );
}
