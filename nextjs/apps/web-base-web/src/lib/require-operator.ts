import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { OperatorModel } from '@his-next/shared-types';
import { CURRENT_PATH_HEADER, SESSION_COOKIE, SSO_COOKIE } from './cookies';
import { isAdoptNavigation } from './csrf';
import {
  MUST_CHANGE_PASSWORD_PATH,
  operatorMustChangePassword,
} from './must-change-password';
import { resolveSafeNextPath } from './safe-next';
import { getSession } from './session';

/**
 * Vòng 46 S1: đích khi lớp 2 thấy phiên BFF không còn sống.
 *
 * Khuyết thật trước vòng này: middleware chỉ thấy cookie phiên
 * còn đó nên cho qua, record phía máy chủ đã chết (hết trượt
 * 30 phút, chạm trần tuyệt đối 12 giờ, hoặc tiến trình BFF
 * khởi động lại làm mất store in-memory) thì requireOperator
 * đá thẳng về /login — dù cookie SSO còn sống và cùng tình
 * huống khi cookie BFF vắng mặt middleware đã tự nhận phiên
 * SSO qua sso-adopt. Người dùng đang đăng nhập chung bị bắt
 * đăng nhập lại ở cổng này chỉ vì cookie chết còn nằm trong
 * trình duyệt (Max-Age chưa hết), deep link cũng mất.
 *
 * Nay đúng tình huống cookie BFF còn đó + cookie SSO còn đó +
 * điều hướng trang thật (document/iframe, mode navigate như
 * hợp đồng isAdoptNavigation vòng 39 S3) thì chuyển sang
 * sso-adopt với đích là đường trang hiện tại do middleware
 * ghi đè (CURRENT_PATH_HEADER, qua resolveSafeNextPath nên
 * không open-redirect): adopt validate phiên SSO ở Redis,
 * hợp nhất cờ MustChangePassword và mint cookie mới như
 * đường middleware; SSO cũng chết thì adopt xóa cookie BFF
 * chết và về /login?next=... (không vòng lặp). Điều hướng
 * phía client/prefetch (Sec-Fetch-Dest rỗng) giữ nguyên về
 * /login như cũ — adopt chỉ chạy cho điều hướng thật, không
 * mint phiên trên response phụ. Không cookie SSO hoặc không
 * cookie BFF (middleware đã lo nhánh vắng cookie) cũng về
 * /login như cũ.
 */
export function loginOrSsoAdoptTarget(input: {
  hasSessionCookie: boolean;
  hasSsoCookie: boolean;
  requestHeaders: Pick<Headers, 'get'>;
  currentPath: string | null | undefined;
}): string {
  if (
    input.hasSessionCookie &&
    input.hasSsoCookie &&
    isAdoptNavigation(input.requestHeaders)
  ) {
    const target = resolveSafeNextPath(input.currentPath);
    return `/api/auth/sso-adopt?next=${encodeURIComponent(target)}`;
  }
  return '/login';
}

/**
 * Chuyển hướng khi không có phiên BFF sống — dùng chung cho
 * requireOperator và trang đổi mật khẩu (trang đó không qua
 * requireOperator để tránh vòng lặp cờ hạn chế nhưng cùng
 * hợp đồng nhận lại phiên SSO khi cookie chết còn đó).
 */
export async function redirectToLoginOrSsoAdopt(): Promise<never> {
  const cookieStore = await cookies();
  const headerStore = await headers();
  redirect(
    loginOrSsoAdoptTarget({
      hasSessionCookie: Boolean(cookieStore.get(SESSION_COOKIE)?.value),
      hasSsoCookie: Boolean(cookieStore.get(SSO_COOKIE)?.value?.trim()),
      requestHeaders: headerStore,
      currentPath: headerStore.get(CURRENT_PATH_HEADER),
    }),
  );
}

/** Lớp bảo vệ 2 (server): page tự validate session, không chỉ dựa middleware. */
export async function requireOperator(): Promise<OperatorModel> {
  const operator = getSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!operator) return redirectToLoginOrSsoAdopt();
  // Vòng 28 S2 (MustChangePassword, mẫu hosp dot-2865): phiên hạn
  // chế — mọi trang qua guard này chuyển về trang đổi mật khẩu
  // riêng (trang đó không dùng requireOperator nên không vòng
  // lặp); BFF dữ liệu cũng chặn 403, redirect chỉ là lớp UI.
  if (operatorMustChangePassword(operator)) {
    redirect(MUST_CHANGE_PASSWORD_PATH);
  }
  return operator;
}
