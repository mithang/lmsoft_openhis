import { Suspense } from 'react';
import { Mau3LoadingState as LoadingState } from '@/components/Mau3States';
import { LoginForm } from '@/components/LoginForm';

/**
 * Vòng 37 S5 mẫu 3: đăng nhập trắng sạch, full màn hình, một xanh
 * #003087 duy nhất ở thanh trên mỏng + điểm nhấn chữ/viền; phần
 * giới thiệu nền trắng chữ tối, không lớp trang trí dùng chung của
 * globals, không style nội tuyến đè nền/bóng. Logic đăng nhập, khóa
 * gửi lặp và liên kết đăng nhập chung giữ nguyên trong LoginForm —
 * trang này chỉ bọc trình bày. Liên kết bỏ qua tới biểu mẫu (đích
 * nhận focus bằng tabIndex -1), danh sách điểm chính có nhãn cho
 * trình đọc màn hình; tiêu đề biểu mẫu vẫn là h1 duy nhất trong
 * LoginForm. Vòng 42 S4: liên kết bỏ qua thêm outline đặc 2px
 * #003087 kèm ring để tiêu điểm không biến mất ở forced-colors.
 */
export default function LoginPage() {
  return (
    <div className="his-login-shell min-h-screen bg-white">
      <a
        href="#bieu-mau-dang-nhap"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-sm focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus:ring-2 focus:ring-[#003087] focus:ring-offset-2"
      >
        Bỏ qua phần giới thiệu — tới biểu mẫu đăng nhập
      </a>
      <header className="w-full max-w-none bg-[#003087] px-4 py-3 shadow-none sm:px-6 lg:px-8">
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
        <p className="mt-2 w-full max-w-none text-sm leading-relaxed text-[#42525E]">
          Danh mục, tổ chức, ứng dụng và cấu hình nền dùng chung cho toàn viện — chính xác, kiểm soát được và tra cứu nhanh theo mã.
        </p>
        <ul aria-label="Điểm chính" className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-[#1F2A33]">
          <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left shadow-none"><span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#768692]" />Dữ liệu nền dùng chung</li>
          <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left shadow-none"><span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#768692]" />Phân quyền theo cơ sở</li>
          <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left shadow-none"><span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#768692]" />Trạng thái hiệu lực rõ ràng</li>
        </ul>
      </section>
      <div id="bieu-mau-dang-nhap" tabIndex={-1} className="his-login-panel w-full max-w-none scroll-mt-6 bg-white px-4 pb-10 pt-6 outline-none sm:px-6 lg:px-8">
        <Suspense fallback={<LoadingState label="Đang tải trang đăng nhập…" />}>
          <LoginForm />
        </Suspense>
        <p className="mt-4 w-full min-w-0 max-w-none break-words rounded-sm border border-l-4 border-[#D0D7DE] border-l-[#003087] bg-white px-4 py-3 text-left text-xs leading-relaxed text-[#5A6B76] shadow-none">
          Chỉ tài khoản được cấp quyền mới vào được cổng quản trị dữ liệu cơ sở.
          Nếu chưa có tài khoản, liên hệ bộ phận quản trị hệ thống của đơn vị.
        </p>
      </div>
    </div>
  );
}
