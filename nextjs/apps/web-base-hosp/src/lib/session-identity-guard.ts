import {
  BASE_TOKEN_TYPE,
  identityPayloadHash,
  isHiddenIdentityCodePoint,
  stripClientIdentitySignature,
  verifyIdentitySignature,
} from './base-api';
import { productionIdentitySecretError } from './env';

/**
 * dot-2807 (review145 slice6, X-04/X-09 residual sau dot-2801):
 * lớp fail-closed ở tầng BFF cho identity envelope Base.
 * - productionIdentitySecretError: production thiếu secret hợp lệ
 *   là lỗi cấu hình tường minh, dispatch /api/base chặn 502 trước
 *   upstream (launcher chặn thêm từ khởi động). dot-2813 chuyển
 *   hàm về env.ts để callBase tự chặn mọi caller trực tiếp;
 *   re-export tại đây giữ tương thích import cũ.
 * - stripClientIdentitySignature: dot-2813 chuyển xuống base-api
 *   (buildBaseEnvelope cắt tại nguồn, mọi caller); re-export giữ
 *   tương thích. Cắt đệ quy identitySig client mọi hoa-thường/
 *   cấp lồng (bind .NET không phân biệt hoa-thường).
 * - verifyIdentityEnvelope: hợp đồng verify phía BFF để backend
 *   (slice backend, C#) đối chiếu khi bật verify — đúng 1 khóa
 *   sig + 1 khóa nonce đúng hoa-thường, TokenType base.api, trường
 *   identity đúng kiểu chuỗi, HMAC v2 khớp (ràng action + hash
 *   payload hiệu lực + nonce, dot-2822) + Timestamp trong ±5 phút.
 *   Identity giả/sig giả/replay chéo action/sửa payload/replay
 *   ngoài cửa sổ chặn; backend còn phải dedupe nonce trong cửa sổ
 *   + giữ secret phía server, residual docs/decisions-vn-group34
 *   mục 4.
 */

export { productionIdentitySecretError, stripClientIdentitySignature };

const ENVELOPE_CANONICAL_KEYS = [
  'Token',
  'TokenType',
  'Timestamp',
  'OrganizeId',
  'userCode',
  'userName',
  'identitySig',
  'identityNonce',
] as const;

/**
 * dot-2827: identity/org sạch như identityFromOperator (dot-2801
 * gỡ C0/C1/bidi/zero-width/BOM, dot-2822 trim) — hợp đồng verify
 * từ chối thay vì ký/gửi nguyên văn để audit backend không bị
 * spoof dòng/đảo hiển thị và hai danh tính đệm trắng không cùng
 * một identity backend Trim().
 */
function cleanIdentityField(value: string, maxCodePoints: number): boolean {
  if (value !== value.trim() || [...value].length > maxCodePoints) return false;
  for (const ch of value) {
    // dot-2842: cùng tập ẩn đầy đủ phía ký (zero-width/word-joiner/
    // soft-hyphen/ALM/variation/lone-surrogate...) — trước chỉ
    // C0/C1/bidi/FEFF nên identity ẩn lọt hợp đồng verify.
    if (isHiddenIdentityCodePoint(ch.codePointAt(0) ?? 0)) return false;
  }
  return true;
}

export function verifyIdentityEnvelope(
  envelope: Record<string, unknown>,
  action = '',
): boolean {
  // dot-2827 (X-09): đúng 1 khóa cho MỌI trường envelope, đúng
  // hoa-thường — trước đây chỉ sig/nonce, khóa identity trùng khác
  // hoa-thường (UserCode/OrganizeID/Timestamp/TOKEN...) lọt trong
  // khi backend .NET bind JSON không phân biệt hoa-thường nên
  // danh tính/org/token backend đọc là mơ hồ so với bản đã ký.
  const keys = Object.keys(envelope);
  for (const canonical of ENVELOPE_CANONICAL_KEYS) {
    const matches = keys.filter(
      (k) => k.toLowerCase() === canonical.toLowerCase(),
    );
    if (matches.length !== 1 || matches[0] !== canonical) return false;
  }
  const { Token, userCode, userName, OrganizeId, Timestamp, TokenType, identitySig, identityNonce } =
    envelope;
  if (
    // dot-2842: Token là trường envelope bắt buộc — số/null/rỗng
    // trước đây vẫn verify true (Token không nằm trong chữ ký).
    typeof Token !== 'string' ||
    !Token.trim() ||
    typeof userCode !== 'string' ||
    !userCode.trim() ||
    !cleanIdentityField(userCode, 128) ||
    typeof userName !== 'string' ||
    !cleanIdentityField(userName, 256) ||
    typeof OrganizeId !== 'string' ||
    !OrganizeId.trim() ||
    !cleanIdentityField(OrganizeId, 128) ||
    typeof Timestamp !== 'string' ||
    TokenType !== BASE_TOKEN_TYPE ||
    typeof identitySig !== 'string' ||
    typeof identityNonce !== 'string'
  ) {
    return false;
  }
  return verifyIdentitySignature(
    { userCode, userName },
    OrganizeId,
    Timestamp,
    identitySig,
    { action, nonce: identityNonce, payloadHash: identityPayloadHash(envelope) },
  );
}
