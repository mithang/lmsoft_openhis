import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { OperatorModel } from '@his-next/shared-types';
import {
  MUST_CHANGE_PASSWORD_PATH,
  operatorMustChangePassword,
} from './must-change-password';
import { getOrAdoptSession } from './session-adopt';

/**
 * Lớp bảo vệ 2 (server): page tự validate session, không chỉ dựa middleware.
 *
 * dot-2416: session BFF hết hạn (idle >30 phút/restart, cookie còn nhưng
 * record server đã chết — middleware chỉ thấy cookie nên cho qua) mà
 * cookie SSO còn sống thì adopt lại từ Redis và render tiếp với operator
 * đã validate, giữ nguyên deep link, thay vì đá về /login. SSO
 * chết/thiếu mới redirect /login như cũ.
 *
 * RSC không Set-Cookie khi render được nên cookie BFF mới chưa cấp ở
 * đây; response BFF/session kế tiếp qua cùng getOrAdoptSession sẽ cấp.
 * Trước lúc đó mỗi lần render validate lại Redis (đồng thời refresh TTL
 * SSO như GetCurrent gốc) và mint session mồ côi tự hết hạn/prune
 * (session.ts) — residual đã ghi ở session-adopt.ts.
 */
export async function requireOperator(): Promise<OperatorModel> {
  const resolution = await getOrAdoptSession({ cookies: await cookies() });
  if (!resolution) redirect('/login');
  // dot-2865 (X-26): phiên hạn chế must-change — mọi trang qua
  // guard này chuyển về trang đổi mật khẩu riêng (trang đó không
  // dùng requireOperator nên không vòng lặp); BFF dispatch cũng
  // chặn 403 mọi action trừ tự đổi, redirect chỉ là lớp UI.
  if (operatorMustChangePassword(resolution.operator)) {
    redirect(MUST_CHANGE_PASSWORD_PATH);
  }
  return resolution.operator;
}
