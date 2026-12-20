import { randomUUID } from 'node:crypto';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Session BFF (Phase 0) — in-memory, server-only.
 * - Tạo sau khi BFF verify qua BaseAPI CheckPwd (AllowAnonymous).
 *   BuildLoginStatusOpr (OperatorModel đầy đủ) CẦN JWT nên BLOCKED — session
 *   chỉ chứa danh tính đã verify (UserId/UserCode/TopOrganizeId), không bịa vai trò.
 *   (Session nhận từ SSO qua /api/auth/sso-adopt thì CÓ OperatorModel đầy đủ
 *   từ Redis — xem src/lib/sso-adopt.ts, dot-91 theo mẫu dot-84.)
 * - Sliding 30 phút, giống SSO .NET (OperatorProvider._LoginStatusKeepMinute=30).
 * - Cookie httpOnly `ohis_next_session_or`, SameSite=Lax, Path=/.
 * - Đây là session BFF-LOCAL, không phải token Redis của SSO. Nhận phiên SSO
 *   .NET qua /api/auth/sso-adopt (dot-91): đọc Redis `OHIS:<token>` theo đúng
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
  // dot-1859: cookie session đệm khoảng trắng tra trần trượt phiên sống
  // (401/redirect oan, middleware thấy cookie truthy nên không adopt SSO)
  // — bản sao sót trim token SSO dot-1845; id toàn khoảng trắng = vắng.
  const cleanId = id?.trim();
  if (!cleanId) return null;
  const rec = store.get(cleanId);
  if (!rec) return null;
  if (rec.expiresAt < Date.now()) { store.delete(cleanId); return null; }
  rec.expiresAt = Date.now() + SESSION_TTL_MS;
  return rec.operator;
}

export function destroySession(id: string | undefined | null): void {
  // dot-1859: cùng trim như getSession — logout với cookie đệm khoảng
  // trắng trước đây không xóa được phiên phía server (còn dùng lại được
  // tới hết hạn nếu cookie bị phát lại).
  const cleanId = id?.trim();
  if (cleanId) store.delete(cleanId);
}

/**
 * dot-1902: NODE_ENV đệm khoảng trắng/khác hoa-thường (dán từ
 * .env/compose, cùng lớp trim env dot-1879/1885/1894 còn sót ở
 * session.ts — verify dot-1894 mục 3 ghi nhận so sánh này) trước đây
 * so khớp trần nên production thật mất thuộc tính Secure của cookie
 * phiên; header xóa cookie lúc logout cũng thiếu Secure nên không
 * khớp thuộc tính cookie đã phát ở production. Trim + không phân
 * biệt hoa/thường cho giá trị enum này, dùng chung cả phát/xóa;
 * development/test/thiếu env giữ nguyên không Secure (HTTP loopback).
 */
function secureCookieAttr(): string {
  return process.env.NODE_ENV?.trim().toLowerCase() === 'production'
    ? '; Secure'
    : '';
}

export function sessionCookieHeader(id: string, expiresAt: number): string {
  return `${SESSION_COOKIE}=${id}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor((expiresAt - Date.now()) / 1000)}${secureCookieAttr()}`;
}

export function clearSessionCookieHeader(): string {
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secureCookieAttr()}`;
}
