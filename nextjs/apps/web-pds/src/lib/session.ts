import { randomUUID } from 'node:crypto';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Session BFF (Phase 0) — in-memory, server-only.
 * - Tạo sau khi BFF verify qua BaseAPI CheckPwd (AllowAnonymous).
 *   BuildLoginStatusOpr (OperatorModel đầy đủ) CẦN JWT nên BLOCKED — session
 *   chỉ chứa danh tính đã verify (UserId/UserCode/TopOrganizeId), không bịa vai trò.
 * - Sliding 30 phút, giống SSO .NET (OperatorProvider._LoginStatusKeepMinute=30).
 * - Cookie httpOnly `ohis_next_session_pds`, SameSite=Lax, Path=/.
 * - Đây là session BFF-LOCAL, không phải token Redis của SSO. dot-88 đã thêm
 *   route `GET /api/auth/sso-adopt` nhận phiên SSO (đọc Redis `OHIS:<token>`
 *   theo mẫu dot-84) — mint session BFF từ OperatorModel đầy đủ, không còn
 *   BLOCKED-JWT ở luồng nhận phiên.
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

export function sessionCookieHeader(id: string, expiresAt: number): string {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${SESSION_COOKIE}=${id}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor((expiresAt - Date.now()) / 1000)}${secure}`;
}

export function clearSessionCookieHeader(): string {
  // dot-535 (carry dot-519): clear-cookie phải mang Secure ở production như
  // set-cookie, nếu không trình duyệt có thể từ chối xóa cookie Secure qua HTTP.
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`;
}
