export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-4 py-8 text-center">
      <h1 className="text-2xl font-bold text-slate-900">Không tìm thấy trang</h1>
      <p className="mt-2 text-sm text-slate-600">
        Trang bạn yêu cầu không có trong portal Base HOSP. Kiểm tra lại địa chỉ hoặc quay về trang tổng quan.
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
