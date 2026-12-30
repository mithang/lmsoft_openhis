'use client';

// Vòng 15 slice S5: trang lỗi thuộc họ bố cục được nâng premium
// ocean cùng khung trang/đăng nhập — thẻ trắng trên nền xanh rất
// nhạt, huy hiệu thương hiệu, vạch nhấn xanh biển, mã tra cứu trong
// chip xuống dòng được, hành động xếp dọc trên điện thoại. Logic
// thử lại và đường về trang tổng quan giữ nguyên.
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="his-system-page" role="alert">
      <div className="his-system-card">
        <p className="his-system-brand">
          <span aria-hidden="true" className="his-system-mark">VH</span>
          <span className="min-w-0">
            <span className="block font-bold text-[#073B5C]">Viet HIS — Base Web</span>
            <span className="block text-xs font-medium text-[#476274]">Quản trị dữ liệu cơ sở</span>
          </span>
          <span className="his-system-badge">Lỗi hệ thống</span>
        </p>
        <h1 className="mt-5 break-words text-2xl font-bold leading-tight text-[#073B5C]">Đã xảy ra lỗi</h1>
        <span aria-hidden="true" className="mt-3 block h-1 w-16 rounded-full bg-[#1283C3]" />
        <p className="mt-3 text-sm leading-relaxed text-[#476274]">
          Cổng Base Web gặp lỗi khi tải trang. Vui lòng thử lại; nếu lỗi lặp lại, báo cho bộ phận kỹ thuật kèm mã lỗi bên dưới.
        </p>
        {error?.digest ? (
          <p className="his-system-code">
            Mã lỗi: <code>{error.digest}</code>
          </p>
        ) : null}
        <div className="his-system-actions">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-[48px] min-w-0 items-center justify-center break-words rounded-lg bg-[#0A5C8C] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#0A4D73] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1283C3] focus-visible:ring-offset-2"
          >
            Thử lại
          </button>
          <a
            href="/"
            className="inline-flex min-h-[48px] min-w-0 items-center justify-center break-words rounded-lg border border-[#5F8DAB] bg-white px-5 py-2.5 text-sm font-semibold text-[#0A5C8C] hover:bg-[#F4F9FC] hover:text-[#073B5C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1283C3] focus-visible:ring-offset-2"
          >
            Về trang tổng quan
          </a>
        </div>
      </div>
    </main>
  );
}
