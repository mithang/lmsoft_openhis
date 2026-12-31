import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { LogoutButton } from '@/components/LogoutButton';
import { operatorMustChangePassword } from '@/lib/must-change-password';
import { redirectToLoginOrSsoAdopt } from '@/lib/require-operator';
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
 * Vòng 37 S5 mẫu 3: nền trắng full màn hình, đầu trang trắng vạch
 * đỉnh một xanh #003087 duy nhất, chữ tối, khoảng đệm safe-area di
 * động, nội dung tiếng Việt có dấu.
 */
export default async function MustChangePasswordPage() {
  const operator = getSession((await cookies()).get(SESSION_COOKIE)?.value);
  // Vòng 46 S1: cookie BFF chết còn đó mà cookie SSO còn sống
  // thì nhận lại phiên SSO (adopt tự đưa về đây nếu còn cờ hạn
  // chế) thay vì đá về biểu mẫu đăng nhập như requireOperator.
  if (!operator) return redirectToLoginOrSsoAdopt();
  const mustChangePassword = operatorMustChangePassword(operator);
  return (
    <main className="flex min-h-dvh w-full max-w-none flex-col justify-center bg-white px-4 py-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-6 lg:px-8">
      <header className="w-full max-w-none rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white px-5 py-6 shadow-none sm:px-6">
        <div className="min-w-0">
          <p className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-bold uppercase tracking-wide text-[#003087] shadow-none">
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#003087]" />
            Bảo mật tài khoản · Base Web
          </p>
          <div className="mt-4 flex min-w-0 items-center gap-3">
            <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm border border-[#D0D7DE] bg-white text-[#003087]">
              <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" aria-hidden="true">
                <path d="M12 3.5 5 6v5.2c0 4.4 2.9 7.6 7 9.3 4.1-1.7 7-4.9 7-9.3V6l-7-2.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                <path d="m9.2 11.8 2 2 3.6-3.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <h1 className="min-w-0 break-words text-2xl font-bold leading-tight text-[#1F2A33] sm:text-3xl">
              Đổi mật khẩu
            </h1>
          </div>
          <p className="mt-3 w-full max-w-none text-sm leading-relaxed text-[#42525E]">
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
            className="inline-flex min-h-[48px] min-w-[44px] flex-1 touch-manipulation items-center justify-center rounded-sm border border-[#768692] bg-white px-5 py-2 text-sm font-semibold text-[#003087] shadow-none hover:bg-[#F0F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 sm:flex-none"
          >
            Về trang chủ
          </a>
        ) : null}
        <LogoutButton />
      </div>
    </main>
  );
}
