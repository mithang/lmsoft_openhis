import { z } from 'zod';

/**
 * mrqc r5 s4 — chặn field bí mật non-null mọi cấp, fail-closed,
 * cho họ schema passthrough còn lại sau vòng 4 (baseapi.ts có bản
 * sao cục bộ cùng semantics): manage-api/mrqc-api/users/
 * clients-data. Field lạ passthrough từng lọt qua stripPayload
 * (denylist hẹp không phủ apiKey/authorization/cookie/sessionId/
 * client_secret/privateKey/credential...) hoặc bị strip/transform
 * thầm thành null thay vì báo payload lệch spec.
 *
 * Kiểm trên INPUT gốc (pipe) chứ không phải output: field khai
 * báo sai kiểu chứa bí mật lồng (vd Xm={apiKey}) bị
 * nullableStr/optStr transform thành null trước superRefine trên
 * output nên kiểm output sẽ sót. Quét đệ quy object/mảng/chuỗi
 * JSON lồng tối đa 5 lớp mã hóa (vượt giới hạn fail-closed như
 * stripPayload); bí mật null/thiếu và []/0/null/false nghiệp vụ
 * thật giữ nguyên, extra lành tính passthrough giữ nguyên.
 * `allowTopKeys` chỉ dành cho schema token (AppToken Token /
 * GetTokenData token cấp trên cùng là giá trị hợp lệ duy nhất);
 * bí mật lồng cấp sâu hơn vẫn chặn.
 */
// mrqc r6 s4: thêm bearer/jwt/passphrase/hmac/signingKey/
// encryptionKey/masterKey/authKey (publicKey/author/footprint/
// shipping/monkey không chứa các mảnh này nên không chặn oan) và
// chuẩn hóa Unicode NFKD + bỏ dấu tổ hợp trước khi so, để key
// toàn-width/có dấu (ａｐｉＫｅｙ, pässword) không lách guard.
const SECRET_KEY_PARTS = [
  'password', 'passwd', 'pwd', 'passphrase', 'secret', 'token', 'apikey', 'accesskey',
  'privatekey', 'authorization', 'cookie', 'credential', 'session',
  'bearer', 'jwt', 'hmac', 'signingkey', 'encryptionkey', 'masterkey', 'authkey',
];

export function normalizeSecretKey(key: string): string {
  return key
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

const MAX_SECRET_JSON_DEPTH = 5;

export function hasNonNullSecretField(
  value: unknown,
  allowTopKeys: readonly string[] = [],
): boolean {
  const allow = new Set(allowTopKeys);
  const walk = (v: unknown, seen: WeakSet<object>, jsonDepth: number, isTop: boolean): boolean => {
    if (typeof v === 'string') {
      const first = v.trimStart().charAt(0);
      if (first !== '{' && first !== '[' && first !== '"') return false;
      let parsed: unknown;
      try {
        parsed = JSON.parse(v);
      } catch {
        return false;
      }
      const nested =
        (parsed !== null && typeof parsed === 'object') ||
        (typeof parsed === 'string' && ['{', '[', '"'].includes(parsed.trimStart().charAt(0)));
      if (!nested) return false;
      if (jsonDepth >= MAX_SECRET_JSON_DEPTH) return true;
      return walk(parsed, seen, jsonDepth + 1, false);
    }
    if (v === null || typeof v !== 'object' || seen.has(v)) return false;
    seen.add(v);
    if (Array.isArray(v)) return v.some((item) => walk(item, seen, jsonDepth, false));
    return Object.entries(v).some(([key, val]) => {
      const norm = normalizeSecretKey(key);
      if (
        val !== null &&
        val !== undefined &&
        !(isTop && allow.has(key)) &&
        SECRET_KEY_PARTS.some((p) => norm.includes(p))
      ) {
        return true;
      }
      return walk(val, seen, jsonDepth, false);
    });
  };
  return walk(value, new WeakSet<object>(), 0, true);
}

/** Bọc schema: input chứa bí mật non-null mọi cấp -> lỗi tường minh. */
export function rejectSecretFields<S extends z.ZodTypeAny>(
  schema: S,
  allowTopKeys: readonly string[] = [],
): S {
  // Giữ nguyên kiểu S cho caller/ApiClient suy T như trước; runtime
  // là pipe kiểm input gốc rồi mới parse bằng schema thật.
  return z
    .unknown()
    .superRefine((v, ctx) => {
      if (hasNonNullSecretField(v, allowTopKeys)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'dữ liệu chứa field bí mật không hợp lệ',
        });
      }
    })
    .pipe(schema) as unknown as S;
}
