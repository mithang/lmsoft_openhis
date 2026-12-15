import { Shell } from '@/components/Shell';
import { ChangePasswordForm } from '@/components/ChangePasswordForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /doi-mat-khau — Đổi mật khẩu cá nhân (dot-162).
 * Gốc: SubmitPersonalPassword(newpwd, renewpwd) — không hỏi mật khẩu cũ.
 * Nối thật qua HOSP.API BaseController User_SubmitPersonalPassword
 * (lib/hosp-api.ts, env HOSP_API_URL mặc định 127.0.0.1:5333); BFF chỉ
 * nhận newpwd/renewpwd, userCode lấy từ session nên chỉ đổi được mật
 * khẩu của chính tài khoản đang đăng nhập.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đổi mật khẩu</h1>
      <p className="mt-1 text-sm text-slate-600">
        Đổi mật khẩu tài khoản đang đăng nhập qua HOSP.API{' '}
        <code>User_SubmitPersonalPassword</code> — đúng action gốc, không có ô mật khẩu cũ.
      </p>
      <ChangePasswordForm />
    </Shell>
  );
}
