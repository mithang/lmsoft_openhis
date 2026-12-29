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
 */
export default function LoginPage() {
  return (
    <div className="his-login-shell min-h-screen bg-[#F4F9FC]">
      <header className="bg-gradient-to-br from-[#073B5C] to-[#0A4D73] px-4 pb-16 pt-10 sm:px-6">
        <div className="mx-auto w-full max-w-3xl">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-base font-extrabold tracking-tight text-[#073B5C]"
            >
              VH
            </span>
            <p className="text-lg font-bold leading-tight text-white">
              Viet HIS
              <span className="block text-xs font-medium text-[#C2DCEC]">Hệ thống thông tin bệnh viện</span>
            </p>
          </div>
          <p className="mt-6 text-2xl font-bold leading-snug text-white">Quản trị dữ liệu cơ sở</p>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#EAF4FA]">
            Danh mục, tổ chức, ứng dụng và cấu hình nền dùng chung cho toàn viện — chính xác, kiểm soát được và tra cứu nhanh theo mã.
          </p>
          <ul className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-[#073B5C]">
            <li className="rounded-full bg-white px-3 py-1.5">Dữ liệu nền dùng chung</li>
            <li className="rounded-full bg-white px-3 py-1.5">Phân quyền theo cơ sở</li>
            <li className="rounded-full bg-white px-3 py-1.5">Trạng thái hiệu lực rõ ràng</li>
          </ul>
        </div>
      </header>
      <div className="his-login-panel mx-auto -mt-10 w-full max-w-3xl px-4 pb-10 sm:px-6">
        <Suspense fallback={<LoadingState label="Đang tải trang đăng nhập…" />}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
