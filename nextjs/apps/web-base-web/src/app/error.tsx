'use client';
// Vòng 83 S3 (a11y): đích nhận tiêu điểm chương trình trong tệp
// này thêm vòng nhấn khi nhận tiêu điểm và đủ bốn lớp viền
// Highlight ở forced-colors — trước đây nhánh tiêu điểm thường
// tắt viền, chỉ còn viền bàn phím nên sau bấm chuột vô hình.

import { useEffect, useRef } from 'react';

// Vòng 37 S5 mẫu 3: trang lỗi trắng phẳng full màn hình, viền xám,
// một xanh #003087 duy nhất, huy hiệu thương hiệu, mã tra cứu xuống
// dòng được, hành động xếp dọc trên điện thoại; không class trang
// trí dùng chung của globals. Logic thử lại và đường về trang tổng
// quan giữ nguyên.
// Vòng 30 slice S3 (a11y): bỏ role="alert" khỏi thẻ main (vai
// trò đó ghi đè mốc main ngầm và nuốt cả hai nút hành động vào
// vùng alert), mốc main mang tên từ tiêu đề; tiêu đề nhận tiêu
// điểm mỗi khi error đổi vì error boundary thay toàn bộ nội
// dung — không đưa tiêu điểm thì tiêu điểm rơi về đầu trang và
// người dùng bàn phím không biết trang vừa thành trang lỗi.
// Đoạn hướng dẫn và mã lỗi gắn aria-describedby vào tiêu đề.
// Vòng 42 S4: nút thử lại/liên kết về tổng quan thêm outline đặc
// 2px #003087 kèm ring để tiêu điểm không biến mất ở forced-colors.
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, [error]);
  return (
    <main className="flex min-h-svh w-full max-w-none items-center bg-white px-4 py-6 sm:px-6 lg:px-8" aria-labelledby="trang-loi-tieu-de">
      <div className="w-full max-w-none rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white p-5 shadow-none sm:p-8">
        <p className="flex min-w-0 items-center gap-3">
          <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-[#003087] text-sm font-extrabold text-white">VH</span>
          <span className="min-w-0">
            <span className="block font-bold text-[#1F2A33]">Viet HIS — Base Web</span>
            <span className="block text-sm font-medium text-[#5A6B76]">Quản trị dữ liệu cơ sở</span>
            <span className="block text-sm font-bold text-[#003087]">Lỗi hệ thống</span>
          </span>
        </p>
        <h1
          ref={headingRef}
          id="trang-loi-tieu-de"
          tabIndex={-1}
          aria-describedby={error?.digest ? 'trang-loi-mo-ta trang-loi-ma' : 'trang-loi-mo-ta'}
          className="mt-5 break-words text-2xl font-bold leading-tight text-[#1F2A33] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:forced-colors:outline-[Highlight]"
        >
          Đã xảy ra lỗi
        </h1>
        <span aria-hidden="true" className="mt-3 block h-1 w-16 bg-[#003087]" />
        <p id="trang-loi-mo-ta" className="mt-3 w-full max-w-none text-sm leading-relaxed text-[#42525E]">
          Cổng Base Web gặp lỗi khi tải trang. Vui lòng thử lại; nếu lỗi lặp lại, báo cho bộ phận kỹ thuật kèm mã lỗi bên dưới.
        </p>
        {error?.digest ? (
          <p id="trang-loi-ma" className="mt-4 break-words rounded-sm border border-[#D0D7DE] bg-white px-3 py-2 text-sm text-[#42525E] shadow-none">
            Mã lỗi: <code className="break-words font-semibold text-[#1F2A33]">{error.digest}</code>
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-[48px] min-w-0 flex-1 items-center justify-center break-words rounded-sm bg-[#003087] px-5 py-2.5 text-sm font-semibold text-white shadow-none hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2 sm:flex-none"
          >
            Thử lại
          </button>
          <a
            href="/"
            className="inline-flex min-h-[48px] min-w-0 flex-1 items-center justify-center break-words rounded-sm border border-[#768692] bg-white px-5 py-2.5 text-sm font-semibold text-[#003087] shadow-none hover:bg-[#F0F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2 sm:flex-none"
          >
            Về trang tổng quan
          </a>
        </div>
      </div>
    </main>
  );
}
