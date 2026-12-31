import { createHash, createHmac, randomBytes } from 'node:crypto';
import { identitySigningSecret } from './env';

/**
 * dot-3382 (vòng 7 slice 1/6): ký identitySig v2 cho envelope
 * HOSP.API của web-base-web, theo mẫu web-base-hosp X-04/X-09
 * (lib/base-api.ts dot-2792/2822/2897) và hợp đồng backend
 * IdentitySigVerifier.cs (HOSP.API 5333).
 *
 * Vì sao cần: backend khi đặt BFF_SESSION_SECRET sẽ verify chữ ký
 * trên mọi POST /api/Base/<Action> và Auth/GetToken — portal chưa
 * ký nhận IDENTITY_SIG_INVALID, nên biểu đồ trang chủ
 * (Home_GetVisitNum) và /co-so (Organize_*) không tải được dữ
 * liệu thật khi cổng verify bật. Domain giữ nguyên
 * "ohis-next-identity:base-hosp:v2" (không đổi thành base-web)
 * vì verifier backend dùng một domain chung cho mọi caller
 * BaseController; đổi domain là chữ ký không bao giờ khớp.
 *
 * Canonical: các phần nối bằng "|" với tiền tố độ dài
 * "<len>:<part>" (len là số đơn vị UTF-16, khớp JS string.length
 * và C# string.Length phía verify). Chữ ký ràng: domain,
 * TokenType "base.api", action đích, userCode, userName,
 * OrganizeId, Timestamp ICT, nonce ngẫu nhiên 128-bit (22 ký tự
 * base64url, backend dedupe chống replay trong cửa sổ ±5 phút)
 * và SHA-256 payload hiệu lực (stable JSON, bỏ khóa envelope cấp
 * ngoài) — chụp envelope không sửa payload hay replay sang
 * action khác được.
 *
 * Chỉ ký khi có secret tường minh >= 32 ký tự (env.ts
 * identitySigningSecret); chưa đặt thì trả {} (staged unsigned
 * như cũ, backend non-production cũng staged). Signer chỉ ký
 * secret hiện tại, không bao giờ ký PREVIOUS — PREVIOUS chỉ phía
 * verify trong cửa sổ rotation (identityVerificationSecrets).
 * Secret không bao giờ ghi log/echo ra response.
 */

export const IDENTITY_SIG_DOMAIN = 'ohis-next-identity:base-hosp:v2';
export const GET_TOKEN_SIG_DOMAIN = 'ohis-next-gettoken:base-hosp:v1';
export const IDENTITY_TOKEN_TYPE = 'base.api';

export interface IdentitySigIdentity {
  userCode: string;
  userName: string;
}

export interface IdentitySigFields {
  identityNonce?: string;
  identitySig?: string;
}

/** Khóa envelope cấp ngoài (không thuộc payload hiệu lực). */
const ENVELOPE_KEYS = new Set([
  'token',
  'tokentype',
  'timestamp',
  'organizeid',
  'usercode',
  'username',
  'identitysig',
  'identitynonce',
]);

/**
 * Trần độ sâu hash (vòng 19 S5): payload hiệu lực đã qua strip
 * kẹp 64 cấp nên trần 128 không chạm dữ liệu hợp lệ, nhưng hash
 * gọi trực tiếp trên payload lồng hàng nghìn cấp phải ném
 * TypeError tường minh thay vì RangeError tràn ngăn xếp.
 */
const MAX_HASH_DEPTH = 128;

function stableJson(
  value: unknown,
  seen: Set<object>,
  depth = 0,
): string | null {
  if (depth > MAX_HASH_DEPTH) throw new TypeError('Dữ liệu ký lồng quá sâu');
  if (value === null) return 'null';
  if (typeof value === 'string' || typeof value === 'boolean') {
    return JSON.stringify(value);
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? JSON.stringify(value) : 'null';
  }
  if (Array.isArray(value)) {
    if (seen.has(value)) throw new TypeError('Dữ liệu ký chứa vòng lặp');
    seen.add(value);
    const items = value.map(
      (item) => stableJson(item, seen, depth + 1) ?? 'null',
    );
    seen.delete(value);
    return `[${items.join(',')}]`;
  }
  if (value && typeof value === 'object') {
    if (seen.has(value)) throw new TypeError('Dữ liệu ký chứa vòng lặp');
    seen.add(value);
    const entries = Object.keys(value as Record<string, unknown>)
      .sort()
      .flatMap((k) => {
        const v = stableJson(
          (value as Record<string, unknown>)[k],
          seen,
          depth + 1,
        );
        return v === null ? [] : [`${JSON.stringify(k)}:${v}`];
      });
    seen.delete(value);
    return `{${entries.join(',')}}`;
  }
  // undefined/function/symbol: JSON.stringify bỏ ở object, null ở
  // mảng — bigint ném ở tầng gửi như cũ.
  if (typeof value === 'bigint') throw new TypeError('Dữ liệu ký chứa số nguyên lớn (bigint) không hỗ trợ');
  return null;
}

/**
 * Hash payload hiệu lực: bỏ khóa envelope cấp ngoài (bị ghi đè
 * khi gửi, mọi hoa-thường) rồi SHA-256 JSON ổn định theo thứ tự
 * khóa — phía ký (payload đã cắt sig/nonce client) và phía
 * verify backend (envelope nhận được trừ khóa envelope) cho
 * cùng một hash.
 */
export function identityPayloadHash(
  payload: Record<string, unknown>,
): string {
  const effective: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(payload)) {
    // Vòng 19 S5: bỏ `__proto__` cấp ngoài như strip — gán thẳng
    // đổi prototype của object hiệu lực và khóa biến mất khỏi
    // hash một cách lặng lẽ, lệch với payload đã cắt gửi upstream.
    // Vòng 78 S1: khóa chữ ký/nonce so fold mở rộng như strip
    // (foldIdentityKey dưới đây) — biến thể ngụy trang bị strip
    // cắt khỏi payload gửi upstream nên cũng phải ngoài hash,
    // nếu không hash phía ký lệch payload thật. Khóa envelope
    // còn lại giữ fold hoa-thường như cũ: biến thể của chúng
    // vẫn đi upstream và backend hash nguyên văn.
    if (
      k === '__proto__' ||
      ENVELOPE_KEYS.has(k.toLowerCase()) ||
      isIdentitySigKey(k)
    ) {
      continue;
    }
    effective[k] = v;
  }
  const canonical = stableJson(effective, new Set()) ?? '{}';
  return createHash('sha256').update(canonical).digest('hex');
}

function canonicalOf(parts: string[]): string {
  return parts.map((part) => `${part.length}:${part}`).join('|');
}

function signWithSecret(secret: string, parts: string[]): string {
  return createHmac('sha256', secret)
    .update(canonicalOf(parts))
    .digest('base64url');
}

/**
 * Cắt identitySig/identityNonce do client tự khai, mọi
 * hoa-thường và mọi cấp lồng (object/mảng): backend .NET bind
 * JSON không phân biệt hoa-thường nên khóa trùng cạnh chữ ký
 * thật của BFF là mơ hồ; chưa cấu hình secret thì gỡ hẳn thay vì
 * giữ chữ ký giả. Trần độ sâu chống payload lồng vô hạn.
 *
 * Vòng 19 S5: đồng bộ với bản strip ở base-bff.ts (dot-3383) —
 * trước đây nhánh mảng không kẹp độ sâu nên mảng lồng mảng
 * khoảng 5.000 cấp tràn ngăn xếp (RangeError) thay vì cắt rỗng
 * fail-closed theo kiểu chứa, và khóa `__proto__` gán thẳng đổi
 * prototype của object kết quả. WeakMap ghi nhớ object đã cắt
 * nên cấu trúc vòng/dùng chung tham chiếu không đệ quy vô hạn.
 */
const MAX_STRIP_DEPTH = 64;

/**
 * Vòng 78 S1: residual vòng 77 — strip trước đây chỉ fold
 * hoa-thường thuần nên biến thể ngụy trang identity-sig/
 * identityS1g/identityN0nce/toàn chiều/ký tự vô hình/đồng
 * dạng sống sót cạnh chữ ký thật. Nay so khóa qua cùng chuẩn
 * hóa đầy đủ vòng 74/76/77 (must-change-password foldKey):
 * NFKC, hạ hoa-thường, bỏ ký tự định dạng vô hình/biến thể
 * và dấu phân cách, gấp đồng dạng Cyrillic/Hy Lạp về Latin,
 * bỏ dấu tổ hợp, gấp leet (0/1/3/4/5/7/@/$) và bỏ mọi dấu
 * phân cách còn lại. Tên canonical không chứa chữ số/@/$ nên
 * fold của chính nó không đổi; khóa nghiệp vụ gần giống
 * (identitySignature, identitySig2, nonce) không gấp trùng
 * nên giữ nguyên, giá trị thật []/false/null/0 không đổi.
 */
const CONFUSABLE_TO_LATIN: Record<string, string> = {
  '\u0430': 'a', '\u0435': 'e', '\u043e': 'o', '\u0440': 'p',
  '\u0441': 'c', '\u0445': 'x', '\u0443': 'y', '\u043a': 'k',
  '\u043c': 'm', '\u043d': 'h', '\u0442': 't', '\u0432': 'b',
  '\u0455': 's', '\u0456': 'i', '\u0458': 'j', '\u04bb': 'h',
  '\u0501': 'd', '\u03b1': 'a', '\u03b5': 'e', '\u03b9': 'i',
  '\u03ba': 'k', '\u03bd': 'v', '\u03bf': 'o', '\u03c1': 'p',
  '\u03c4': 't', '\u03c5': 'u', '\u03c7': 'x', '\u03c9': 'w',
  '\u017f': 's', '\u0131': 'i', '\u0251': 'a', '\u0261': 'g',
  // Vòng 92 S1: chữ nhỏ-caps/script như helper vòng 89 S1.
  '\u1d00': 'a', '\u0299': 'b', '\u1d04': 'c', '\u1d05': 'd',
  '\u1d07': 'e', '\ua730': 'f', '\u0262': 'g', '\u029c': 'h',
  '\u026a': 'i', '\u1d0a': 'j', '\u1d0b': 'k', '\u029f': 'l',
  '\u1d0d': 'm', '\u0274': 'n', '\u1d0f': 'o', '\u1d18': 'p',
  '\u0280': 'r', '\ua731': 's', '\u1d1b': 't', '\u1d1c': 'u',
  '\u1d20': 'v', '\u1d21': 'w', '\u028f': 'y', '\u1d22': 'z',
};
const LEET_TO_LETTER: Record<string, string> = {
  '0': 'o', '3': 'e', '4': 'a', '5': 's', '6': 'g', '7': 't', '9': 'g',
  '@': 'a', '$': 's',
};
function foldIdentityKey(key: string): string {
  const normalized = [...key
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\p{Cf}\uFE00-\uFE0F\u{E0100}-\u{E01EF}_\-\s.]+/gu, '')]
    .map((ch) => CONFUSABLE_TO_LATIN[ch] ?? ch)
    .join('');
  return normalized
    .normalize('NFD')
    .replace(/[\p{Mn}\p{Me}]+/gu, '')
    // Vòng 92 S1: leet mở rộng 6/9 thành g như vòng 89;
    // 1/!/| đứng được cả i lẫn l nên gấp thành dấu mốc
    // riêng, helper khớp ở dưới xét từng vị trí (ro1eIdList
    // và user1d cùng một fold, không phải chọn một phía).
    .replace(/[01345679@$!|]/g, (ch) =>
      ch === '1' || ch === '!' || ch === '|'
        ? '\u0001'
        : (LEET_TO_LETTER[ch] ?? ch),
    )
    // Vòng 93 S7: tách theo dấu mốc rồi lọc từng đoạn —
    // regex chứa ký tự điều khiển bị lint no-control-regex
    // chặn build; dấu mốc vẫn được giữ nguyên như cũ.
    .split('\u0001')
    .map((part) => part.replace(/[^\p{L}\p{N}]+/gu, ''))
    .join('\u0001');
}

/**
 * Vòng 92 S1: khóa có gấp trùng một fold canonical không —
 * dấu mốc leet 1/!/| khớp i hoặc l tại đúng vị trí đó, còn
 * lại so từng ký tự như fold vòng 77. Fold canonical không
 * chứa chữ số/@/$/!/| nên không mang dấu mốc.
 */
function identityKeyMatches(key: string, fold: string): boolean {
  const folded = foldIdentityKey(key);
  return (
    folded.length === fold.length &&
    [...folded].every(
      (ch, index) =>
        ch === fold[index] ||
        (ch === '\u0001' && (fold[index] === 'i' || fold[index] === 'l')),
    )
  );
}

function isIdentitySigKey(key: string): boolean {
  return (
    identityKeyMatches(key, 'identitysig') ||
    identityKeyMatches(key, 'identitynonce')
  );
}

function stripIdentitySigValue(
  value: unknown,
  depth: number,
  seen: WeakMap<object, unknown>,
): unknown {
  if (Array.isArray(value)) {
    if (depth > MAX_STRIP_DEPTH) return [];
    const hit = seen.get(value);
    if (hit !== undefined) return hit;
    const out: unknown[] = [];
    seen.set(value, out);
    for (const item of value) {
      out.push(stripIdentitySigValue(item, depth + 1, seen));
    }
    return out;
  }
  if (value && typeof value === 'object') {
    if (depth > MAX_STRIP_DEPTH) return {};
    const hit = seen.get(value);
    if (hit !== undefined) return hit;
    const out: Record<string, unknown> = {};
    seen.set(value, out);
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      // Vòng 78 S1: fold mở rộng, không chỉ hoa-thường.
      if (isIdentitySigKey(k) || k === '__proto__') {
        continue;
      }
      out[k] = stripIdentitySigValue(v, depth + 1, seen);
    }
    return out;
  }
  return value;
}

export function stripClientIdentitySignature<
  T extends Record<string, unknown>,
>(payload: T): T {
  return stripIdentitySigValue(payload, 0, new WeakMap()) as T;
}

/**
 * Trường chữ ký cho một envelope Base: nonce mới mỗi lần gọi
 * (retry token-hết-hạn/transport dựng envelope mới nên dedupe
 * nonce phía backend không chặn retry hợp lệ). Chưa có secret
 * mạnh thì trả {} — không sig lẫn nonce (staged).
 * `payload` là payload hiệu lực đã cắt sig/nonce client và khóa
 * envelope; hash tự bỏ khóa envelope cấp ngoài còn sót.
 */
export function identitySigFields(
  identity: IdentitySigIdentity,
  organizeId: string,
  timestamp: string,
  action: string,
  payload: Record<string, unknown>,
): IdentitySigFields {
  const secret = identitySigningSecret();
  if (!secret) return {};
  const nonce = randomBytes(16).toString('base64url');
  const identitySig = signWithSecret(secret, [
    IDENTITY_SIG_DOMAIN,
    IDENTITY_TOKEN_TYPE,
    action,
    identity.userCode,
    identity.userName,
    organizeId,
    timestamp,
    nonce,
    identityPayloadHash(payload),
  ]);
  return { identityNonce: nonce, identitySig };
}

export interface GetTokenSigFields {
  bffNonce?: string;
  bffSig?: string;
}

/**
 * dot-3382: ký Auth/GetToken theo mẫu web-base-hosp dot-2897 —
 * backend VerifyGetToken yêu cầu bffSig khi BFF_SESSION_SECRET
 * đặt phía 5333, nên portal ký envelope mà không ký GetToken
 * vẫn bị chặn ngay ở bước xin token dịch vụ. HMAC domain riêng
 * ràng TokenType + Account + Timestamp ICT (±5 phút phía
 * verify) + nonce 128-bit (dedupe namespace riêng) + SHA-256
 * của Password md5 (sig không transplant sang credential khác;
 * password thô/md5 không vào canonical). Chưa đặt secret mạnh
 * thì trả {} (body staged 4 khóa như cũ).
 */
export function getTokenSigFields(
  account: string,
  passwordMd5: string,
  tokenType: string,
  timestamp: string,
): GetTokenSigFields {
  const secret = identitySigningSecret();
  if (!secret) return {};
  const nonce = randomBytes(16).toString('base64url');
  const bffSig = signWithSecret(secret, [
    GET_TOKEN_SIG_DOMAIN,
    tokenType,
    account,
    timestamp,
    nonce,
    createHash('sha256').update(passwordMd5).digest('hex'),
  ]);
  return { bffNonce: nonce, bffSig };
}
