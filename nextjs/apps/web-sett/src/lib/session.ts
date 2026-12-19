import { randomUUID } from 'node:crypto';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Session BFF (Phase 0) — in-memory, server-only.
 * - Tạo sau khi BFF verify qua BaseAPI CheckPwd (AllowAnonymous).
 *   BuildLoginStatusOpr (OperatorModel đầy đủ) CẦN JWT nên BLOCKED — session
 *   chỉ chứa danh tính đã verify (UserId/UserCode/TopOrganizeId), không bịa vai trò.
 * - Sliding 30 phút, giống SSO .NET (OperatorProvider._LoginStatusKeepMinute=30).
 * - Cookie httpOnly `ohis_next_session_sett`, SameSite=Lax, Path=/.
 * - Đây là session BFF-LOCAL, không phải token Redis của SSO. Nhận phiên SSO
 *   .NET qua /api/auth/sso-adopt (dot-89): đọc Redis `OHIS:<token>` theo đúng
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

const OPERATOR_TEXT_FIELDS = [
  'userId', 'staffId', 'userCode', 'rygh', 'userName', 'departmentCode',
  'departmentName', 'loginIPAddress', 'loginIPAddressName', 'topOrganizeId',
  'organizeId', 'appId', 'token', 'access_token',
] as const;
const OPERATOR_LIST_FIELDS = ['yfbmCodeList', 'roleIdList', 'roleCodeList'] as const;

/**
 * dot-1651: identity/org toàn khoảng trắng từ CheckPwd/Redis trước đây qua
 * mọi guard `??`/truthy — Shell hiện trắng thay vì userName, envelope gửi
 * OrganizeId/userCode "   ", roleIdList [" "] chặn enrich menu thật.
 * Chuẩn hóa tại cửa session: chuỗi thật trim, trắng -> null, list bỏ entry
 * trắng/trùng. Không bịa field, không đổi giá trị thật.
 */
export function normalizeSessionOperator(operator: OperatorModel): OperatorModel {
  const source = (typeof operator === 'object' && operator !== null && !Array.isArray(operator)
    ? operator
    : {}) as Record<string, unknown>;
  const out: Record<string, unknown> = { ...source };
  for (const field of OPERATOR_TEXT_FIELDS) {
    if (!(field in source)) continue;
    const v = source[field];
    out[field] = typeof v === 'string' && v.trim() !== '' ? v.trim() : null;
  }
  for (const field of OPERATOR_LIST_FIELDS) {
    if (!(field in source)) continue;
    const v = source[field];
    out[field] = Array.isArray(v)
      ? [...new Set(v.filter((x): x is string => typeof x === 'string' && x.trim() !== '').map((x) => x.trim()))]
      : null;
  }
  return out as OperatorModel;
}

function sessionId(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function createSession(operator: OperatorModel): { id: string; expiresAt: number } {
  // dot-1633: session hết hạn chỉ bị xóa khi chính id đó được đọc lại —
  // đăng nhập/adopt lặp làm store phình vô hạn theo thời gian chạy.
  // Quét xóa hết hạn khi store lớn (chi phí dồn theo ngưỡng, không mỗi lần).
  if (store.size >= 1000) {
    const now = Date.now();
    for (const [k, v] of store) if (v.expiresAt < now) store.delete(k);
  }
  const id = randomUUID();
  const expiresAt = Date.now() + SESSION_TTL_MS;
  store.set(id, { operator: normalizeSessionOperator(operator), expiresAt });
  return { id, expiresAt };
}

/** Lấy session + sliding expiry. Trả null nếu không có/hết hạn. */
export function getSession(id: string | undefined | null): OperatorModel | null {
  const key = sessionId(id);
  if (!key) return null;
  const rec = store.get(key);
  if (!rec) return null;
  if (rec.expiresAt < Date.now()) { store.delete(key); return null; }
  rec.expiresAt = Date.now() + SESSION_TTL_MS;
  return rec.operator;
}

export function destroySession(id: string | undefined | null): void {
  const key = sessionId(id);
  if (key) store.delete(key);
}

export function sessionCookieHeader(id: string, expiresAt: number): string {
  const key = sessionId(id);
  // dot-1651: id lạ chứa ;/khoảng trắng/newline không được chèn thuộc tính
  // cookie; expiresAt Infinity/NaN/quá khứ không thành Max-Age=Infinity/NaN/âm.
  if (!/^[A-Za-z0-9_-]+$/.test(key)) return clearSessionCookieHeader();
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  const maxAge = Number.isFinite(expiresAt)
    ? Math.min(SESSION_TTL_MS / 1000, Math.max(0, Math.floor((expiresAt - Date.now()) / 1000)))
    : 0;
  return `${SESSION_COOKIE}=${key}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`;
}

export function clearSessionCookieHeader(): string {
  // Secure ở production khớp sessionCookieHeader — cookie Secure chỉ bị
  // xóa đúng khi header xóa cũng mang Secure (dot-519 carry, dot-534).
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`;
}
