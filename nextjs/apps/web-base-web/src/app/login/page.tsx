import { Suspense } from 'react';
import { LoadingState } from '@his-next/ui-web';
import { LoginForm } from '@/components/LoginForm';

/**
 * dot-3357 (slice 3/6 vòng 3): khung đăng nhập premium ocean xanh
 * biển + trắng nghiêm túc theo docs/ux-redesign-senior-approve.md
 * mục 6.1 — dải thương hiệu #073B5C→#0A4D73 chữ trắng, biểu mẫu
 * trong thẻ trắng trên nền #F4F9FC (globals .his-login-shell thu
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
    <div className="his-login-shell min-h-screen bg-[#F4F9FC]">
      <a
        href="#bieu-mau-dang-nhap"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#073B5C] focus:outline-none focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus:ring-offset-2"
      >
        Bỏ qua phần giới thiệu — tới biểu mẫu đăng nhập
      </a>
      <header className="his-login-hero bg-gradient-to-br from-[#073B5C] to-[#0A4D73] px-4 pb-16 pt-10 sm:px-6">
        <div className="mx-auto w-full max-w-3xl">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-base font-extrabold tracking-tight text-[#073B5C] shadow-md ring-2 ring-white/30"
            >
              VH
            </span>
            <p className="text-lg font-bold leading-tight text-white">
              Viet HIS
              <span className="block text-xs font-medium text-[#C2DCEC]">Hệ thống thông tin bệnh viện</span>
            </p>
          </div>
          <p className="mt-6 text-2xl font-bold leading-snug text-white sm:text-3xl">Quản trị dữ liệu cơ sở</p>
          <span aria-hidden="true" className="mt-3 block h-1 w-16 rounded-full bg-[#7FC3E6]" />
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#EAF4FA]">
            Danh mục, tổ chức, ứng dụng và cấu hình nền dùng chung cho toàn viện — chính xác, kiểm soát được và tra cứu nhanh theo mã.
          </p>
          <ul aria-label="Điểm chính" className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-[#073B5C]">
            <li className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 shadow-sm ring-1 ring-white/40"><span aria-hidden="true" className="his-status-dot" />Dữ liệu nền dùng chung</li>
            <li className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 shadow-sm ring-1 ring-white/40"><span aria-hidden="true" className="his-status-dot" />Phân quyền theo cơ sở</li>
            <li className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 shadow-sm ring-1 ring-white/40"><span aria-hidden="true" className="his-status-dot" />Trạng thái hiệu lực rõ ràng</li>
          </ul>
        </div>
      </header>
      <div id="bieu-mau-dang-nhap" tabIndex={-1} className="his-login-panel mx-auto -mt-10 w-full max-w-3xl scroll-mt-6 px-4 pb-10 outline-none sm:px-6">
        <Suspense fallback={<LoadingState label="Đang tải trang đăng nhập…" />}>
          <LoginForm />
        </Suspense>
        <p className="mx-auto mt-4 max-w-md rounded-xl border border-l-4 border-[var(--his-ocean-border)] border-l-[#1283C3] bg-white px-4 py-3 text-center text-xs leading-relaxed text-[#476274] shadow-sm">
          Chỉ tài khoản được cấp quyền mới vào được cổng quản trị dữ liệu cơ sở.
          Nếu chưa có tài khoản, liên hệ bộ phận quản trị hệ thống của đơn vị.
        </p>
      </div>
    </div>
  );
}
