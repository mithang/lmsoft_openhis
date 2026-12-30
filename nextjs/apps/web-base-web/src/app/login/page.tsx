import { Suspense } from 'react';
import { LoadingState } from '@his-next/ui-web';
import { LoginForm } from '@/components/LoginForm';

/**
 * Vòng 35 S2 mẫu 3: thanh trên phẳng #003087, nền trắng, nội dung
 * full màn hình, cấm gradient/thẻ nhiều màu (thay tông ocean cũ dưới).
 * dot-3357 (slice 3/6 vòng 3): khung đăng nhập premium ocean xanh
 * biển + trắng nghiêm túc theo docs/ux-redesign-senior-approve.md
 * mục 6.1 — dải thương hiệu #003087→#003087 chữ trắng, biểu mẫu
 * trong thẻ trắng trên nền #F0F4F5 (globals .his-login-shell thu
 * chiều cao tối thiểu của LoginForm và nhuộm thẻ/bóng ocean).
 * Logic đăng nhập, khóa gửi lặp và liên kết đăng nhập chung giữ
 * nguyên trong LoginForm — trang này chỉ bọc trình bày.
 * dot-3374 (slice 6/6 vòng 5, trợ năng): liên kết bỏ qua tới biểu
 * mẫu (trang không có Shell nên chưa có), đích nhận focus bằng
 * tabIndex -1, danh sách điểm chính có nhãn cho trình đọc màn
 * hình; tiêu đề biểu mẫu vẫn là h1 duy nhất trong LoginForm.
 * dot-3379 (slice 4/6 vòng 6): khôi phục .his-login-* trong
 * globals.css bị mất khi merge, hero có lớp sóng xanh biển trang
 * trí (.his-login-hero), chấm trạng thái ở điểm chính và dòng lưu ý
 * dưới thẻ biểu mẫu; không đụng biểu mẫu/logic đăng nhập.
 * Vòng 13 slice 2: chip điểm chính có bóng nhẹ, ghi chú dưới thẻ
 * biểu mẫu thành thẻ trắng viền ocean để đọc rõ trên nền nhạt.
 * dot-3396 (slice 3/6 vòng 9): hero lớn hơn trên máy tính, vạch
 * nhấn xanh biển sáng dưới tiêu đề, biểu mẫu trong LoginForm đổi
 * hẳn sang tông ocean (bỏ slate), ô nhập nền xanh rất nhạt và
 * sáng trắng khi nhận tiêu điểm; logic đăng nhập giữ nguyên.
 */
export default function LoginPage() {
  return (
    <div className="his-login-shell min-h-screen bg-white">
      <a
        href="#bieu-mau-dang-nhap"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-sm focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#003087] focus:outline-none focus:ring-2 focus:ring-[#003087] focus:ring-offset-2"
      >
        Bỏ qua phần giới thiệu — tới biểu mẫu đăng nhập
      </a>
      {/* Vòng 36 S4 mẫu 3: xanh đậm chỉ là thanh trên mỏng, phần
          giới thiệu trả về nền trắng chữ tối (trước đây cả khối
          giới thiệu nằm trên nền xanh đậm chiếm gần nửa màn hình,
          lại bị globals.css phủ gradient sóng ocean lên
          .his-login-hero); style nội tuyến tắt gradient/bóng đó. */}
      <header style={{ backgroundImage: 'none', boxShadow: 'none' }} className="his-login-hero w-full bg-[#003087] px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex w-full max-w-none items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-white text-sm font-extrabold tracking-tight text-[#003087]"
          >
            VH
          </span>
          <p className="min-w-0 break-words text-base font-bold leading-tight text-white">
            Viet HIS
            <span className="block text-xs font-medium text-white">Hệ thống thông tin bệnh viện</span>
          </p>
        </div>
      </header>
      <section aria-label="Giới thiệu cổng quản trị" className="w-full max-w-none bg-white px-4 pt-6 sm:px-6 lg:px-8">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#003087]">Cổng quản trị nội bộ</p>
        <p className="mt-1 break-words text-2xl font-bold leading-snug text-[#1F2A33] sm:text-3xl">Quản trị dữ liệu cơ sở</p>
        <span aria-hidden="true" className="mt-3 block h-1 w-16 bg-[#003087]" />
        <p className="mt-2 w-full max-w-none text-sm leading-relaxed text-[#42525E]">
          Danh mục, tổ chức, ứng dụng và cấu hình nền dùng chung cho toàn viện — chính xác, kiểm soát được và tra cứu nhanh theo mã.
        </p>
        <ul aria-label="Điểm chính" className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-[#003087]">
          <li className="inline-flex items-center gap-2 rounded-sm border border-[#D0D7DE] bg-white px-3 py-1.5"><span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#003087]" />Dữ liệu nền dùng chung</li>
          <li className="inline-flex items-center gap-2 rounded-sm border border-[#D0D7DE] bg-white px-3 py-1.5"><span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#003087]" />Phân quyền theo cơ sở</li>
          <li className="inline-flex items-center gap-2 rounded-sm border border-[#D0D7DE] bg-white px-3 py-1.5"><span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#003087]" />Trạng thái hiệu lực rõ ràng</li>
        </ul>
      </section>
      <div id="bieu-mau-dang-nhap" tabIndex={-1} className="his-login-panel w-full max-w-none scroll-mt-6 bg-white px-4 pb-10 pt-6 outline-none sm:px-6 lg:px-8">
        <Suspense fallback={<LoadingState label="Đang tải trang đăng nhập…" />}>
          <LoginForm />
        </Suspense>
        <p className="mx-auto mt-4 max-w-md rounded-sm border border-l-4 border-[#D0D7DE] border-l-[#003087] bg-white px-4 py-3 text-center text-xs leading-relaxed text-[#5A6B76] shadow-none">
          Chỉ tài khoản được cấp quyền mới vào được cổng quản trị dữ liệu cơ sở.
          Nếu chưa có tài khoản, liên hệ bộ phận quản trị hệ thống của đơn vị.
        </p>
      </div>
    </div>
  );
}
