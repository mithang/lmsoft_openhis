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
    <main className="his-auth-page mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center px-4 py-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      {/* dot-3322 premium đợt 5: his-hero-premium + hoa văn/ECG,
          thẻ đổi mật khẩu nâng qua .his-auth-page trong globals.
          dot-3302 premium mobile + dot-3308 premium: hero gradient đậm đồng bộ
          đăng nhập xanh biển đậm #073B5C chữ sáng đạt AA (dot-3340
          ocean sweep), huy hiệu + điểm nhấn xanh biển sáng; phiên hạn chế vẫn không có Shell/bottom nav,
          không đổi luồng đổi mật khẩu/đăng xuất. */}
      <header className="his-hero-premium pb-14 sm:pb-16">
        <div aria-hidden="true" className="his-hero-pattern" />
        <div aria-hidden="true" className="his-hero-shade" />
        <div aria-hidden="true" className="his-hero-ecg">
          <svg viewBox="0 0 600 44" preserveAspectRatio="none" fill="none" aria-hidden="true"><path d="M0 26h90l14-14 18 24 14-10h84l14-18 20 28 14-10h92l14-14 18 24 14-10h194" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /></svg>
        </div>
        <div aria-hidden="true" className="his-hero-rings -right-16 -top-20 h-48 w-48" />
        <div className="relative">
          <p className="his-eyebrow-pill his-chip-glass">
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#9CC6DE]" />
            Bảo mật tài khoản · Base HOSP
          </p>
          <div className="mt-4 flex min-w-0 items-center gap-3">
            <span aria-hidden="true" className="his-state-icon shrink-0">
              <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" aria-hidden="true">
                <path d="M12 3.5 5 6v5.2c0 4.4 2.9 7.6 7 9.3 4.1-1.7 7-4.9 7-9.3V6l-7-2.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                <path d="m9.2 11.8 2 2 3.6-3.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <h1 className="his-hero-title min-w-0 text-[clamp(1.65rem,6vw,2.4rem)]">
              Đổi mật khẩu
            </h1>
          </div>
          <span aria-hidden="true" className="his-accent-line mt-4" />
        </div>
      </header>
      <p className="his-panel-premium mt-4 px-4 py-3 text-[15px] leading-relaxed text-slate-700">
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
            className="his-link-premium inline-flex min-h-[52px] min-w-[44px] flex-1 touch-manipulation items-center justify-center rounded-2xl border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-800 shadow-sm hover:border-[#0A5C8C] hover:bg-[#F4F9FC] hover:shadow-md sm:flex-none"
          >
            Về trang chủ
          </a>
        ) : null}
        <LogoutButton />
      </div>
    </main>
  );
}
