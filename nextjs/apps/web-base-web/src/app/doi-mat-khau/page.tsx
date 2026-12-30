import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { LogoutButton } from '@/components/LogoutButton';
import { operatorMustChangePassword } from '@/lib/must-change-password';
import { SESSION_COOKIE, getSession } from '@/lib/session';
import { ChangePasswordClient } from './ChangePasswordClient';

export const metadata: Metadata = {
  title: 'Đổi mật khẩu | Base Web',
};

export const dynamic = 'force-dynamic';

/**
 * Vòng 28 S2 (MustChangePassword, mẫu web-base-hosp dot-2865/2881):
 * trang đích của phiên hạn chế must-change — quản trị vừa đặt lại
 * mật khẩu tạm, hệ thống buộc đổi trước khi dùng cổng (mẫu forced
 * password change của Microsoft Entra/Google Workspace: trang cô
 * lập, không điều hướng). Không qua requireOperator (guard đó
 * redirect mọi trang khác về đây), tự validate session như lớp 2;
 * chưa đăng nhập -> /login. Không Shell/menu: phiên hạn chế chỉ
 * đổi mật khẩu hoặc đăng xuất. Đổi xong BFF xóa cờ phiên + DB, form
 * chuyển về trang chủ. Luôn có nút đăng xuất (đường thoát exempt
 * auth/logout); link trang chủ chỉ hiện khi không cờ (có cờ thì
 * requireOperator đá ngược về đây, hiện link chỉ gây vòng
 * redirect).
 *
 * Senior tự approve UI: hero gradient xanh biển đậm #073B5C chữ
 * sáng đồng bộ đăng nhập ocean, thẻ trắng vạch nhấn đỉnh, khoảng
 * đệm safe-area di động, nội dung tiếng Việt có dấu.
 */
export default async function MustChangePasswordPage() {
  const operator = getSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!operator) redirect('/login');
  const mustChangePassword = operatorMustChangePassword(operator);
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center bg-[var(--his-ocean-bg)] px-4 py-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-6">
      <header className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#073B5C] via-[#0A4D73] to-[#0A5C8C] px-5 py-6 shadow-lg sm:px-6">
        <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-white/10" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-10 h-40 w-40 rounded-full bg-[#1283C3]/30" />
        <div className="relative">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-sm font-bold uppercase tracking-wide text-[#DCEEF7]">
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#7FC3E6]" />
            Bảo mật tài khoản · Base Web
          </p>
          <div className="mt-4 flex min-w-0 items-center gap-3">
            <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[#DCEEF7]">
              <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" aria-hidden="true">
                <path d="M12 3.5 5 6v5.2c0 4.4 2.9 7.6 7 9.3 4.1-1.7 7-4.9 7-9.3V6l-7-2.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                <path d="m9.2 11.8 2 2 3.6-3.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <h1 className="min-w-0 text-[clamp(1.65rem,6vw,2.4rem)] font-bold leading-tight text-white">
              Đổi mật khẩu
            </h1>
          </div>
          <p className="mt-3 text-[15px] leading-relaxed text-[#DCEEF7]">
            {mustChangePassword
              ? 'Tài khoản đang dùng mật khẩu tạm do quản trị đặt lại. Đổi mật khẩu cá nhân để tiếp tục sử dụng hệ thống.'
              : 'Đổi mật khẩu của tài khoản đang đăng nhập.'}
          </p>
        </div>
      </header>
      <ChangePasswordClient
        account={operator.userCode ?? operator.userName ?? ''}
        mustChangePassword={mustChangePassword}
      />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {!mustChangePassword ? (
          <a
            href="/"
            className="inline-flex min-h-[48px] min-w-[44px] flex-1 touch-manipulation items-center justify-center rounded-2xl border border-[var(--his-ocean-border)] bg-white px-5 py-2 text-sm font-semibold text-[var(--his-ocean-deep)] shadow-sm transition hover:border-[#0A5C8C] hover:bg-[#F4F9FC] hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#0A5C8C] sm:flex-none"
          >
            Về trang chủ
          </a>
        ) : null}
        <LogoutButton />
      </div>
    </main>
  );
}
