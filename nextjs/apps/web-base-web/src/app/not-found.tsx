// Vòng 37 S5 mẫu 3: trang không tìm thấy trắng phẳng full màn
// hình, viền xám, một xanh #003087 duy nhất, huy hiệu thương hiệu;
// không class trang trí dùng chung của globals. Đường về trang
// tổng quan giữ nguyên.
// Vòng 30 slice S3 (a11y): mốc main mang tên từ tiêu đề
// (aria-labelledby) và đoạn hướng dẫn gắn aria-describedby vào
// tiêu đề, cùng họ trang hệ thống với trang lỗi.
// Vòng 42 S4: liên kết về tổng quan thêm outline đặc 2px #003087
// kèm ring để tiêu điểm không biến mất ở forced-colors.
export default function NotFound() {
  return (
    <main className="flex min-h-svh w-full max-w-none items-center bg-white px-4 py-6 sm:px-6 lg:px-8" aria-labelledby="khong-tim-thay-tieu-de">
      <div className="w-full max-w-none rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white p-5 shadow-none sm:p-8">
        <p className="flex min-w-0 items-center gap-3">
          <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-[#003087] text-sm font-extrabold text-white">VH</span>
          <span className="min-w-0">
            <span className="block font-bold text-[#1F2A33]">Viet HIS — Base Web</span>
            <span className="block text-xs font-medium text-[#5A6B76]">Quản trị dữ liệu cơ sở</span>
          </span>
          <span className="ml-auto shrink-0 rounded-sm border border-[#D0D7DE] bg-white px-2 py-1 text-xs font-bold text-[#003087]">404</span>
        </p>
        <h1
          id="khong-tim-thay-tieu-de"
          aria-describedby="khong-tim-thay-mo-ta"
          className="mt-5 break-words text-2xl font-bold leading-tight text-[#1F2A33]"
        >
          Không tìm thấy trang
        </h1>
        <span aria-hidden="true" className="mt-3 block h-1 w-16 bg-[#003087]" />
        <p id="khong-tim-thay-mo-ta" className="mt-3 w-full max-w-none text-sm leading-relaxed text-[#42525E]">
          Trang bạn yêu cầu không có trong cổng Base Web. Kiểm tra lại địa chỉ hoặc quay về trang tổng quan.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href="/"
            className="inline-flex min-h-[48px] min-w-0 flex-1 items-center justify-center break-words rounded-sm bg-[#003087] px-5 py-2.5 text-sm font-semibold text-white shadow-none hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2 sm:flex-none"
          >
            Về trang tổng quan
          </a>
        </div>
      </div>
    </main>
  );
}
