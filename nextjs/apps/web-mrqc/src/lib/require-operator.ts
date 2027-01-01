import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { OperatorModel } from '@his-next/shared-types';
import { CURRENT_PATH_HEADER, SSO_COOKIE } from './cookies';
import { resolveAdoptTarget } from './redirect-target';
import { getSession, SESSION_COOKIE, withSessionRefresh } from './session';

/**
 * Vòng 34 S1 (mẫu web-base-web vòng 46 S1, web-base-hosp
 * dot-2416): đích khi lớp 2 thấy phiên BFF không còn sống.
 * Trước đây cookie phiên BFF còn đó nhưng record phía máy chủ
 * đã chết (hết trượt 30 phút, chạm trần tuyệt đối 12 giờ, hoặc
 * tiến trình BFF khởi động lại làm mất store trong bộ nhớ) thì
 * middleware chỉ thấy cookie nên cho qua, rồi requireOperator
 * đá thẳng về /login — dù cookie SSO còn sống và cùng tình
 * huống khi cookie BFF vắng mặt middleware đã tự nhận phiên
 * SSO qua sso-adopt. Người dùng đang đăng nhập chung bị bắt
 * đăng nhập lại ở cổng này chỉ vì cookie chết còn nằm trong
 * trình duyệt (Max-Age chưa hết).
 *
 * Nay đúng tình huống còn cả hai cookie + điều hướng trang
 * thật (document/iframe, mode navigate; thiếu hẳn Sec-Fetch
 * là trình duyệt cũ/điều hướng trực tiếp) thì chuyển sang
 * sso-adopt: adopt validate phiên SSO ở Redis, đối chiếu danh
 * tính vòng 32–33 và mint cookie mới như đường middleware;
 * SSO cũng chết thì adopt về /login?next=... (không vòng lặp,
 * trang /login không qua guard này). Prefetch/subresource
 * (Sec-Fetch-Dest empty/image..., mode khác navigate) giữ
 * nguyên về /login — không mint phiên trên response phụ.
 * Thiếu cookie SSO, hoặc thiếu cookie BFF (middleware đã lo
 * nhánh vắng cookie), cũng về /login như cũ.
 *
 * Vòng 35 S1 (residual vòng 34): đích sau adopt là deep link
 * trang hiện tại do middleware ghi đè vào CURRENT_PATH_HEADER
 * (mẫu web-base-web vòng 46 S1), qua resolveAdoptTarget nên
 * chỉ path nội bộ — chặn open-redirect `//`/backslash/scheme,
 * ký tự điều khiển và vòng lặp adopt/login; thiếu header hoặc
 * đích bẩn/không chắc chắn thì fail-closed về trang chủ như
 * vòng 34. SSO cũng chết thì adopt về /login?next=<deep link>
 * nên đăng nhập trực tiếp xong vẫn về đúng trang đang mở.
 *
 * Vòng 36 S1 (residual vòng 34/35): điều hướng phía client của
 * Next (bấm Link khi phiên vừa chết lúc trang đang mở) là fetch
 * RSC — Sec-Fetch-Dest empty, Sec-Fetch-Mode cors — nên bị xếp
 * chung prefetch/subresource và đá về /login mất deep link, dù
 * cùng tình huống vắng hẳn cookie BFF thì middleware đã rewrite
 * chính request RSC đó sang sso-adopt (kể cả prefetch của Link,
 * thêm Next-Router-Prefetch) và mint phiên mới. Nay request RSC
 * thật của Next (header RSC đúng giá trị 1, dest empty, mode
 * cors/same-origin) cũng là điều hướng trang đủ điều kiện adopt:
 * fetch của router tự đi theo 302 của adopt, cookie mới được lưu
 * và gửi ở hop đích nên nhận payload RSC của đúng deep link.
 * Fetch thường không có header RSC, RSC sai giá trị và
 * subresource (dest/mode khác) vẫn về /login — không mint phiên
 * trên response phụ thật.
 */
export function loginOrSsoAdoptTarget(input: {
  hasSessionCookie: boolean;
  hasSsoCookie: boolean;
  requestHeaders: Pick<Headers, 'get'>;
  currentPath?: string | null;
}): string {
  const dest = input.requestHeaders.get('sec-fetch-dest')?.trim().toLowerCase();
  const mode = input.requestHeaders.get('sec-fetch-mode')?.trim().toLowerCase();
  const isDocumentNavigation =
    (dest === undefined || dest === 'document' || dest === 'iframe') &&
    (mode === undefined || mode === 'navigate');
  const isRscNavigation =
    input.requestHeaders.get('rsc')?.trim() === '1' &&
    (dest === undefined || dest === 'empty') &&
    (mode === undefined || mode === 'cors' || mode === 'same-origin');
  if (
    input.hasSessionCookie &&
    input.hasSsoCookie &&
    (isDocumentNavigation || isRscNavigation)
  ) {
    const target = resolveAdoptTarget(input.currentPath);
    return `/api/auth/sso-adopt?next=${encodeURIComponent(target)}`;
  }
  return '/login';
}

/** Lớp bảo vệ 2 (server): page tự validate session, không chỉ dựa middleware. */
export async function requireOperator(): Promise<OperatorModel> {
  const cookieStore = await cookies();
  const operator = getSession(cookieStore.get(SESSION_COOKIE)?.value);
  if (!operator) {
    const headerStore = await headers();
    redirect(
      loginOrSsoAdoptTarget({
        hasSessionCookie: Boolean(cookieStore.get(SESSION_COOKIE)?.value),
        // Cookie SSO toàn khoảng trắng tính như thiếu cookie.
        hasSsoCookie: Boolean(cookieStore.get(SSO_COOKIE)?.value?.trim()),
        requestHeaders: headerStore,
        // Deep link do middleware ghi đè (vòng 35 S1); giá trị
        // client tự khai đã bị middleware xóa/ghi đè trước đó.
        currentPath: headerStore.get(CURRENT_PATH_HEADER),
      }),
    );
  }
  return operator;
}

/**
 * Vòng 5 S1: guard phiên cho route nghiệp vụ kèm gia hạn cookie
 * trượt — đóng residual vòng 4 trong phạm vi lib. Trước đây route
 * nghiệp vụ chỉ gọi getSession (trượt 30 phút phía máy chủ) mà
 * không phát lại Set-Cookie, còn requireOperator ở RSC không
 * Set-Cookie khi render được (giới hạn Next), nên thao tác nghiệp
 * vụ liên tục vẫn bị trình duyệt xóa cookie ở phút 30 từ lúc mint
 * (chỉ route auth session/sso-adopt vòng 4 mới gia hạn).
 *
 * Hợp đồng fail-closed: phiên vắng/chết/hết hạn idle/quá trần
 * tuyệt đối 12 giờ/chữ ký sai, hoặc production thiếu secret mạnh
 * -> null, caller trả 401 của route mình và KHÔNG có đường gia
 * hạn nào để gắn nhầm vào response chưa xác thực. Phiên sống ->
 * { operator, withRefresh }: caller bọc MỌI response sau guard
 * (kể cả lỗi nghiệp vụ 4xx/5xx sau xác thực, vì getSession đã
 * trượt phía máy chủ) bằng withRefresh(res) để cookie trình duyệt
 * đồng bộ mốc trượt; throttle 60 giây, kẹp trần 12 giờ và
 * signed-only production do session.ts chốt như vòng 1-4.
 * Type cấu trúc như withSessionRefresh để không phụ thuộc
 * next/server; NextRequest khớp.
 */
export function requireApiOperator(req: {
  cookies?: { get(name: string): { value: string } | undefined };
}): {
  operator: OperatorModel;
  withRefresh: <T extends { headers: Headers }>(res: T) => T;
} | null {
  const operator = getSession(req.cookies?.get(SESSION_COOKIE)?.value);
  if (!operator) return null;
  return {
    operator,
    withRefresh: (res) => withSessionRefresh(req, res),
  };
}
