'use client';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-4 py-8 text-center" role="alert">
      <h1 className="text-2xl font-bold text-slate-900">Đã xảy ra lỗi</h1>
      <p className="mt-2 text-sm text-slate-600">
        Cổng Base Web gặp lỗi khi tải trang. Vui lòng thử lại; nếu lỗi lặp lại, báo cho bộ phận kỹ thuật kèm mã lỗi bên dưới.
      </p>
      {error?.digest ? <p className="mt-2 text-xs text-slate-500">Mã lỗi: {error.digest}</p> : null}
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] focus-visible:ring-offset-2"
      >
        Thử lại
      </button>
      <a
        href="/"
        className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] focus-visible:ring-offset-2"
      >
        Về trang tổng quan
      </a>
    </main>
  );
}
