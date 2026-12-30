import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { LogoutButton } from '@/components/LogoutButton';
import { operatorMustChangePassword } from '@/lib/must-change-password';
import { getOrAdoptSession } from '@/lib/session-adopt';
import { ChangePasswordClient } from '../to-chuc/nguoi-dung/ChangePasswordClient';

export const metadata: Metadata = {
  title: 'Đổi mật khẩu | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * dot-2865 (review155 X-26): trang đích của phiên hạn chế
 * must-change — quản trị vừa đặt lại mật khẩu tạm, hệ thống buộc
 * đổi trước khi dùng portal (decisions-vn-group34 mục 2). Không
 * qua requireOperator (guard đó redirect mọi trang khác về đây),
 * tự validate session như lớp 2; chưa login -> /login. Không Shell/
 * menu: phiên hạn chế chỉ đổi mật khẩu hoặc đăng xuất. Đổi xong
 * BFF xóa cờ phiên + DB, form chuyển về trang chủ.
 * dot-2881 (review157 X-26 audit): trước đây trang không có nút
 * đăng xuất thật (comment trên nói có mà UI không có) và phiên
 * không cờ vào thẳng trang này không có đường về — trang cụt.
 * Nay luôn có LogoutButton (đường thoát exempt auth/logout);
 * link trang chủ chỉ hiện khi không cờ (có cờ thì requireOperator
 * đá ngược về đây, hiện link chỉ gây vòng redirect).
 */
export default async function MustChangePasswordPage() {
  const resolution = await getOrAdoptSession({ cookies: await cookies() });
  if (!resolution) redirect('/login');
  const { operator } = resolution;
  const mustChangePassword = operatorMustChangePassword(operator);
  return (
    <main className="flex min-h-dvh w-full flex-col bg-white px-4 py-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-8 lg:px-12">
      {/* Mẫu 3: trắng nghiêm túc, xanh biển đậm một màu, trải hết
          chiều ngang; phiên hạn chế vẫn không có Shell/bottom nav,
          không đổi luồng đổi mật khẩu/đăng xuất. */}
      <header className="w-full border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white px-4 py-5 text-[#1F2A33] sm:px-6">
        <div className="w-full">
          <p className="inline-flex min-h-[32px] max-w-full flex-wrap items-center gap-2 border border-[#D0D7DE] bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] sm:tracking-[0.18em] text-[#003087]">
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#003087]" />
            Bảo mật tài khoản · Base HOSP
          </p>
          <div className="mt-4 flex min-w-0 items-center gap-3">
            <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center bg-[#003087] text-white">
              <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" aria-hidden="true">
                <path d="M12 3.5 5 6v5.2c0 4.4 2.9 7.6 7 9.3 4.1-1.7 7-4.9 7-9.3V6l-7-2.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                <path d="m9.2 11.8 2 2 3.6-3.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <h1 className="font-extrabold leading-tight tracking-tight text-[#003087] min-w-0 text-[clamp(1.65rem,6vw,2.4rem)]">
              Đổi mật khẩu
            </h1>
          </div>
        </div>
      </header>
      <p className="w-full border border-[#D0D7DE] bg-white mt-4 px-4 py-3 text-[15px] leading-relaxed text-[#42525E]">
        {mustChangePassword
          ? 'Tài khoản đang dùng mật khẩu tạm do quản trị đặt lại. Đổi mật khẩu cá nhân để tiếp tục sử dụng hệ thống.'
          : 'Đổi mật khẩu của tài khoản đang đăng nhập.'}
      </p>
      <ChangePasswordClient
        account={operator.userCode ?? operator.userName ?? ''}
        mustChangePassword={mustChangePassword}
      />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {!mustChangePassword ? (
          <a
            href="/"
            className="inline-flex min-h-[52px] min-w-[44px] flex-1 touch-manipulation items-center justify-center rounded-sm border border-[#D0D7DE] bg-white px-5 py-2 text-sm font-semibold text-[#1F2A33] hover:border-[#003087] hover:bg-[#F0F4F5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] sm:flex-none"
          >
            Về trang chủ
          </a>
        ) : null}
        <LogoutButton />
      </div>
    </main>
  );
}
