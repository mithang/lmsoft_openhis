import { randomUUID } from 'node:crypto';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Session BFF (Phase 0) — in-memory, server-only.
 * - Tạo sau khi BFF verify qua BaseAPI CheckPwd (AllowAnonymous).
 *   BuildLoginStatusOpr (OperatorModel đầy đủ) CẦN JWT nên BLOCKED — session
 *   chỉ chứa danh tính đã verify (UserId/UserCode/TopOrganizeId), không bịa vai trò.
 * - Sliding 30 phút, giống SSO .NET (OperatorProvider._LoginStatusKeepMinute=30).
 * - Cookie httpOnly `ohis_next_session_cis`, SameSite=Lax, Path=/.
 * - Đây là session BFF-LOCAL, không phải token Redis của SSO. Route adopt
 *   /api/auth/sso-adopt (dot-87, theo mẫu dot-84) mint session này từ
 *   OperatorModel đọc trực tiếp ở Redis `OHIS:<token>` khi đã có phiên SSO.
 * - Production: phải dùng store bền (Redis) + cookie Secure + HTTPS; in-memory
 *   chỉ đủ cho app mẫu Phase 0 trên 1 instance.
 */
import { SESSION_COOKIE } from './cookies';
export { SESSION_COOKIE };
const SESSION_TTL_MS = 30 * 60 * 1000;

interface SessionRecord { operator: OperatorModel; expiresAt: number; }
const store = new Map<string, SessionRecord>();

/**
 * Chuẩn hoá operator khi vào session (dot-1578): mọi field chuỗi
 * trim, chỉ-khoảng-trắng -> null; mảng mã (roleIdList/yfbmCodeList…)
 * trim + bỏ phần tử trắng. Nguồn phiên là CheckPwd/Redis SSO — cột
 * char đệm từng làm userCode/org/role đệm-trắng lan tới Shell, menu,
 * token và identity upstream dù từng điểm gọi đã trim riêng.
 */
export function normalizeSessionOperator(operator: OperatorModel): OperatorModel {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(operator)) {
    // dot-1662: khóa __proto__ object từng đặt prototype của
    // session operator (userId kế thừa giả); constructor/prototype
    // cũng không phải field phiên nghiệp vụ.
    if (['__proto__', 'constructor', 'prototype'].includes(k)) continue;
    if (typeof v === 'string') {
      const s = v.trim();
      out[k] = s === '' ? null : s;
    } else if (Array.isArray(v)) {
      // dot-1662: phần tử null/object/trùng trong roleIdList từng
      // lan tới menu/token; chỉ mã vô hướng phân biệt mới giữ.
      out[k] = [
        ...new Set(
          v
            .map((x) => (typeof x === 'string' ? x.trim() : x))
            .filter(
              (x) =>
                x !== '' &&
                x !== null &&
                x !== undefined &&
                (typeof x === 'string' ||
                  typeof x === 'boolean' ||
                  (typeof x === 'number' && Number.isFinite(x))),
            ),
        ),
      ];
    } else {
      out[k] = v;
    }
  }
  return out as OperatorModel;
}

export function createSession(operator: OperatorModel): { id: string; expiresAt: number } {
  // dot-1631: phiên hết hạn chỉ bị xóa khi chính nó được tra lại nên
  // store phình vô hạn theo lượt đăng nhập; dọn phiên hết hạn mỗi lần tạo.
  const now = Date.now();
  for (const [key, rec] of store) {
    if (rec.expiresAt < now) store.delete(key);
  }
  const id = randomUUID();
  const expiresAt = Date.now() + SESSION_TTL_MS;
  store.set(id, { operator: normalizeSessionOperator(operator), expiresAt });
  return { id, expiresAt };
}

/** Lấy session + sliding expiry. Trả null nếu không có/hết hạn. */
export function getSession(id: string | undefined | null): OperatorModel | null {
  // dot-1597: cookie đệm trim, chỉ-khoảng-trắng = không có phiên.
  id = (id ?? '').trim();
  if (!id) return null;
  const rec = store.get(id);
  if (!rec) return null;
  if (rec.expiresAt < Date.now()) { store.delete(id); return null; }
  rec.expiresAt = Date.now() + SESSION_TTL_MS;
  return rec.operator;
}

export function destroySession(id: string | undefined | null): void {
  const key = (id ?? '').trim();
  if (key) store.delete(key);
}

export function sessionCookieHeader(id: string, expiresAt: number): string {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  // dot-1662: expiresAt NaN/Infinity từng ra Max-Age=NaN/Infinity.
  const maxAge = Number.isFinite(expiresAt)
    ? Math.max(0, Math.floor((expiresAt - Date.now()) / 1000))
    : 0;
  return `${SESSION_COOKIE}=${id}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`;
}

export function clearSessionCookieHeader(): string {
  // Secure nhất quán với sessionCookieHeader: cookie set với Secure ở
  // production phải clear cũng kèm Secure, nếu không trình duyệt có thể
  // không xóa đúng cookie (dot-519/528).
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`;
}
