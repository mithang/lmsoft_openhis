import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Không tìm thấy trang — MRQC | Viet HIS',
};

export default function NotFound() {
  return (
    <main className="flex min-h-svh w-full max-w-none flex-col items-start justify-center bg-white px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-slate-900">Không tìm thấy trang</h1>
      <p className="mt-2 text-sm text-slate-600">
        Trang bạn yêu cầu không có trong cổng MRQC. Kiểm tra lại địa chỉ hoặc quay về trang tổng quan.
      </p>
      <a
        href="/"
        className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#003087] px-4 py-2 text-sm font-medium text-white shadow-none hover:bg-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2"
      >
        Về trang tổng quan
      </a>
    </main>
  );
}
