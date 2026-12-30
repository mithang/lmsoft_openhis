// Vòng 15 slice S5: trang không tìm thấy thuộc họ bố cục được nâng
// premium ocean cùng khung trang/đăng nhập — thẻ trắng trên nền
// xanh rất nhạt, huy hiệu thương hiệu, vạch nhấn xanh biển, hành
// động chính xanh biển. Đường về trang tổng quan giữ nguyên.
// Vòng 30 slice S3 (a11y): mốc main mang tên từ tiêu đề
// (aria-labelledby) và đoạn hướng dẫn gắn aria-describedby vào
// tiêu đề, cùng họ trang hệ thống với trang lỗi.
export default function NotFound() {
  return (
    <main className="his-system-page" aria-labelledby="khong-tim-thay-tieu-de">
      <div className="his-system-card">
        <p className="his-system-brand">
          <span aria-hidden="true" className="his-system-mark">VH</span>
          <span className="min-w-0">
            <span className="block font-bold text-[#073B5C]">Viet HIS — Base Web</span>
            <span className="block text-xs font-medium text-[#476274]">Quản trị dữ liệu cơ sở</span>
          </span>
          <span className="his-system-badge">404</span>
        </p>
        <h1
          id="khong-tim-thay-tieu-de"
          aria-describedby="khong-tim-thay-mo-ta"
          className="mt-5 break-words text-2xl font-bold leading-tight text-[#073B5C]"
        >
          Không tìm thấy trang
        </h1>
        <span aria-hidden="true" className="mt-3 block h-1 w-16 rounded-full bg-[#1283C3]" />
        <p id="khong-tim-thay-mo-ta" className="mt-3 text-sm leading-relaxed text-[#476274]">
          Trang bạn yêu cầu không có trong cổng Base Web. Kiểm tra lại địa chỉ hoặc quay về trang tổng quan.
        </p>
        <div className="his-system-actions">
          <a
            href="/"
            className="inline-flex min-h-[48px] min-w-0 items-center justify-center break-words rounded-lg bg-[#0A5C8C] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#0A4D73] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1283C3] focus-visible:ring-offset-2"
          >
            Về trang tổng quan
          </a>
        </div>
      </div>
    </main>
  );
}
