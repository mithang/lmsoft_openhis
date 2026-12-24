import type { OperatorModel } from '@his-next/shared-types';
import { SSO_COOKIE } from './cookies';
import {
  SESSION_COOKIE,
  createSession,
  getSession,
  sessionCookieHeader,
  withSessionRefresh,
} from './session';
import { validateSsoToken } from './sso-adopt';

/**
 * dot-2416: BFF tự adopt lại khi session BFF hết hạn nhưng phiên SSO .NET
 * còn sống.
 *
 * Bối cảnh: session BFF và phiên SSO Redis đều sliding 30 phút, nhưng hai
 * mốc không luôn trùng nhau — người dùng hoạt động ở cổng SSO/cổng khác
 * thì Redis `OHIS:<token>` được gia hạn trong khi web-base-hosp idle quá
 * 30 phút (hoặc BFF restart mất store in-memory, residual X-06). Trước
 * dot-2416 chỉ điều hướng page khi cookie BFF đã mất hẳn mới qua
 * middleware rewrite sso-adopt; cookie BFF còn nhưng record server đã hết
 * hạn thì page bị đá về /login (requireOperator) và BFF trả 401 dù cookie
 * SSO còn sống — không giống gốc .NET (OperatorProvider.GetCurrent đọc
 * Redis mỗi request, UALogin mint lại phiên từ token Redis còn hiệu lực).
 *
 * Helper này giữ nguyên kiến trúc SSO (SSO 5208/BaseAPI/Redis là nguồn
 * auth duy nhất, không tạo auth mới, không nới bảo mật):
 * - Session BFF còn sống -> dùng luôn (sliding như getSession), không
 *   chạm Redis.
 * - Session BFF chết/thiếu + có cookie SSO -> validate đúng đường
 *   sso-adopt hiện có (validateSsoToken: đọc `OHIS:<token>`, từ chối
 *   SIDELINED/thiếu UserId+UserCode, refresh TTL Redis 30 phút). Hợp lệ
 *   mới mint session BFF mới (id ngẫu nhiên mới, không hồi sinh id cũ)
 *   và trả Set-Cookie để caller gắn vào response.
 * - Không cookie SSO / SSO hết hạn/bị đá/Redis lỗi -> null, caller giữ
 *   nguyên 401/login như cũ.
 *
 * Caller: GET /api/auth/session, base-bff dispatch (kèm nhánh parse lỗi
 * của baseBffPost), requireOperator (RSC) và từ dot-2418 thêm 19 BFF
 * route ngoài base dispatch có guard ngay trong route (connection-status,
 * danh-muc/chan-doan|khu-benh|khu-theo-khoa|nhom-thu-phi|thu-phi(+[sfxmCode])|
 * thuoc(+[ypCode])|vat-tu, doi-mat-khau, drug-formulations, drug-usage,
 * hosp/notice, hosp/suppliers, menu, noi-tru/benh-nhan, thong-bao,
 * visit-num). dot-2519 (X-05) đóng residual còn lại: 11 route trước đây
 * guard qua helper getCatalogOperator/getUsersOperator/getStaffOperator
 * (applications, co-so, danh-muc/bac-si-theo-chuc-vu|chuc-vu|dan-toc|
 * khoa|quoc-tich, tu-dien, nguoi-dung(+[account]), to-chuc/nhan-vien)
 * nay guard thẳng qua helper này + applySessionCookie mọi response sau
 * guard, và middleware cho /api/* thiếu cookie BFF nhưng có cookie SSO
 * qua tới guard lớp 2 (thiếu cả hai vẫn 401; page giữ rewrite
 * sso-adopt/login). Helper get*Operator cũ còn export trong
 * catalog/users/staff nhưng không route nào dùng nữa. Residual session
 * còn lại là store in-memory X-06 (restart mất session BFF; SSO còn
 * sống thì adopt lại được, login trực tiếp không SSO vẫn phải login lại).
 */
export interface SessionResolution {
  operator: OperatorModel;
  /** Set-Cookie session BFF mới khi vừa adopt từ SSO; null khi dùng session cũ. */
  adoptedCookieHeader: string | null;
}

type CookieReader = {
  cookies?: { get(name: string): { value: string } | undefined };
};

export async function getOrAdoptSession(
  req: CookieReader,
): Promise<SessionResolution | null> {
  const operator = getSession(req.cookies?.get(SESSION_COOKIE)?.value);
  if (operator) return { operator, adoptedCookieHeader: null };
  const ssoToken = req.cookies?.get(SSO_COOKIE)?.value;
  if (!ssoToken) return null;
  const ssoOperator = await validateSsoToken(ssoToken);
  if (!ssoOperator) return null;
  const session = createSession(ssoOperator);
  return {
    operator: ssoOperator,
    adoptedCookieHeader: sessionCookieHeader(session.id, session.expiresAt),
  };
}

/**
 * Gắn cookie session vào response sau guard: vừa adopt thì Set-Cookie id
 * mới (Max-Age=1800), dùng session cũ thì refresh Max-Age theo sliding
 * như dot-2390 (withSessionRefresh, throttle 60 giây). Response 401 của
 * guard KHÔNG bọc helper này.
 */
export function applySessionCookie<T extends { headers: Headers }>(
  req: CookieReader,
  resolution: SessionResolution,
  res: T,
): T {
  if (resolution.adoptedCookieHeader) {
    res.headers.set('Set-Cookie', resolution.adoptedCookieHeader);
    return res;
  }
  return withSessionRefresh(req, res);
}
