import { randomUUID } from 'node:crypto';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Session BFF (Phase 0) — in-memory, server-only.
 * - Tạo sau khi BFF verify qua BaseAPI CheckPwd (AllowAnonymous).
 *   BuildLoginStatusOpr (OperatorModel đầy đủ) CẦN JWT nên BLOCKED — session
 *   chỉ chứa danh tính đã verify (UserId/UserCode/TopOrganizeId), không bịa vai trò.
 *   (Session nhận từ SSO qua /api/auth/sso-adopt thì CÓ OperatorModel đầy đủ
 *   từ Redis — xem src/lib/sso-adopt.ts, dot-93 theo mẫu dot-84.)
 * - Sliding 30 phút, giống SSO .NET (OperatorProvider._LoginStatusKeepMinute=30).
 * - Cookie httpOnly `ohis_next_session_herp`, SameSite=Lax, Path=/.
 * - Đây là session BFF-LOCAL, không phải token Redis của SSO. Nhận phiên SSO
 *   .NET qua /api/auth/sso-adopt (dot-93): đọc Redis `OHIS:<token>` theo đúng
 *   hợp đồng UA + mẫu HOSP NX2-002 — xem src/lib/sso-adopt.ts (vì sao không
 *   qua BaseAPI GetUserInfo: lỗi điều kiện ngược trong GetUserDataCache).
 * - Production: phải dùng store bền (Redis) + cookie Secure + HTTPS; in-memory
 *   chỉ đủ cho app mẫu Phase 0 trên 1 instance.
 */
import { SESSION_COOKIE } from './cookies';
export { SESSION_COOKIE };
const SESSION_TTL_MS = 30 * 60 * 1000;

interface SessionRecord { operator: OperatorModel; expiresAt: number; }
const store = new Map<string, SessionRecord>();

export function createSession(operator: OperatorModel): { id: string; expiresAt: number } {
  const id = randomUUID();
  const expiresAt = Date.now() + SESSION_TTL_MS;
  store.set(id, { operator, expiresAt });
  return { id, expiresAt };
}

/** Lấy session + sliding expiry. Trả null nếu không có/hết hạn. */
export function getSession(id: string | undefined | null): OperatorModel | null {
  if (!id) return null;
  const rec = store.get(id);
  if (!rec) return null;
  if (rec.expiresAt < Date.now()) { store.delete(id); return null; }
  rec.expiresAt = Date.now() + SESSION_TTL_MS;
  return rec.operator;
}

export function destroySession(id: string | undefined | null): void {
  if (id) store.delete(id);
}

function secureAttr(): string {
  return process.env.NODE_ENV === 'production' ? '; Secure' : '';
}

export function sessionCookieHeader(id: string, expiresAt: number): string {
  const maxAge = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
  return `${SESSION_COOKIE}=${id}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secureAttr()}`;
}

/**
 * dot-533 (carry dot-511 #7): header refresh cookie theo sliding server.
 * Chỉ cấp khi session còn sống (đồng thời slide expiresAt +30 phút như
 * getSession); id rỗng/lạ/hết hạn -> null, hết hạn thì xóa, không hồi sinh
 * và không mint session mới. Caller phải gắn header này vào response
 * (Set-Cookie) thì browser mới gia hạn Max-Age — wiring dot-1282 ở
 * herp-bff dispatch (response sau guard), GET /api/auth/session, nhánh
 * đã-có-session của sso-adopt và dot-1296 ở 9 route còn lại ngoài
 * dispatch (connection-status, drug-formulations, drug-usage, orgs,
 * he-thong, herp/stock, herp/upload, nguoi-dung, nguoi-dung/[account]).
 * KHÔNG refresh ở middleware (edge không đọc
 * được store này; refresh mù gia hạn cả cookie chết/giả, chặn sso-adopt)
 * và không ở RSC requireOperator (không Set-Cookie khi render được).
 */
export function refreshSessionCookieHeader(id: string | undefined | null): string | null {
  if (!id) return null;
  const rec = store.get(id);
  if (!rec) return null;
  if (rec.expiresAt < Date.now()) { store.delete(id); return null; }
  rec.expiresAt = Date.now() + SESSION_TTL_MS;
  return sessionCookieHeader(id, rec.expiresAt);
}

/**
 * dot-1296 (carry dot-1282/W81): gắn Set-Cookie refresh Max-Age vào
 * response SAU khi session đã qua guard của route. Guard
 * (getSession/herpContextFromSession/getUsersOperator) đã slide expiry
 * phía server ở mọi request có session sống (kể cả 400/404/502) —
 * header này chỉ đồng bộ cookie browser theo đúng mốc slide đó, không
 * kéo dài phiên hơn server, không mint/hồi sinh:
 * refreshSessionCookieHeader trả null nếu session không còn sống
 * (lạ/hết hạn/đã destroy) thì response giữ nguyên, không Set-Cookie.
 * Response 401 của guard KHÔNG bọc helper này (trả trần, đúng mẫu
 * dot-1282). Type cấu trúc để session.ts không phụ thuộc next/server;
 * NextRequest/NextResponse khớp trực tiếp.
 */
export function withSessionRefresh<T extends { headers: Headers }>(
  req: { cookies?: { get(name: string): { value: string } | undefined } },
  res: T,
): T {
  const header = refreshSessionCookieHeader(req.cookies?.get(SESSION_COOKIE)?.value);
  if (header) res.headers.set('Set-Cookie', header);
  return res;
}

export function clearSessionCookieHeader(): string {
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secureAttr()}`;
}
