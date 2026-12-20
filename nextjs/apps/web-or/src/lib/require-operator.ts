import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { OperatorModel } from '@his-next/shared-types';
import { resolveSafeNextPath } from './safe-next';
import { getSession, SESSION_COOKIE } from './session';

/** Lớp bảo vệ 2 (server): page tự validate session, không chỉ dựa middleware. */
export async function requireOperator(): Promise<OperatorModel> {
  const operator = getSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!operator) {
    // dot-1923: cookie session có mặt (middleware cho qua) nhưng phiên
    // đã hết hạn/không còn trong store — redirect /login trần làm mất
    // deep link sau khi đăng nhập lại. Middleware gắn đích thật của
    // page vào header nội bộ `x-login-next` (ghi đè giá trị client tự
    // gửi); đích xấu/đệm khoảng trắng/vắng header -> /login trần như
    // cũ (resolveSafeNextPath fail-closed, không trim thành hợp lệ).
    const target = resolveSafeNextPath((await headers()).get('x-login-next'));
    redirect(target === '/' ? '/login' : `/login?next=${encodeURIComponent(target)}`);
  }
  return operator;
}
