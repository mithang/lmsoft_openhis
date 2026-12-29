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
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center px-4 py-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      {/* dot-3302 premium mobile + dot-3308 premium: hero gradient đậm đồng bộ
          đăng nhập (điểm sáng nhất #115e59, teal-100 6,73:1 đạt AA), huy hiệu
          + điểm nhấn hổ phách; phiên hạn chế vẫn không có Shell/bottom nav,
          không đổi luồng đổi mật khẩu/đăng xuất. */}
      <header className="his-hero relative overflow-hidden bg-[linear-gradient(135deg,#042f2e,#134e4a_55%,#115e59)] shadow-[0_20px_48px_-20px_rgba(4,47,46,0.55)] ring-1 ring-teal-950/20">
        <div aria-hidden="true" className="his-hero-shade" />
        <div aria-hidden="true" className="his-hero-rings -right-16 -top-20 h-48 w-48" />
        <div className="relative">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-teal-100 ring-1 ring-inset ring-white/25">
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300" />
            Bảo mật tài khoản · Base HOSP
          </p>
          <div className="mt-4 flex min-w-0 items-center gap-3">
            <span aria-hidden="true" className="his-state-icon shrink-0">
              <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" aria-hidden="true">
                <path d="M12 3.5 5 6v5.2c0 4.4 2.9 7.6 7 9.3 4.1-1.7 7-4.9 7-9.3V6l-7-2.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                <path d="m9.2 11.8 2 2 3.6-3.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <h1 className="min-w-0 text-[clamp(1.5rem,6vw,2rem)] font-extrabold leading-tight tracking-tight text-white drop-shadow-sm">
              Đổi mật khẩu
            </h1>
          </div>
          <span aria-hidden="true" className="his-accent-line mt-4" />
        </div>
      </header>
      <p className="his-premium-card mt-4 rounded-2xl border border-teal-100 bg-gradient-to-r from-teal-50 to-white px-4 py-3 text-[15px] leading-relaxed text-slate-700 shadow-sm">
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
            className="inline-flex min-h-[48px] min-w-[44px] flex-1 touch-manipulation items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:-translate-y-px hover:bg-slate-50 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 sm:flex-none"
          >
            Về trang chủ
          </a>
        ) : null}
        <LogoutButton />
      </div>
    </main>
  );
}
