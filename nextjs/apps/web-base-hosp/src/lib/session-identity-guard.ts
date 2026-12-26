import { BASE_TOKEN_TYPE, verifyIdentitySignature } from './base-api';
import { identitySigningSecret } from './env';

/**
 * dot-2807 (review145 slice6, X-04/X-09 residual sau dot-2801):
 * lớp fail-closed ở tầng BFF cho identity envelope Base.
 * - productionIdentitySecretError: dot-2801 chỉ ngừng ký khi
 *   secret thiếu/dev/ngắn (envelope unsigned lặng lẽ) và
 *   sessionSecret() 0 caller; nay production thiếu secret hợp lệ
 *   là lỗi cấu hình tường minh để dispatch /api/base chặn 502
 *   trước upstream (launcher run-next-portal.sh chặn thêm từ
 *   lúc khởi động cho web-base-hosp). Ngoài production giữ
 *   staged unsigned cho dev/test như cũ.
 * - stripClientIdentitySignature: sanitizeBasePayload chưa cấm
 *   identitysig nên biến thể hoa-thường/lồng entity sống sót
 *   cạnh identitySig thật của BFF; backend .NET bind JSON không
 *   phân biệt hoa-thường nên khóa trùng mơ hồ. Cắt đệ quy mọi
 *   cấp tại BFF (không sửa base-actions, ngoài allowed slice).
 * - verifyIdentityEnvelope: hợp đồng verify phía BFF để backend
 *   (slice1, C#) đối chiếu khi bật verify — đúng 1 khóa sig,
 *   TokenType base.api, trường identity đúng kiểu chuỗi, HMAC
 *   khớp + Timestamp trong ±5 phút (verifyIdentitySignature
 *   dot-2801). Identity giả/sig giả/replay ngoài cửa sổ chặn;
 *   replay trong cửa sổ cần nonce phía backend, residual ghi
 *   docs/decisions-vn-group34.md mục 4.
 */

export function productionIdentitySecretError(): string | null {
  if (process.env.NODE_ENV !== 'production') return null;
  if (identitySigningSecret()) return null;
  return 'Thiếu cấu hình BFF_SESSION_SECRET riêng cho production (không dùng mặc định dev)';
}

const MAX_STRIP_DEPTH = 64;

function stripValue(value: unknown, depth: number): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => stripValue(item, depth + 1));
  }
  if (value && typeof value === 'object') {
    if (depth > MAX_STRIP_DEPTH) return {};
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k.toLowerCase() === 'identitysig') continue;
      out[k] = stripValue(v, depth + 1);
    }
    return out;
  }
  return value;
}

export function stripClientIdentitySignature<T extends Record<string, unknown>>(
  payload: T,
): T {
  return stripValue(payload, 0) as T;
}

export function verifyIdentityEnvelope(
  envelope: Record<string, unknown>,
): boolean {
  const sigKeys = Object.keys(envelope).filter(
    (k) => k.toLowerCase() === 'identitysig',
  );
  if (sigKeys.length !== 1 || sigKeys[0] !== 'identitySig') return false;
  const { userCode, userName, OrganizeId, Timestamp, TokenType, identitySig } =
    envelope;
  if (
    typeof userCode !== 'string' ||
    !userCode.trim() ||
    typeof userName !== 'string' ||
    typeof OrganizeId !== 'string' ||
    !OrganizeId.trim() ||
    typeof Timestamp !== 'string' ||
    TokenType !== BASE_TOKEN_TYPE ||
    typeof identitySig !== 'string'
  ) {
    return false;
  }
  return verifyIdentitySignature(
    { userCode, userName },
    OrganizeId,
    Timestamp,
    identitySig,
  );
}
