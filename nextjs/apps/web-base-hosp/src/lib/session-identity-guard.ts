import {
  BASE_TOKEN_TYPE,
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
 *   sig, TokenType base.api, trường identity đúng kiểu chuỗi,
 *   HMAC khớp + Timestamp trong ±5 phút. Identity giả/sig giả/
 *   replay ngoài cửa sổ chặn; replay trong cửa sổ cần nonce phía
 *   backend, residual ghi docs/decisions-vn-group34.md mục 4.
 */

export { productionIdentitySecretError, stripClientIdentitySignature };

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
