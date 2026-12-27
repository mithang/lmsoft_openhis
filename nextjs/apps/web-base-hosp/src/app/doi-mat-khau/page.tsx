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
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-900">Đổi mật khẩu</h1>
      <p className="mt-1 text-sm text-slate-600">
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
            className="inline-flex min-h-[44px] items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            Về trang chủ
          </a>
        ) : null}
        <LogoutButton />
      </div>
    </main>
  );
}
