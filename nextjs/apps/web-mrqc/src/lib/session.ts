import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Session BFF (Phase 0) — in-memory, server-only.
 * - Tạo sau khi BFF verify qua BaseAPI CheckPwd (AllowAnonymous).
 *   BuildLoginStatusOpr (OperatorModel đầy đủ) CẦN JWT nên BLOCKED — session
 *   chỉ chứa danh tính đã verify (UserId/UserCode/TopOrganizeId), không bịa vai trò.
 *   (Session nhận từ SSO qua /api/auth/sso-adopt thì CÓ OperatorModel đầy đủ
 *   từ Redis — xem src/lib/sso-adopt.ts, dot-90 theo mẫu dot-84.)
 * - Sliding 30 phút, giống SSO .NET (OperatorProvider._LoginStatusKeepMinute=30).
 * - Cookie httpOnly `ohis_next_session_mrqc`, SameSite=Lax, Path=/.
 * - Đây là session BFF-LOCAL, không phải token Redis của SSO. Nhận phiên SSO
 *   .NET qua /api/auth/sso-adopt (dot-90): đọc Redis `OHIS:<token>` theo đúng
 *   hợp đồng UA + mẫu HOSP NX2-002 — xem src/lib/sso-adopt.ts (vì sao không
 *   qua BaseAPI GetUserInfo: lỗi điều kiện ngược trong GetUserDataCache).
 * - Production: phải dùng store bền (Redis) + cookie Secure + HTTPS; in-memory
 *   chỉ đủ cho app mẫu Phase 0 trên 1 instance.
 *
 * Vòng 1 S1 (mẫu web-base-web dot-3384): cookie phiên ký HMAC-SHA256
 * `id.sig` bằng BFF_SESSION_SECRET khi secret đủ mạnh (>=32 ký tự sau
 * trim, không phải mặc định dev kể cả lặp cho đủ dài). Trước đây cookie
 * là id trần không ký và production thiếu secret vẫn mint/nhận phiên
 * trần (fail-open) — id trần lộ từ log/cache trình thẳng được.
 * - Production thiếu secret mạnh: fail-closed — createSession throw
 *   lỗi cấu hình (không mint phiên trần, không in giá trị secret),
 *   getSession từ chối mọi cookie trình kèm.
 * - Đặt secret mạnh là bật signed-only bất kể NODE_ENV. Signed sai
 *   -> null mọi môi trường, không lùi về tin id trần trong signed.
 * - Ngoài production và chưa có secret mạnh (dev/test/demo): giữ
 *   cookie trần như cũ; secret yếu/mặc định dev KHÔNG dùng để ký
 *   (chữ ký là oracle brute-force offline secret yếu).
 * - Store nội bộ giữ id trần; entry public normalize giá trị trình
 *   kèm qua resolvePresentedSessionId. destroySession vẫn nhận id
 *   trần dạng UUID (logout cookie cũ trước migration — biết id trần
 *   chỉ hủy được phiên, không giả danh được).
 * - Nhận diện production gấp khoảng trắng + hoa-thường (' Production '
 *   vẫn là production cho cả ba chốt: throw, signed-only, Secure);
 *   gấp đồng dạng Unicode sâu hơn như web-base-web là residual.
 */
import { SESSION_COOKIE } from './cookies';
export { SESSION_COOKIE };
const SESSION_TTL_MS = 30 * 60 * 1000;

/** Độ dài tối thiểu của BFF_SESSION_SECRET để ký cookie (mẫu base-web). */
export const BFF_SESSION_SECRET_MIN_LENGTH = 32;
const SESSION_COOKIE_SIG_DOMAIN = 'ohis-next-session-cookie:mrqc:v1';
const SESSION_ID_RE = /^[A-Za-z0-9._~-]{1,256}$/;
const SESSION_UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isProductionEnv(): boolean {
  return (process.env.NODE_ENV ?? '').trim().toLowerCase() === 'production';
}

/** Secret đủ mạnh để ký cookie / bật signed-only (>=32, không dev). */
function strongSessionSecret(): string | null {
  const secret = process.env.BFF_SESSION_SECRET?.trim() ?? '';
  if (secret.length < BFF_SESSION_SECRET_MIN_LENGTH) return null;
  // Mặc định dev lặp/biến dấu phân cách cho đủ dài vẫn là đã biết:
  // chuẩn hóa bỏ mọi ký tự không phải chữ-số rồi tìm mẫu mặc định.
  const normalized = secret.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (normalized.includes('devonlychangeme')) return null;
  return secret;
}

/** Lỗi cấu hình secret ở production (null khi hợp lệ/ngoài production). */
export function productionSessionSecretError(): string | null {
  if (!isProductionEnv() || strongSessionSecret()) return null;
  return (
    'Thiếu cấu hình BFF_SESSION_SECRET riêng cho môi trường vận hành thật ' +
    `(tối thiểu ${BFF_SESSION_SECRET_MIN_LENGTH} ký tự, không dùng giá trị mặc định phát triển)`
  );
}

function sessionCookieSignature(id: string): string | null {
  const secret = strongSessionSecret();
  if (!secret) return null;
  return createHmac('sha256', secret)
    .update(`${SESSION_COOKIE_SIG_DOMAIN}|${id.length}:${id}`)
    .digest('base64url');
}

/** Giá trị cookie cho id trần: signed khi có secret mạnh, else trần. */
export function sessionCookieValue(id: string): string {
  const sig = sessionCookieSignature(id);
  return sig ? `${id}.${sig}` : id;
}

/** Normalize giá trị cookie trình kèm -> id trần nội bộ hoặc null. */
export function resolvePresentedSessionId(
  presented: string | undefined | null,
): string | null {
  if (!presented || !SESSION_ID_RE.test(presented)) return null;
  const dot = presented.lastIndexOf('.');
  if (dot > 0) {
    const id = presented.slice(0, dot);
    const sig = presented.slice(dot + 1);
    if (!SESSION_UUID_RE.test(id) || !sig) return null;
    const expected = sessionCookieSignature(id);
    if (!expected) return null;
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    return a.length === b.length && timingSafeEqual(a, b) ? id : null;
  }
  // Id trần: production hoặc đã đặt secret mạnh -> signed-only.
  if (isProductionEnv() || strongSessionSecret()) return null;
  return presented;
}

interface SessionRecord { operator: OperatorModel; expiresAt: number; }
const store = new Map<string, SessionRecord>();

export function createSession(operator: OperatorModel): { id: string; expiresAt: number } {
  const secretError = productionSessionSecretError();
  if (secretError) throw new Error(secretError);
  const id = randomUUID();
  const expiresAt = Date.now() + SESSION_TTL_MS;
  store.set(id, { operator, expiresAt });
  return { id, expiresAt };
}

/** Lấy session + sliding expiry. Trả null nếu không có/hết hạn/chữ ký sai. */
export function getSession(id: string | undefined | null): OperatorModel | null {
  const bareId = resolvePresentedSessionId(id);
  if (!bareId) return null;
  const rec = store.get(bareId);
  if (!rec) return null;
  if (rec.expiresAt < Date.now()) { store.delete(bareId); return null; }
  rec.expiresAt = Date.now() + SESSION_TTL_MS;
  return rec.operator;
}

export function destroySession(id: string | undefined | null): void {
  // Id trần dạng UUID vẫn hủy được kể cả signed-only (logout cookie
  // cũ); signed sai vẫn null, không hủy phiên người khác bằng sig giả.
  const bareId =
    id && SESSION_UUID_RE.test(id) ? id : resolvePresentedSessionId(id);
  if (bareId) store.delete(bareId);
}

export function sessionCookieHeader(id: string, expiresAt: number): string {
  // Id không phải token cookie-safe (chứa ';', CRLF, Domain=...) không
  // được echo vào Set-Cookie — trả header xóa cookie thay vì header
  // có thể bị injection/chia tách (mẫu base-web dot-3395).
  if (!SESSION_ID_RE.test(id)) return clearSessionCookieHeader();
  const secure = isProductionEnv() ? '; Secure' : '';
  // Caller đưa id trần từ createSession; giá trị đã ký hợp lệ giữ nguyên.
  const value =
    resolvePresentedSessionId(id) && id.includes('.')
      ? id
      : sessionCookieValue(id);
  // Kẹp Max-Age [0, TTL] — expiresAt NaN/quá khứ không ra Max-Age
  // NaN/âm, mốc xa không kéo cookie dài hơn TTL trượt.
  const remainingMs = expiresAt - Date.now();
  const maxAge = Number.isFinite(remainingMs)
    ? Math.min(SESSION_TTL_MS / 1000, Math.max(0, Math.floor(remainingMs / 1000)))
    : 0;
  return `${SESSION_COOKIE}=${value}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`;
}

export function clearSessionCookieHeader(): string {
  // Secure nhất quán với sessionCookieHeader: cookie set với Secure ở
  // production phải clear cũng kèm Secure, nếu không trình duyệt có thể
  // không xóa đúng cookie (dot-513 carry 6, dot-529).
  const secure = isProductionEnv() ? '; Secure' : '';
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`;
}
