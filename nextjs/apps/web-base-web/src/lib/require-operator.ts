import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { OperatorModel } from '@his-next/shared-types';
import {
  MUST_CHANGE_PASSWORD_PATH,
  operatorMustChangePassword,
} from './must-change-password';
import { getSession, SESSION_COOKIE } from './session';

/** Lớp bảo vệ 2 (server): page tự validate session, không chỉ dựa middleware. */
export async function requireOperator(): Promise<OperatorModel> {
  const operator = getSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!operator) redirect('/login');
  // Vòng 28 S2 (MustChangePassword, mẫu hosp dot-2865): phiên hạn
  // chế — mọi trang qua guard này chuyển về trang đổi mật khẩu
  // riêng (trang đó không dùng requireOperator nên không vòng
  // lặp); BFF dữ liệu cũng chặn 403, redirect chỉ là lớp UI.
  if (operatorMustChangePassword(operator)) {
    redirect(MUST_CHANGE_PASSWORD_PATH);
  }
  return operator;
}
