import { friendlyErrorMessage } from '@his-next/i18n';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import type { OperatorModel } from '@his-next/shared-types';
import {
  hospApiUrl,
  identitySigningSecret,
  identityVerificationSecrets,
  productionIdentitySecretError,
  svcNextjsAccount,
  svcNextjsPassword,
} from './env';
import { isConsistentPagedCounts } from './pagination';

/**
 * Client BFF gọi BaseController trên HOSP.API 5333 — dot-147 (Base parity).
 * Contract: POST {HOSP_API_URL}/api/Base/<Controller>_<ActionGốc>
 * (vd SysMedicineUnit_GetGridJson), body envelope
 * {Token, TokenType:"base.api", Timestamp, OrganizeId, userCode, userName,
 * ...params phẳng: keyword, keyValue, entity:{...}}; trả envelope
 * {code, sub_code, sub_msg, data} (ResponseBase HOSP.API — KHÔNG có trường
 * msg): code 10000 thành công, FAIL 40004 / ERROR 20000 kèm sub_msg tiếng
 * Việt chi tiết, data là list / {rows,total} / object / {message} khi ghi.
 * dot-467: parse envelope tại đây thay ApiClient dùng chung — BusResultSchema
 * của shared chỉ khai {code,msg,data} nên sub_msg bị strip và mọi lỗi CRUD
 * chỉ còn "Lỗi nghiệp vụ (mã 40004)" tới UI.
 * Token svc-nextjs qua Auth/GetToken như hosp-api.ts (credential chỉ qua env
 * SVC_NEXTJS_*, BFF tự MD5 lúc gọi; token GUID Redis TTL trượt 20 phút nên
 * cache 15 phút; token bị từ chối thì xin mới + retry đúng 1 lần — request
 * chưa được backend thực thi khi token invalid).
 * Identity người dùng thật + OrganizeId do BFF truyền từ phiên đã kiểm chứng;
 * payload client không ghi đè được envelope/identity (buildBaseEnvelope đặt
 * envelope sau payload). Backend tin identity kèm svc token — BFF là biên
 * tin cậy duy nhất cho danh tính người dùng (như contract dot-145/146).
 */

export const BASE_TOKEN_TYPE = 'base.api';
export const BASE_TOKEN_CACHE_MS = 15 * 60 * 1000;
const TOKEN_REFRESH_BEFORE_MS = 60_000;

export interface BaseIdentity {
  userCode: string;
  userName: string;
}


/**
 * dot-2842 (review151 X-09): tập ký tự ẩn/control phải gỡ khỏi
 * identity + audit và từ chối ở hợp đồng verify — dot-2801 chỉ gỡ
 * C0/C1/bidi/FEFF nên zero-width 200B-200F, word-joiner 2060-2065,
 * soft-hyphen, ALM, variation selector, lone surrogate/noncharacter
 * vẫn lọt (hai userCode nhìn giống hệt, khác identity backend).
 * Tập khớp alias-guard/isBadKeyText (dot-2706/2713).
 */
export function isHiddenIdentityCodePoint(code: number): boolean {
  return (
    code <= 0x1f ||
    (code >= 0x7f && code <= 0x9f) ||
    code === 0x00ad ||
    code === 0x034f ||
    code === 0x061c ||
    code === 0x115f ||
    code === 0x1160 ||
    code === 0x17b4 ||
    code === 0x17b5 ||
    code === 0x180e ||
    (code >= 0x200b && code <= 0x200f) ||
    (code >= 0x202a && code <= 0x202e) ||
    (code >= 0x2060 && code <= 0x206f) ||
    code === 0x3164 ||
    (code >= 0xfe00 && code <= 0xfe0f) ||
    code === 0xfeff ||
    code === 0xffa0 ||
    (code >= 0xfff9 && code <= 0xfffb) ||
    (code >= 0xd800 && code <= 0xdfff) ||
    (code >= 0xfdd0 && code <= 0xfdef) ||
    code === 0xfffe ||
    code === 0xffff ||
    (code >= 0xe0000 && code <= 0xe007f) ||
    (code >= 0xe0100 && code <= 0xe01ef) ||
    (code > 0xffff && (code & 0xfffe) === 0xfffe)
  );
}

export function identityFromOperator(operator: OperatorModel): BaseIdentity {
  // dot-2050: identity object/bool/không hữu hạn -> '' (guard ghi
  // chặn) thay '[object Object]' gửi xuống backend; số hữu hạn giữ.
  // dot-2792 (X-09): gỡ control-char (CR/LF/NUL/tab...) khỏi
  // identity trước envelope/audit backend — danh tính từ SSO/CheckPwd
  // chứa ký tự điều khiển là bất thường, không để giả mạo dòng log/
  // audit; khoảng trắng thường giữ nguyên như dot-2050.
  // dot-2801: gỡ thêm C1 (0x80-0x9f), bidi override/isolate và
  // zero-width/BOM — còn sót thì hiển thị audit bị đảo/spoof dù
  // C0 đã sạch. dot-2842: tập ẩn đầy đủ isHiddenIdentityCodePoint
  // (200B-200F/2060/00AD/061C/variation/lone-surrogate...). userCode >128 ký tự là bất thường (trần keyValue
  // A346) -> rỗng để baseContext fail-closed thay vì gửi danh
  // tính dài tùy ý xuống envelope; userName cắt 256 code point.
  const str = (v: unknown) =>
    typeof v === 'string'
      ? [...v]
          .filter((ch) => !isHiddenIdentityCodePoint(ch.codePointAt(0) ?? 0))
          .join('')
      : typeof v === 'number' && Number.isFinite(v)
        ? String(v)
        : '';
  // dot-2822 (X-09): trim hai đầu như backend UserCode(r).Trim() —
  // identity đệm trắng ký nguyên văn thì hai danh tính ký khác nhau
  // cùng một identity backend; khoảng trắng trong giữ nguyên.
  const userCode = str(operator.userCode).trim();
  return {
    userCode: [...userCode].length > 128 ? '' : userCode,
    userName: [...str(operator.userName).trim()].slice(0, 256).join(''),
  };
}

export function formatBaseTimestamp(d = new Date()): string {
  // dot-2050: Timestamp envelope là giờ tường naive (không múi giờ)
  // — gốc .NET gửi DateTime.Now trên server bệnh viện (ICT), backend
  // chỉ bắt buộc có Timestamp, không kiểm cửa sổ lệch giờ (mẫu Herp
  // dot-1693). Getter local trên container UTC lệch -7 giờ; nay quy
  // instant về Asia/Ho_Chi_Minh, giữ nguyên định dạng. Date invalid
  // fallback giờ hiện tại thay chuỗi NaN (mẫu Sett dot-1637).
  const safe = d instanceof Date && Number.isFinite(d.getTime()) ? d : new Date();
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    }).formatToParts(safe).map((p) => [p.type, p.value]),
  );
  const hour = String(Number(parts.hour) % 24).padStart(2, '0');
  return `${parts.year.padStart(4, '0')}-${parts.month}-${parts.day}T${hour}:${parts.minute}:${parts.second}`;
}

/**
 * dot-2792 (X-09 identity signing phía Next): chữ ký HMAC-SHA256
 * ràng identity + OrganizeId + Timestamp của envelope bằng
 * BFF_SESSION_SECRET (secret store/env, quyết định mục 4), domain
 * separation riêng. Chỉ ký khi secret được đặt tường minh qua env
 * — production chưa đặt thì bỏ trường (không vỡ luồng hiện tại,
 * config-matrix đã ghi production bắt buộc đặt; residual parent
 * đặt env + backend verify). Backend hiện chưa verify: trường lạ
 * rơi vào BaseRequest.Extra ([JsonExtensionData]) nên an toàn
 * staged — khi backend bật verify, Next không phải đổi nữa và
 * identity body trần không còn đủ để giả danh nếu rò svc token
 * mà không rò secret ký. Payload client không ghi đè được
 * identitySig (envelope đặt sau payload như identity).
 */
const IDENTITY_SIG_DOMAIN = 'ohis-next-identity:base-hosp:v2';

/**
 * dot-2822 (X-09): ràng buộc chữ ký v2 — action đích, nonce ngẫu
 * nhiên 128-bit mỗi envelope (backend dedupe chống replay cùng
 * envelope trong cửa sổ ±5 phút) và hash payload hiệu lực (chụp
 * envelope không sửa payload/replay sang action khác được). V1 chỉ
 * ràng identity+org+timestamp nên cả hai đường replay đều mở.
 */
export interface IdentitySigBinding {
  action: string;
  nonce: string;
  payloadHash: string;
}

const IDENTITY_NONCE_RE = /^[A-Za-z0-9_-]{22}$/;
const IDENTITY_PAYLOAD_HASH_RE = /^[0-9a-f]{64}$/;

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

function stableJson(value: unknown, seen: Set<object>): string | null {
  if (value === null) return 'null';
  if (typeof value === 'string' || typeof value === 'boolean') {
    return JSON.stringify(value);
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? JSON.stringify(value) : 'null';
  }
  if (Array.isArray(value)) {
    if (seen.has(value)) throw new TypeError('Dữ liệu gửi có vòng lặp');
    seen.add(value);
    const items = value.map((item) => stableJson(item, seen) ?? 'null');
    seen.delete(value);
    return `[${items.join(',')}]`;
  }
  if (value && typeof value === 'object') {
    if (seen.has(value)) throw new TypeError('Dữ liệu gửi có vòng lặp');
    seen.add(value);
    const entries = Object.keys(value as Record<string, unknown>)
      .sort()
      .flatMap((k) => {
        const v = stableJson((value as Record<string, unknown>)[k], seen);
        return v === null ? [] : [`${JSON.stringify(k)}:${v}`];
      });
    seen.delete(value);
    return `{${entries.join(',')}}`;
  }
  // undefined/function/symbol/bigint: JSON.stringify bỏ ở object,
  // null ở mảng — bigint ném ở tầng gửi như cũ.
  if (typeof value === 'bigint') throw new TypeError('Dữ liệu gửi chứa số nguyên lớn không hỗ trợ');
  return null;
}

/**
 * Hash payload hiệu lực: bỏ khóa envelope cấp ngoài (bị ghi đè khi
 * gửi, mọi hoa-thường) rồi SHA-256 JSON ổn định theo thứ tự khóa —
 * phía ký (payload đã cắt sig/nonce client) và phía verify
 * (envelope nhận được trừ khóa envelope) cho cùng một hash.
 */
export function identityPayloadHash(
  payload: Record<string, unknown>,
): string {
  const effective: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(payload)) {
    if (ENVELOPE_KEYS.has(k.toLowerCase())) continue;
    effective[k] = v;
  }
  const canonical = stableJson(effective, new Set()) ?? '{}';
  return createHash('sha256').update(canonical).digest('hex');
}

function identitySignatureWithSecret(
  secret: string,
  identity: BaseIdentity,
  organizeId: string,
  timestamp: string,
  binding: IdentitySigBinding,
): string {
  const parts = [
    IDENTITY_SIG_DOMAIN,
    BASE_TOKEN_TYPE,
    binding.action,
    identity.userCode,
    identity.userName,
    organizeId,
    timestamp,
    binding.nonce,
    binding.payloadHash,
  ];
  const canonical = parts.map((part) => `${part.length}:${part}`).join('|');
  return createHmac('sha256', secret).update(canonical).digest('base64url');
}

function identitySignature(
  identity: BaseIdentity,
  organizeId: string,
  timestamp: string,
  binding: IdentitySigBinding,
): string | null {
  // dot-2801: qua identitySigningSecret (env.ts) — mặc định dev
  // không ký; dot-2822: secret <32 không ký mọi môi trường.
  // dot-2890: signer chỉ ký secret HIỆN TẠI, không bao giờ ký
  // PREVIOUS — PREVIOUS chỉ phía verify trong cửa sổ rotation.
  const secret = identitySigningSecret();
  if (!secret) return null;
  return identitySignatureWithSecret(
    secret,
    identity,
    organizeId,
    timestamp,
    binding,
  );
}

/**
 * dot-2801 (X-09): cửa sổ tươi của Timestamp envelope khi verify —
 * chữ ký ràng timestamp nhưng verify cũ không kiểm tuổi nên chụp
 * được envelope là replay vô hạn cùng svc token. ±5 phút đủ lệch
 * đồng hồ BFF/backend cùng mạng nội bộ; backend khi bật verify
 * phải áp cùng cửa sổ (residual production).
 */
export const IDENTITY_SIG_MAX_SKEW_MS = 5 * 60 * 1000;

/** Timestamp envelope là giờ tường Asia/Ho_Chi_Minh (formatBaseTimestamp). */
function identityTimestampMs(timestamp: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})$/.exec(timestamp);
  if (!m) return null;
  const [, y, mo, d, h, mi, s] = m.map(Number);
  const ms = Date.UTC(y, mo - 1, d, h - 7, mi, s);
  // Ngày tràn (vd 2026-02-31) Date.UTC tự cuộn — đối chiếu ngược
  // để timestamp hỏng không lọt cửa sổ bằng ngày đã cuộn.
  const back = new Date(ms + 7 * 60 * 60 * 1000);
  if (
    back.getUTCFullYear() !== y ||
    back.getUTCMonth() !== mo - 1 ||
    back.getUTCDate() !== d ||
    back.getUTCHours() !== h ||
    back.getUTCMinutes() !== mi ||
    back.getUTCSeconds() !== s
  ) {
    return null;
  }
  return ms;
}

/**
 * Verify chữ ký identity envelope v2 (hợp đồng cho backend/test):
 * binding bắt buộc — thiếu/sai định dạng nonce/hash/action là
 * fail-closed, không lùi về verify v1 chỉ identity+timestamp.
 */
export function verifyIdentitySignature(
  identity: BaseIdentity,
  organizeId: string,
  timestamp: string,
  signature: string | undefined | null,
  binding: IdentitySigBinding,
): boolean {
  if (!signature) return false;
  if (
    !binding ||
    typeof binding.action !== 'string' ||
    !IDENTITY_NONCE_RE.test(binding.nonce ?? '') ||
    !IDENTITY_PAYLOAD_HASH_RE.test(binding.payloadHash ?? '')
  ) {
    return false;
  }
  const tsMs = identityTimestampMs(timestamp);
  if (tsMs === null || Math.abs(Date.now() - tsMs) > IDENTITY_SIG_MAX_SKEW_MS) {
    return false;
  }
  // dot-2890: verify chấp nhận secret hiện tại + PREVIOUS hợp lệ
  // trong cửa sổ rotation; PREVIOUS hỏng là lỗi cấu hình
  // (identityVerificationSecrets null) fail-closed. So sánh hằng
  // thời gian với từng ứng viên, không dừng sớm theo vị trí khớp
  // để không lộ secret nào đã ký qua timing.
  const secrets = identityVerificationSecrets();
  if (!secrets) return false;
  const a = Buffer.from(signature);
  let matched = false;
  for (const secret of secrets) {
    const expected = identitySignatureWithSecret(
      secret,
      identity,
      organizeId,
      timestamp,
      binding,
    );
    const b = Buffer.from(expected);
    if (a.length === b.length && timingSafeEqual(a, b)) matched = true;
  }
  return matched;
}

/**
 * dot-2813 (X-09): cắt identitySig client mọi hoa-thường/cấp lồng
 * (dot-2822: cắt thêm identityNonce client tự khai cùng cách)
 * tại nguồn envelope (dot-2807 đặt ở session-identity-guard cho
 * dispatch /api/base; đường callBase trực tiếp doi-mat-khau/
 * visit-num qua mặt nên chuyển xuống đây, guard re-export). Backend
 * .NET bind JSON không phân biệt hoa-thường nên khóa trùng cạnh
 * identitySig thật của BFF là mơ hồ; chưa cấu hình secret thì gỡ
 * hẳn thay vì giữ chữ ký giả (dot-2792).
 */
const MAX_STRIP_DEPTH = 64;

function stripIdentitySigValue(value: unknown, depth: number): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => stripIdentitySigValue(item, depth + 1));
  }
  if (value && typeof value === 'object') {
    if (depth > MAX_STRIP_DEPTH) return {};
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const lk = k.toLowerCase();
      if (lk === 'identitysig' || lk === 'identitynonce') continue;
      out[k] = stripIdentitySigValue(v, depth + 1);
    }
    return out;
  }
  return value;
}

export function stripClientIdentitySignature<T extends Record<string, unknown>>(
  payload: T,
): T {
  return stripIdentitySigValue(payload, 0) as T;
}

/**
 * Payload trước, envelope + identity sau: client không ghi đè được.
 * dot-2822: action đích vào ràng buộc chữ ký (callBase truyền action
 * thật; caller trực tiếp không truyền thì ràng chuỗi rỗng và verify
 * phải khai đúng như vậy), nonce mới mỗi envelope — retry token
 * invalid dựng envelope mới nên dedupe nonce phía backend không
 * chặn retry hợp lệ. Chưa có secret mạnh thì không sig lẫn nonce.
 */
export function buildBaseEnvelope(
  payload: Record<string, unknown>,
  token: string,
  identity: BaseIdentity,
  organizeId: string,
  now = new Date(),
  action = '',
): Record<string, unknown> {
  const timestamp = formatBaseTimestamp(now);
  const rest = stripClientIdentitySignature(payload);
  const nonce = randomBytes(16).toString('base64url');
  const identitySig = identitySignature(identity, organizeId, timestamp, {
    action,
    nonce,
    payloadHash: identityPayloadHash(rest),
  });
  return {
    ...rest,
    OrganizeId: organizeId,
    Token: token,
    TokenType: BASE_TOKEN_TYPE,
    Timestamp: timestamp,
    userCode: identity.userCode,
    userName: identity.userName,
    ...(identitySig ? { identityNonce: nonce, identitySig } : {}),
  };
}

/**
 * dot-2897 (review159 X-04/X-09): ký Auth/GetToken — residual
 * unsigned cuối của họ cấp token sau dot-2890. Trước đây chỉ
 * credential dịch vụ (Account + Password md5) là đủ xin svc
 * token: rò credential (log/env/backup) là giả được BFF từ
 * bất kỳ host nào tới được 5333. Nay body thêm bffNonce +
 * bffSig HMAC-SHA256 domain riêng ràng TokenType + Account +
 * Timestamp ICT (±5 phút phía verify) + nonce 128-bit
 * (backend dedupe Redis như identitySig) + SHA-256 của
 * Password md5 (sig không transplant sang credential khác;
 * password thô/md5 không vào canonical). Signer chỉ ký secret
 * hiện tại, verifier chấp nhận hiện tại + PREVIOUS trong cửa
 * sổ rotation dot-2890. Chưa đặt secret mạnh ngoài production
 * thì body staged đúng 4 khóa như cũ (backend chưa đặt secret
 * cũng staged; production caller chặn trước — getBaseToken/
 * getHospToken tự kiểm productionIdentitySecretError).
 * Backend verify trước CheckPwd khi BFF_SESSION_SECRET đặt
 * phía 5333: cổng rollout cùng identitySig Base — bật env khi
 * web-base-web/web-sett chưa ký thì chúng nhận
 * IDENTITY_SIG_INVALID ngay ở GetToken (registry ghi rõ).
 */
const GET_TOKEN_SIG_DOMAIN = 'ohis-next-gettoken:base-hosp:v1';

export interface GetTokenBody {
  Account: string;
  Password: string;
  TokenType: string;
  Timestamp: string;
  bffNonce?: string;
  bffSig?: string;
}

function getTokenSignatureWithSecret(
  secret: string,
  account: string,
  passwordMd5: string,
  tokenType: string,
  timestamp: string,
  nonce: string,
): string {
  const parts = [
    GET_TOKEN_SIG_DOMAIN,
    tokenType,
    account,
    timestamp,
    nonce,
    createHash('sha256').update(passwordMd5).digest('hex'),
  ];
  const canonical = parts.map((part) => `${part.length}:${part}`).join('|');
  return createHmac('sha256', secret).update(canonical).digest('base64url');
}

/** Body GetToken; ký khi có secret mạnh, staged 4 khóa khi chưa. */
export function buildGetTokenBody(
  account: string,
  passwordMd5: string,
  tokenType: string,
  now: Date = new Date(),
): GetTokenBody {
  const timestamp = formatBaseTimestamp(now);
  const body: GetTokenBody = {
    Account: account,
    Password: passwordMd5,
    TokenType: tokenType,
    Timestamp: timestamp,
  };
  const secret = identitySigningSecret();
  if (!secret) return body;
  const nonce = randomBytes(16).toString('base64url');
  body.bffNonce = nonce;
  body.bffSig = getTokenSignatureWithSecret(
    secret,
    account,
    passwordMd5,
    tokenType,
    timestamp,
    nonce,
  );
  return body;
}

/**
 * Verify bffSig GetToken (hợp đồng cho backend/test): đúng tập
 * khóa, TokenType base.api, cửa sổ ±5 phút, chữ ký hằng thời
 * gian với hiện tại + PREVIOUS. Mọi sai lệch fail-closed.
 */
export function verifyGetTokenSignature(body: unknown, nowMs: number = Date.now()): boolean {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return false;
  if (!Number.isFinite(nowMs)) return false;
  const obj = body as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  const expectedKeys = ['Account', 'Password', 'Timestamp', 'TokenType', 'bffNonce', 'bffSig'];
  if (keys.length !== expectedKeys.length || keys.some((k, i) => k !== expectedKeys[i])) {
    return false;
  }
  const { Account, Password, TokenType, Timestamp, bffNonce, bffSig } = obj;
  if (
    typeof Account !== 'string' ||
    !Account ||
    Account !== Account.trim() ||
    Account.length > 128 ||
    typeof Password !== 'string' ||
    !Password ||
    Password.length > 128 ||
    TokenType !== BASE_TOKEN_TYPE ||
    typeof Timestamp !== 'string' ||
    typeof bffNonce !== 'string' ||
    !IDENTITY_NONCE_RE.test(bffNonce) ||
    typeof bffSig !== 'string' ||
    !/^[A-Za-z0-9_-]{43}$/.test(bffSig)
  ) {
    return false;
  }
  const tsMs = identityTimestampMs(Timestamp);
  if (tsMs === null || Math.abs(nowMs - tsMs) > IDENTITY_SIG_MAX_SKEW_MS) return false;
  const secrets = identityVerificationSecrets();
  if (!secrets) return false;
  const a = Buffer.from(bffSig);
  let matched = false;
  for (const secret of secrets) {
    const expected = getTokenSignatureWithSecret(
      secret,
      Account,
      Password,
      TokenType,
      Timestamp,
      bffNonce,
    );
    const b = Buffer.from(expected);
    if (a.length === b.length && timingSafeEqual(a, b)) matched = true;
  }
  return matched;
}

// dot-2379 (partial-fix331, verify376): export record lỏng
// BaseRowSchema + type BaseRow đã gỡ hẳn — sau dot-2373, 52/52
// action 'row' typed qua baseRowSchemaForAction và action ngoài
// bảng fail-closed z.never(), export không còn caller production
// nào (chỉ test dot-2125/dot-2373 từng import). Giữ lại là đường
// lùi lặng cho caller mới import record lỏng.

// dot-2182 (partial-fix135, verify175): bỏ lọc lặng/fallback/
// Math.max của dot-2076/2112/2114, fail-closed theo spec trực
// tiếp HOSP.API BaseController (BFF base-bff dispatch đã catch ->
// 502 lỗi tường minh, parseBaseEnvelope ném BAD_SCHEMA):
// - Nhánh object chỉ từ Paged()/EmptyPaged(): luôn đủ
//   {rows,total,page,records}; pagination từ Page() (page nguyên
//   >= 1, rows/trang 1..500), records = tổng bản ghi do query
//   phân trang gán (RepositoryBase/DmnServiceBase QueryWithPage,
//   FindList), total = Pagination.total tính từ records
//   (records = 0 <=> total = 0), records >= rows.length của trang.
// - Nhánh mảng trần: action 'paged' còn lại trả IList<entity>/
//   List<TreeRow object> nguyên danh sách (GetList/GetTreeGridJson/
//   ItemsData/SysMedicineAuthority) nên records = rows.length,
//   page = 1 là suy ra thật, giữ nguyên. dot-2843 (review152
//   A111/A113): total là tổng số TRANG như Pagination.total của
//   nhánh object (mọi parser client + isConsistentPagedCounts
//   đều hiểu vậy), nguyên danh sách trần là đúng 1 trang (rỗng
//   0 trang như EmptyPaged) — trước đây total = rows.length nên
//   lưới trần >1 dòng (ModuleButton module2: 3 nút thật) tự mâu
//   thuẫn bất biến page < total mà records = rows.length, parser
//   client ném MALFORMED, panel Ủy quyền không mở được.
// - kind 'rows' (BaseRowsSchema dùng chung pagedRows): List<VO/
//   entity/Node> object (dot-2125).
// Trước đây dòng null/số/chuỗi/mảng lồng bị lọc lặng thành thiếu/
// rỗng giả, total/page/records thiếu/hỏng (null/chuỗi/lẻ/âm/1e21/
// Infinity) lùi fallback và records < rows.length, total 0 cạnh
// dòng thật được Math.max nâng thành tổng/trang giả. Lệch spec ->
// schema fail; [] thật, rỗng 0/0 và trang vượt cuối (rows rỗng,
// records > 0) giữ nguyên.
const pageCount = z
  .number()
  .refine((v) => Number.isSafeInteger(v) && v >= 0, 'tổng số bản ghi không hợp lệ');
const pageNumber = z
  .number()
  .refine((v) => Number.isSafeInteger(v) && v >= 1, 'số trang không hợp lệ');

const pagedRows = z.array(z.unknown()).transform((rows, ctx) => {
  if (!rows.every((r) => !!r && typeof r === 'object' && !Array.isArray(r))) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'máy chủ trả dòng dữ liệu không hợp lệ',
    });
    return z.NEVER;
  }
  return rows as Record<string, unknown>[];
});

// dot-2424: builder dùng chung cho BasePagedSchema (dòng record
// lỏng) và schema 'paged' typed theo action (bảng
// BASE_TYPED_PAGED_ROW_SCHEMAS ở dưới) — cùng bất biến
// {rows,total,page,records}/mảng trần của dot-2182, chỉ khác spec
// từng dòng.
function makeBasePagedSchema(
  rowsSchema: z.ZodType<Record<string, unknown>[], z.ZodTypeDef, unknown>,
) {
  return z
    .union([
      z
        .object({
          rows: rowsSchema,
          total: pageCount,
          page: pageNumber,
          records: pageCount,
        })
        .passthrough(),
      rowsSchema,
    ])
    .transform((v, ctx) => {
      if (Array.isArray(v)) {
        // dot-2843: total = số trang (1 cho nguyên danh sách trần,
        // 0 khi rỗng), records = số bản ghi — cùng ngữ nghĩa
        // Paged()/EmptyPaged() để bất biến dot-2533 tự nhất quán.
        return { rows: v, total: v.length === 0 ? 0 : 1, page: 1, records: v.length };
      }
      // dot-2533 (review78 X-12): thêm bound total/page/slice của
      // Pagination.total + Page() cap 500 (lib/pagination dùng
      // chung client) — total giả >records/<ceil(records/500),
      // slice >500, dòng ở trang vượt cuối, trang trong total mà
      // rỗng đều fail-closed thay vì hiển thị tổng trang bịa.
      if (!isConsistentPagedCounts(v.rows.length, v.total, v.page, v.records)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'máy chủ trả tổng số bản ghi không hợp lệ',
        });
        return z.NEVER;
      }
      return { rows: v.rows, total: v.total, page: v.page, records: v.records };
    });
}

export const BasePagedSchema = makeBasePagedSchema(pagedRows);
export type BasePaged = z.infer<typeof BasePagedSchema>;

// dot-2114/dot-2182: kind 'rows' tái dùng pagedRows — dòng gốc là
// entity object (List<VO> Base.API); dòng rác/data không phải mảng
// đều fail-closed, [] thật giữ nguyên.
export const BaseRowsSchema = pagedRows;

// dot-2361 (partial-fix313, verify353): spec trực tiếp HOSP.API
// BaseController — cả 100 action 'ack' (base-actions.ts) đều return
// Ok(string[, extra]) / OkOrFail(string) nên data luôn là object
// {message: string, ...extra} (extra {staffId}/{id}); message ""
// là thành công thật. Union cũ bool/chuỗi/số/record lỏng/null cho
// data true/"x"/123/{} qua schema rồi baseAckError coi là thành
// công giả. Nay fail-closed: thiếu/sai kiểu message -> BAD_SCHEMA
// tường minh; data null vẫn do parseBaseEnvelope trả null và
// baseAckError chặn không xác nhận; extra giữ nguyên passthrough.
/** Kết quả ghi {message, ...extra} — chuẩn hóa {result}. */
export const BaseAckSchema = z
  .object({ message: z.string() })
  .passthrough()
  .transform((result) => ({ result }));
export type BaseAck = z.infer<typeof BaseAckSchema>;

// dot-2362 (partial-fix314, verify354): 3 action kind 'row' duy nhất
// trả anonymous object cố định thay vì entity GetFormJson đa dạng —
// spec trực tiếp HOSP.API BaseController: Staff_GetFormPicture luôn
// {image: string|null} (không chữ ký -> null; có dòng ->
// ImagePrefix+ImageData, "" khi cả hai null), Staff_CheckEamil luôn
// {valid: 0|1}, Consult_InitConsultInfo luôn {orgId, orgName,
// ksCode, ksmc} với orgId = Org(r) đã trim khác rỗng (rỗng backend
// throw), orgName/ksmc string|null, ksCode = P(r) đã trim khác
// rỗng hoặc null. Record lỏng cũ cho {}/{valid:"1"}/{image:123} qua
// như dữ liệu thật; nay typed fail-closed theo action, passthrough
// field lạ như convention portal. 'row' entity còn lại giữ
// BaseRowSchema (residual riêng); data null envelope giữ nguyên.
const nullableStr = z.string().nullable();
const nonBlankStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'chuỗi không được để trống');

// dot-2510 (review71 A079 Home/GetVisitNum): fetchVisitNum gọi
// callBase kind 'any' nên trước đây schema z.unknown trần —
// VisitNumBO lệch spec chi bi normalizeVisitNum chặn o lop sau,
// base-api không typed như các action row/paged/rows. Spec gốc:
// VisitNumBO {List<OutpatientVisitNumVO> OutpatientList,
// List<InpatientVisitNumVO> InpatientList}, VO chi int? num, SQL
// f_split dung 12 thang isnull(num,0) (count >= 0), BO null duy
// nhất là nhanh root (parseBaseEnvelope tra null trước schema).
// Producer Newtonsoft chi serialize một casing: ca Pascal+camel
// cung có (kể cả item {num,Num}) là payload hỏng, không chọn lang
// một bên che bên kia. List ngan hon 12 giữ nguyên để normalize
// đếm 0 như Default.cshtml; field lạ passthrough convention.
const visitNumItemSchema = z
  .object({
    num: z
      .number()
      .int()
      .min(0)
      .max(2147483647)
      .nullable()
      .optional(),
    Num: z.unknown().optional(),
  })
  .passthrough()
  .superRefine((v, ctx) => {
    if (!('num' in v) || 'Num' in v) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'phần tử số lượng người khám phải có đúng một khóa num',
      });
    }
  });
const visitNumListSchema = z.array(visitNumItemSchema).max(12);
export const VisitNumBoSchema = z
  .object({
    OutpatientList: visitNumListSchema.optional(),
    outpatientList: visitNumListSchema.optional(),
    InpatientList: visitNumListSchema.optional(),
    inpatientList: visitNumListSchema.optional(),
  })
  .passthrough()
  .superRefine((v, ctx) => {
    const pairs: Array<[string, string]> = [
      ['OutpatientList', 'outpatientList'],
      ['InpatientList', 'inpatientList'],
    ];
    for (const [pascal, camel] of pairs) {
      const hasPascal = pascal in v;
      const hasCamel = camel in v;
      if (hasPascal === hasCamel) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${pascal} phải có đúng một khóa Pascal/camel`,
        });
      }
    }
  });

// dot-2510: action kind 'any' đã đối chiếu spec đăng ký typed tại
// đây (Home_GetVisitNum không nam base-actions allowlist, route
// riêng /api/visit-num, nên không vào BASE_TYPED_ROW_SCHEMAS khoa
// 52 action row dot-2373). callBase chọn schema nay thay
// z.unknown; action 'any' chưa đăng ký giữ nguyên hanh vi cu.
const BASE_TYPED_ANY_SCHEMAS: Record<
  string,
  z.ZodType<unknown, z.ZodTypeDef, unknown>
> = {
  Home_GetVisitNum: VisitNumBoSchema,
};

// dot-2490 (review 64 slice 2, A211): producer gốc duy nhất là
// FileUpLoad .jpg/.png <=10kb ghi ImagePrefix="data:"+ContentType
// +";base64," + ImageData base64 (cả hai null -> ""), không chữ
// ký -> null. String lỏng cũ cho javascript:/URL ngoài/
// data:text/html/svg/base64 rác qua như ảnh chữ ký thật tới
// dzqmImage; nay chỉ null/""/data:image/(jpg|jpeg|png);base64,
// <base64 không trắng> fail-closed, passthrough field lạ.
export const StaffFormPictureSchema = z
  .object({
    image: z
      .string()
      .refine(
        (v) =>
          v === '' ||
          // dot-2592 review98 A211: base64 hợp lệ như
          // Convert.ToBase64String gốc (bội 4, đệm đúng vị trí);
          // 'A'/'AB=' không còn qua như ảnh thật.
          // dot-2599 (review100 A211): tail {2,4} cũ cho base64
          // không bội 4/không đệm qua như ảnh thật; tail phải
          // nhóm 4 đầy đủ hoặc đệm canonical.
          /^data:image\/(?:jpe?g|png);base64,(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=|[A-Za-z0-9+/]{4})$/i.test(
            v,
          ),
        'ảnh chữ ký không hợp lệ',
      )
      .nullable(),
  })
  // dot-2599 (review100 A211): strip thay passthrough — API
  // chỉ trả {image}, field lạ (audit/raw) không ra browser.
  .strip();
export const StaffCheckEmailSchema = z
  .object({ valid: z.union([z.literal(0), z.literal(1)]) })
  .passthrough();
export const ConsultInitInfoSchema = z
  .object({
    orgId: nonBlankStr,
    orgName: nullableStr,
    ksCode: nonBlankStr.nullable(),
    ksmc: nullableStr,
  })
  .passthrough();

// dot-2482 (review 61 slice 3, A207): HOSP.API Staff_OutpatientExport
// luôn trả {fileName: yyyyMMddHHmmssfff+"Nhân viên.xls", contentType:
// "application/x-xls", contentBase64: Convert.ToBase64String(bytes)}.
// Kind 'any' cũ cho {}/fileName số/base64 rác qua tới UI atob vỡ/
// tải file giả; nay typed fail-closed, passthrough field lạ.
export const StaffExportFileSchema = z
  .object({
    fileName: nonBlankStr,
    contentType: z.literal('application/x-xls'),
    contentBase64: nonBlankStr.refine(
      (v) => /^[A-Za-z0-9+/]+={0,2}$/.test(v) && v.length % 4 === 0,
      'nội dung tập tin Excel không hợp lệ',
    ),
  })
  .passthrough();

// dot-2363 (partial-fix315, verify355): nhóm đồng nhất tiếp theo
// trong 49 'row' entity còn lỏng — 7 GetFormJson từ điển PK int
// cùng khuôn (BaseController.Catalog.cs: SysNation/SysNationality
// GetForm, SysMedicineUsage GetMedicineUsageEntity, còn lại
// FindEntity(KeyInt); không thấy/không khóa -> data null giữ
// nguyên). Entity Domain/Entity: PK int, code+name string, field
// phụ string (py; Usage thêm yplx, Classification thêm bz,
// StorageIOMode crkbz thay py, Unit không py), CreatorCode/
// LastModifierCode/zt string, CreateTime DateTime (Newtonsoft
// "yyyy-MM-dd HH:mm:ss", ApiControllerBase.CreateResponse không
// bỏ null nên mọi property luôn có mặt), LastModifyTime
// DateTime?, px int?. String C# nhận null/trắng thật
// (nullability cột chưa chứng minh, mẫu catalog dot-2235) nên chỉ
// chặn sai kiểu/thiếu field, riêng CreateTime non-nullable là
// chuỗi không trắng. Record lỏng cũ cho {}/{mzId:"1"}/{zt:1} qua
// như bản ghi thật để form sửa mở trên dữ liệu giả; nay typed
// fail-closed theo action, passthrough field lạ. 'row' entity
// còn lại (42) giữ BaseRowSchema — residual riêng từng nhóm.
const entityInt = z.number().int().min(-2147483648).max(2147483647);

function intPkDictSchema(pk: string, code: string, name: string, extra: string[]) {
  const shape: Record<string, z.ZodTypeAny> = {
    [pk]: entityInt,
    [code]: nullableStr,
    [name]: nullableStr,
    CreatorCode: nullableStr,
    CreateTime: nonBlankStr,
    LastModifyTime: nullableStr,
    LastModifierCode: nullableStr,
    zt: nullableStr,
    px: entityInt.nullable(),
  };
  for (const field of extra) shape[field] = nullableStr;
  return z.object(shape).passthrough();
}

export const SysNationFormSchema = intPkDictSchema('mzId', 'mzCode', 'mzmc', ['py']);
export const SysNationalityFormSchema = intPkDictSchema('gjId', 'gjCode', 'gjmc', ['py']);
export const SysMedicineUsageFormSchema = intPkDictSchema('yfId', 'yfCode', 'yfmc', [
  'py',
  'yplx',
]);
export const SysMedicineFormulationFormSchema = intPkDictSchema('jxId', 'jxCode', 'jxmc', [
  'py',
]);

// dot-2489 (review 64 slice 1, A297 CorrelationUsage): cây cách
// dùng liên quan trả List<Node> mảng trần (HOSP.API
// SysMedicineFormulation_GetDosageTree: Node(yfId.ToString(),
// yfmc, yfCode, null, checkstate = số lần yfCode trong csv liên
// hệ, chỉ cách dùng zt="1") — id chuỗi số không trắng, text/value
// string|null (cột yfmc/yfCode), parentId null, isexpand/complete/
// showcheck true, hasChildren false, img/Ex1/Code/Ex3 null (Node
// mặc định). Record lỏng cũ cho [{}]/{checkstate:"0"} qua BFF như
// cây thật, chỉ parser client chặn; nay typed fail-closed theo
// action, passthrough field lạ, [] thật giữ nguyên.
export const SysMedicineFormulationDosageTreeNodeSchema = z
  .object({
    id: nonBlankStr,
    text: nullableStr,
    value: nullableStr,
    parentId: z.null(),
    isexpand: z.literal(true),
    complete: z.literal(true),
    showcheck: z.literal(true),
    checkstate: z.number().int().min(0).max(2147483647),
    hasChildren: z.literal(false),
    img: z.null(),
    Ex1: z.null(),
    Code: z.null(),
    Ex3: z.null(),
  })
  .passthrough();
// dot-2512 (review71 A111/A117): checkbox tổ chức ủy quyền trả
// List<Node> mảng trần (HOSP.API Organize_GetAuthOrganizeList:
// Node(item.Id, item.Name, item.Code, null, checkstate = Count
// đã ủy quyền) cả hai nhánh appid/authType+keyValue — id chuỗi
// không trắng, text/value string|null (cột Name/Code), parentId
// null, isexpand/complete/showcheck true, hasChildren false,
// img/Ex1/Code/Ex3 null (Node mặc định). Record lỏng cũ cho
// [{}]/{checkstate:"1"} qua BFF như danh sách unchecked thật
// rồi lưu thu hồi ủy quyền; nay typed fail-closed theo action,
// passthrough field lạ, [] thật giữ nguyên.
export const OrganizeAuthNodeSchema = z
  .object({
    id: nonBlankStr,
    text: nullableStr,
    value: nullableStr,
    parentId: z.null(),
    isexpand: z.literal(true),
    complete: z.literal(true),
    showcheck: z.literal(true),
    checkstate: z.number().int().min(0).max(2147483647),
    hasChildren: z.literal(false),
    img: z.null(),
    Ex1: z.null(),
    Code: z.null(),
    Ex3: z.null(),
  })
  .passthrough();
export const SysMedicineUnitFormSchema = intPkDictSchema('ypdwId', 'ypdwCode', 'ypdwmc', []);
export const SysMedicineClassificationFormSchema = intPkDictSchema(
  'ypflId',
  'ypflCode',
  'ypflmc',
  ['py', 'bz'],
);
export const SysMedicineStorageIOModeFormSchema = intPkDictSchema(
  'crkfsId',
  'crkfsCode',
  'crkfsmc',
  ['crkbz'],
);

// dot-2364 (partial-fix316, verify356): nhóm đồng nhất tiếp theo
// trong 42 'row' entity còn lỏng — 6 GetFormJson Rehab/Product
// (BaseController.RehabProduct.cs): RehabChargeClassification repo
// FirstOrDefault(OrganizeId==Org && sfflId==key), RehabChargeItem
// RehabilitationDmnService SQL kf_sfxm.* + sfflName,
// RehabChargeItemComparison SQL đúng 8 cột LEFT JOIN, ProductType/
// ProductUnit/ProductCrkfs FindEntity(Id==key); không thấy ->
// data null giữ nguyên. Entity/VO Domain: PK string không trắng
// (query equality theo khóa), OrganizeId Rehab không trắng (Org(r)
// throw khi trắng), string còn lại null/trắng thật (dw/remark/
// parentId/py null thật — probe DB read-only; mẫu dot-2235),
// CreatorCode/LastModifierCode/zt string, CreateTime DateTime
// non-nullable chuỗi không trắng (Newtonsoft không bỏ null nên mọi
// property luôn có mặt), LastModifyTime DateTime?, px/duration/
// xtsfxm_duration int?, CollectionMethod int, dj decimal? hữu hạn,
// cột join Comparison null thật khi không khớp. Record lỏng cũ cho
// {}/{sfflId:1}/{zt:1} qua như bản ghi thật; nay typed fail-closed
// theo action, passthrough field lạ. 'row' entity còn lại (36) giữ
// BaseRowSchema — residual riêng từng nhóm.
const auditShape = {
  CreatorCode: nullableStr,
  CreateTime: nonBlankStr,
  LastModifyTime: nullableStr,
  LastModifierCode: nullableStr,
  zt: nullableStr,
};

export const RehabChargeClassificationFormSchema = z
  .object({
    sfflId: nonBlankStr,
    OrganizeId: nonBlankStr,
    Code: nullableStr,
    Name: nullableStr,
    py: nullableStr,
    ...auditShape,
    px: entityInt.nullable(),
  })
  .passthrough();

export const RehabChargeItemFormSchema = z
  .object({
    sfxmId: nonBlankStr,
    OrganizeId: nonBlankStr,
    dw: nullableStr,
    CollectionMethod: entityInt,
    Code: nullableStr,
    Name: nullableStr,
    sfflCode: nullableStr,
    py: nullableStr,
    duration: entityInt.nullable(),
    ...auditShape,
    px: entityInt.nullable(),
    sfflName: nullableStr,
  })
  .passthrough();

export const RehabChargeItemComparisonFormSchema = z
  .object({
    OrganizeId: nonBlankStr,
    sfxmdzId: nonBlankStr,
    kfsfxmName: nullableStr,
    kfsfxmCode: nullableStr,
    xtsfxmName: nullableStr,
    xtsfxmCode: nullableStr,
    xtsfxm_duration: entityInt.nullable(),
    dj: z.number().finite().nullable(),
  })
  .passthrough();

// dot-2464 (review 56, A185/A182): lưới đối chiếu trả
// List<RehabChargeItemComparisonVO> mảng trần nhưng SQL list
// KHÔNG select OrganizeId/zt (chỉ 7 cột + join tên/đơn giá/
// thời lượng) nên OrganizeId=null thật — spec lưới riêng
// OrganizeId nullable, còn lại như form 'row' dot-2364; record
// lỏng cũ cho [{}]/{sfxmdzId:1} qua như lưới thật. Lookup HIS
// GetHisBindSelect trả List<SysChargeItemVO> (Rehabilitation):
// 6 string nullable + dj decimal non-nullable hữu hạn +
// duration int?; cột SQL thừa yzlx/px không thuộc VO nên không
// serialize. Lookup phục hồi GetRehabBindSelect =
// GetRehabChargeItemList List<RehabChargeItemVO>.
// dot-2596 (review99 A183): floating selector gốc
// (RehabChargeItemComparison/Form.cshtml) chỉ hiện/chọn
// Code/Name/py, nhưng đăng ký thẳng RehabChargeItemFormSchema
// passthrough đưa cả OrganizeId/audit CreatorCode/zt/sfxmId
// ra browser và Code/Name nullable cho dòng chọn không điền
// được 2 field required của form đối chiếu. Nay validate đủ
// entity ở server (dòng hỏng vẫn 502) rồi project đúng 3 cột
// selector, Code/Name không trắng; [] seed rỗng giữ nguyên.
export const RehabChargeItemComparisonListRowSchema =
  RehabChargeItemComparisonFormSchema.extend({
    OrganizeId: nullableStr,
  });

export const RehabBindSelectRowSchema: z.ZodType<
  Record<string, unknown>,
  z.ZodTypeDef,
  unknown
> = RehabChargeItemFormSchema.extend({
  Code: nonBlankStr,
  Name: nonBlankStr,
}).transform((row) => ({ Code: row.Code, Name: row.Name, py: row.py }));

export const RehabHisBindSelectRowSchema = z
  .object({
    sfxmCode: nullableStr,
    sfxmmc: nullableStr,
    py: nullableStr,
    sfdlCode: nullableStr,
    sfdlmc: nullableStr,
    dw: nullableStr,
    dj: z.number().finite(),
    duration: entityInt.nullable(),
  })
  .passthrough();

// dot-2467 (review 57 slice 1, Project A153/A154/A155/A157/
// A423/A424/A425): 5 action đọc 'rows' chưa typed — record lỏng
// cũ cho [{}] qua như cây/chi tiết/ứng viên thật. Spec theo
// HOSP.API Project_* + VO gốc: TreeViewdata Node(id=value=kmdm,
// text="kmdm_kmmc", parentId=sjkmdm, Ex1 "p" gốc parentId null /
// "c" con); GetMlByKmdm List<ProjectZbVO> (id/xmlx/gmlbz/zt
// int?, sl decimal?, còn lại string nullable — Organizeld/
// LastModierCode lệch tên cột SQL nên null thật); GetProjectMx
// List<ProjectMxVO> cùng khuôn; GetXmandYp List<XmandYp>
// (sfxmid int non-nullable = sfxmId/ypId, sfxmcode/sfxmmc
// string nullable); GetSjdm [{Id=kmdm, Name=kmmc}] string
// nullable. Passthrough field lạ, [] thật giữ nguyên.
// dot-2505 (review 69 slice 2, A153/A154/A155): Node() gốc đóng
// complete/showcheck=true, checkstate=0, img/Code/Ex3=null,
// isexpand p=true/c=false, hasChildren c=false, text đúng
// "kmdm_kmmc" — hằng số lệch là dòng hỏng; Zb kmmc/kmdm + Root
// Id/Name không trắng (insertMl/getsjdm gốc, dòng null tên/mã
// không chọn/sửa được), số Zb nullable giữ nguyên legacy.
export const ProjectTreeNodeSchema = z
  .object({
    id: nonBlankStr,
    text: nonBlankStr,
    value: nonBlankStr,
    parentId: nullableStr,
    isexpand: z.boolean(),
    complete: z.literal(true),
    showcheck: z.literal(true),
    checkstate: z.literal(0),
    hasChildren: z.boolean(),
    img: z.null(),
    Ex1: z.enum(['p', 'c']),
    Code: z.null(),
    Ex3: z.null(),
  })
  .passthrough()
  .refine((row) => row.id === row.value, {
    message: 'nút cây dự án lệch id/value',
  })
  .refine(
    (row) =>
      row.text.startsWith(`${row.id}_`) &&
      row.text.slice(row.id.length + 1).trim() !== '',
    { message: 'nút cây dự án lệch text kmdm_kmmc' },
  )
  .refine(
    (row) =>
      row.Ex1 === 'p'
        ? (!row.parentId || row.parentId.trim() === '') && row.isexpand
        : !!row.parentId &&
          row.parentId.trim() !== '' &&
          !row.isexpand &&
          !row.hasChildren,
    { message: 'nút cây dự án lệch Ex1/parentId' },
  );

export const ProjectZbRowSchema = z
  .object({
    id: entityInt.nullable(),
    kmmc: nonBlankStr,
    kmdm: nonBlankStr,
    sjkmdm: nullableStr,
    xmlx: entityInt.nullable(),
    gmlbz: entityInt.nullable(),
    sl: z.number().finite().nullable(),
    CreateTime: nullableStr,
    CreatorCode: nullableStr,
    LastModifyTime: nullableStr,
    LastModierCode: nullableStr,
    Organizeld: nullableStr,
    zt: entityInt.nullable(),
  })
  .passthrough();

export const ProjectMxRowSchema = z
  .object({
    id: entityInt.nullable(),
    kmdm: nullableStr,
    xmdm: nullableStr,
    CreateTime: nullableStr,
    CreatorCode: nullableStr,
    LastModifyTime: nullableStr,
    LastModierCode: nullableStr,
    Organizeld: nullableStr,
    zt: entityInt.nullable(),
  })
  .passthrough();

export const ProjectCandidateRowSchema = z
  .object({
    sfxmid: entityInt,
    sfxmcode: nullableStr,
    sfxmmc: nullableStr,
  })
  .passthrough();

export const ProjectRootRowSchema = z
  .object({
    Id: nonBlankStr,
    Name: nonBlankStr,
  })
  .passthrough();

export const ProductTypeFormSchema = z
  .object({
    Id: nonBlankStr,
    parentId: nullableStr,
    name: nullableStr,
    remark: nullableStr,
    px: entityInt.nullable(),
    ...auditShape,
  })
  .passthrough();

// dot-2448 (review 48, A417): lưới loại sản phẩm trả TreeRow
// (BaseController.cs: entity WzTypeEntity + id/parentId/isLeaf/
// expanded/hasChildren, id = Id, isLeaf = !hasChildren) mảng trần
// — record lỏng cũ cho [{}]/{isLeaf:"true"} qua như dòng cây thật
// rồi UI dựng cây sai lặng lẽ; nay typed fail-closed, passthrough
// field lạ, [] thật giữ nguyên.
export const ProductTypeGridRowSchema = ProductTypeFormSchema.extend({
  id: nonBlankStr,
  isLeaf: z.boolean(),
  expanded: z.boolean(),
  hasChildren: z.boolean(),
}).refine((row) => row.id === row.Id, {
  message: 'dòng cây loại sản phẩm lệch id/Id',
});

// dot-2448 (review 48, A418): select Cấp trên trả Node(Id, name,
// Id, parentId) từ IQueryable(zt="1") — cùng spec Node cây
// dot-2429/2446, id/value đều là Id nên ép khớp; record lỏng cũ
// cho {}/{checkstate:"0"} qua như options thật rồi UI lặng lẽ bỏ
// dòng thành select rỗng giả.
export const ProductTypeTreeNodeSchema = z
  .object({
    id: nonBlankStr,
    text: nullableStr,
    value: nullableStr,
    parentId: nullableStr,
    isexpand: z.boolean(),
    complete: z.boolean(),
    showcheck: z.boolean(),
    checkstate: z.number().int().min(0).max(2147483647),
    hasChildren: z.boolean(),
    img: nullableStr,
    Ex1: nullableStr,
    Code: nullableStr,
    Ex3: nullableStr,
  })
  .passthrough()
  .refine((row) => row.id === row.value, {
    message: 'nút cây loại sản phẩm lệch id/value',
  });

export const ProductUnitFormSchema = z
  .object({
    Id: nonBlankStr,
    name: nullableStr,
    remark: nullableStr,
    ...auditShape,
  })
  .passthrough();

export const ProductCrkfsFormSchema = z
  .object({
    Id: nonBlankStr,
    crkfsmc: nullableStr,
    crkbz: nullableStr,
    ...auditShape,
  })
  .passthrough();

// dot-2365 (partial-fix317, verify357): nhóm đồng nhất tiếp theo
// trong 36 'row' entity còn lỏng — 4 action còn lại của
// BaseController.Catalog.cs: SysTCMSyndrome/SysDiagnosis
// FindEntity(KeyInt(r)), SysGlobalConfig GetForm(Key(r)) =
// FindEntity(Id), SysDiagnosis_SurgeryUpGetGridJson FindEntity(id)
// khi có khóa; không thấy/không khóa -> data null giữ nguyên.
// FindEntity (RepositoryBase:61) chỉ query PK, không lọc OrganizeId
// nên OrganizeId TCM/Diagnosis giữ nullable bảo thủ ('*'/legacy).
// Entity Domain: PK int (zhId/zdId/id), Id GlobalConfig string không
// trắng (P(r) trim, bỏ khóa trắng, query equality), string còn lại
// null/trắng thật (xt_zd icd10fjm/wb/gjybdm/zdCode_yb/mxb null thật
// — probe DB read-only; mẫu dot-2235), CreatorCode/LastModifierCode/
// zt string, CreateTime DateTime non-nullable chuỗi không trắng
// (Newtonsoft không bỏ null nên mọi property luôn có mặt),
// LastModifyTime DateTime?, px int?; Surgery ssjb int + zt bool
// non-nullable (cột DB nullable -> default 0/false), không field
// audit. Record lỏng cũ cho {}/{zhId:"7"}/{zt:"1"} qua như bản ghi
// thật; nay typed fail-closed theo action, passthrough field lạ.
// 'row' entity còn lại (32) giữ BaseRowSchema — residual từng nhóm.
export const SysTCMSyndromeFormSchema = z
  .object({
    zhId: entityInt,
    OrganizeId: nullableStr,
    zhCode: nullableStr,
    zhmc: nullableStr,
    py: nullableStr,
    wb: nullableStr,
    ...auditShape,
    px: entityInt.nullable(),
  })
  .passthrough();

// dot-2502 (review 68 slice 2, A490): lưới GetGridJson lọc SQL
// OrganizeId='*' hoặc org phiên nên OrganizeId dòng lưới không
// null/rỗng, zhId identity dương — chặt đúng runtime; form
// FindEntity không lọc org giữ OrganizeId nullable ở trên.
// Legacy zhmc/zhCode/py/wb/zt/px/audit-code null vẫn qua
// (không chặt hơn runtime thật), passthrough field lạ.
export const SysTCMSyndromeGridRowSchema = SysTCMSyndromeFormSchema.extend({
  zhId: entityInt.positive(),
  OrganizeId: nonBlankStr,
});

export const SysGlobalConfigFormSchema = z
  .object({
    Id: nonBlankStr,
    Name: nullableStr,
    Code: nullableStr,
    Value: nullableStr,
    Memo: nullableStr,
    ...auditShape,
    px: entityInt.nullable(),
  })
  .passthrough();

export const SysDiagnosisFormSchema = z
  .object({
    zdId: entityInt,
    OrganizeId: nullableStr,
    zdCode: nullableStr,
    zdmc: nullableStr,
    icd10: nullableStr,
    icd10fjm: nullableStr,
    py: nullableStr,
    wb: nullableStr,
    ...auditShape,
    px: entityInt.nullable(),
    zdlx: nullableStr,
    ybnhlx: nullableStr,
    gjybdm: nullableStr,
    zdCode_yb: nullableStr,
    zdmc_yb: nullableStr,
    mxb: nullableStr,
  })
  .passthrough();

// dot-2509 (review 70 slice 3, A246/A247): SurgeryEntity đúng
// 10 prop (EntityBase không prop audit) nên strict thay
// passthrough — audit/AllowEdit/field lạ trong row là lệch
// runtime thật, fail-closed; id PK identity dương (lưới
// select * xt_ssm, form FindEntity khóa dương). Legacy ssjb 0
// (cột null -> default SqlSugar)/zt false/sslx null vẫn qua,
// không chặt hơn runtime.
export const SurgeryFormSchema = z
  .object({
    id: entityInt.positive(),
    ssm: nullableStr,
    ssmc: nullableStr,
    ssjb: entityInt,
    sslx: nullableStr,
    sslxmc: nullableStr,
    pym: nullableStr,
    zt: z.boolean(),
    ssm_yb: nullableStr,
    ssmc_yb: nullableStr,
  })
  .strict();

// dot-2366 (partial-fix318, verify358): nhóm Ward/Room/Bed trong 32
// 'row' entity còn lỏng (BaseController.Settlement.cs): Ward/
// SysWardRoom FindEntity(KeyInt(r)) — chỉ query PK, không lọc
// OrganizeId nên OrganizeId giữ nullable bảo thủ; SysWardBed
// GetWardBedList(KeyInt, Org(r)).FirstOrDefault() — WHERE
// cw.OrganizeId=@orgId với Org(r) throw khi trắng nên OrganizeId
// không trắng, cwId vắng/<=0 trả giường đầu tiên của Org (giữ
// nguyên), không thấy -> data null. Entity/VO Domain: PK int
// (bqId/bfId/cwId), string còn lại null/trắng thật (xt_bq
// kzr_gh/hsz_gh/kfzlsz_gh/px null 3/3, xt_bf bz/px null 5/5, xt_cw
// cwf/px null 20/20 — probe DB read-only; mẫu dot-2235), CreatorCode/
// LastModifierCode/zt string, CreateTime DateTime non-nullable chuỗi
// không trắng (Newtonsoft không bỏ null nên mọi property luôn có
// mặt), LastModifyTime DateTime?, px int?, Bed sfzy bool? (SQL không
// select nên luôn null ở action này), bqmc/bfNo LEFT JOIN null thật.
// Record lỏng cũ cho {}/{bqId:"1"}/{zt:1} qua như bản ghi thật; nay
// typed fail-closed theo action, passthrough field lạ. 'row' entity
// còn lại (29) giữ BaseRowSchema — residual riêng từng nhóm.
export const WardFormSchema = z
  .object({
    bqId: entityInt,
    bqCode: nullableStr,
    bqmc: nullableStr,
    OrganizeId: nullableStr,
    py: nullableStr,
    ...auditShape,
    px: entityInt.nullable(),
    kzr_gh: nullableStr,
    hsz_gh: nullableStr,
    kfzlsz_gh: nullableStr,
  })
  .passthrough();

// dot-2453 (review 52, A501): Ward_Selectzccx trả List<Getcz>
// (SysWardRepo.Selectzccx: Sys_Staff zt='1' theo zc zrys/hsz/
// zlsz của xz=1/2/3, CASE nhãn chức danh) cho floating selector
// Trưởng khoa/Y tá trưởng/Trưởng KTV PHCN — record lỏng cũ cho
// {}/{gh:5} qua như options thật rồi client ward-head-select
// strict mới chặn; nay typed fail-closed tại BFF, string giữ
// nullable bảo thủ (Name/gh DB có thể null, CASE null khi zc
// lệch), passthrough field lạ, [] thật giữ nguyên.
export const WardHeadRowSchema = z
  .object({
    gh: nullableStr,
    Name: nullableStr,
    zc: nullableStr,
  })
  .passthrough();

// dot-2455 (review 53, A021/A029/A033/A034): lưới đối mã BHYT
// Combination — hệ thống thuốc/vật tư Paged(List<SysMedicineVO>)
// và hạng mục Paged(List<SysChargeItemEntity>) dùng lại spec
// entity form 'row' đã typed dot-2369/2368; đối chiếu danh mục
// Paged(List<SysMedicineMldzxxVO>) đúng 5 string (SQL select
// thêm mldz.id nhưng VO không có property Id, Dapper bỏ qua;
// isdz CASE luôn nhãn Đã/Chưa đối chiếu — enum fail-closed
// dot-2591); lưới BHYT mảng trần top 200 List<G_yb_ypxxVO>
// 31 string / List<G_yb_clxxVO> 13 string + ggxhs double
// non-nullable hữu hạn / List<G_yb_xmxxVO> 11 string
// (SysMedicineDmnService, dataSource 1/2). Newtonsoft không bỏ
// null nên mọi property luôn có mặt, string null/trắng thật
// giữ nguyên. Record lỏng cũ cho [{}]/{ypId:"1"}/{ggxhs:"1"}
// qua như dòng đối mã thật rồi UI hiện cột rỗng giả; nay typed
// fail-closed tại BFF, passthrough field lạ (bgbz SQL thuốc),
// [] thật/paged 0 giữ nguyên. Submit SaveYpYb/SaveYpcl/
// SaveYpxm ghi đối chiếu BHYT ngoài vẫn BLOCKED ở API +
// không allowlist, không mở vòng này.
export const CombinationMldzxxRowSchema = z
  .object({
    code: nullableStr,
    name: nullableStr,
    gg: nullableStr,
    gjybdm: nullableStr,
    // dot-2591 review98 A021: CASE isdz trong GetPaginationListMldzxx
    // luôn đúng 2 nhãn, không null/'1'/'0' — enum fail-closed thay
    // nullableStr cho mọi chuỗi qua thành trạng thái thô trên UI.
    isdz: z.enum(['Đã đối chiếu', 'Chưa đối chiếu']),
  })
  .passthrough();

export const CombinationYbYpxxRowSchema = z
  .object({
    ypdm: nullableStr,
    sjly: nullableStr,
    zcmc: nullableStr,
    spmc: nullableStr,
    zcjx: nullableStr,
    sjjx: nullableStr,
    zcgg: nullableStr,
    sjgg: nullableStr,
    bzcz: nullableStr,
    zxbzsl: nullableStr,
    zxzjdw: nullableStr,
    zxbzdw: nullableStr,
    ypqy: nullableStr,
    shypcyr: nullableStr,
    pzwh: nullableStr,
    ypzwh: nullableStr,
    ypbwm: nullableStr,
    fbzqymc: nullableStr,
    scqy: nullableStr,
    sczt: nullableStr,
    ybypmc: nullableStr,
    ybjyl: nullableStr,
    ybjx: nullableStr,
    bh: nullableStr,
    bz: nullableStr,
    jyl: nullableStr,
    bz1: nullableStr,
    bztssxbs: nullableStr,
    ybzfbz: nullableStr,
    pym: nullableStr,
    ypid: nullableStr,
  })
  .passthrough();

export const CombinationYbClxxRowSchema = z
  .object({
    hcdm: nullableStr,
    yjfl: nullableStr,
    ejfl: nullableStr,
    sjfl: nullableStr,
    ybtym: nullableStr,
    cz: nullableStr,
    tz: nullableStr,
    zcbah: nullableStr,
    djcpmc: nullableStr,
    hcqy: nullableStr,
    ggxhs: z.number().finite(),
    zcbar: nullableStr,
    pym: nullableStr,
    ybxz: nullableStr,
  })
  .passthrough();

export const CombinationYbXmxxRowSchema = z
  .object({
    jscsbm: nullableStr,
    gjxmdm: nullableStr,
    gjxmmc: nullableStr,
    bm: nullableStr,
    xmmc: nullableStr,
    xmnh: nullableStr,
    cwnr: nullableStr,
    jjdw: nullableStr,
    sm: nullableStr,
    ybxz: nullableStr,
    pym: nullableStr,
  })
  .passthrough();

export const SysWardRoomFormSchema = z
  .object({
    bfId: entityInt,
    OrganizeId: nullableStr,
    bfCode: nullableStr,
    bfNo: nullableStr,
    bqCode: nullableStr,
    ksCode: nullableStr,
    bz: nullableStr,
    ...auditShape,
    px: entityInt.nullable(),
  })
  .passthrough();

// dot-2452 (review 52, A494/A495): lưới phòng bệnh trả
// Paged(List<SysWardRoomVO>) — entity form 'row' dot-2366 +
// bqmc/ksmc LEFT JOIN xt_bq/Sys_Department (null thật khi mã
// khu/khoa không khớp) nên typed cả hai, passthrough field lạ.
// Select Khu bệnh (SysWardBed_GetWardBindSelect: Node(bqCode,
// bqmc, bqCode, "0") từ SelectWardList zt="1") + Khoa
// (Department_GetTreeSelectJson: Node(Code, Name, Code,
// parentCode) hoặc Node(Id, Name, Id, ParentId)) — id/value
// cùng mã nên ép khớp; id giữ nullable bảo thủ (bqCode/Code
// entity string có thể null trong DB cũ, không suy non-blank),
// record lỏng cũ cho {}/{checkstate:"0"} qua như options thật
// rồi UI lặng lẽ bỏ dòng thành select rỗng giả.
export const SysWardRoomGridRowSchema = SysWardRoomFormSchema.extend({
  bqmc: nullableStr,
  ksmc: nullableStr,
});

export const WardBindSelectNodeSchema = z
  .object({
    id: nullableStr,
    text: nullableStr,
    value: nullableStr,
    parentId: nullableStr,
    isexpand: z.boolean(),
    complete: z.boolean(),
    showcheck: z.boolean(),
    checkstate: z.number().int().min(0).max(2147483647),
    hasChildren: z.boolean(),
    img: nullableStr,
    Ex1: nullableStr,
    Code: nullableStr,
    Ex3: nullableStr,
  })
  .passthrough()
  .refine((row) => row.id === row.value, {
    message: 'nút chọn khu bệnh lệch id/value',
  });

export const DepartmentTreeSelectNodeSchema = z
  .object({
    id: nullableStr,
    text: nullableStr,
    value: nullableStr,
    parentId: nullableStr,
    isexpand: z.boolean(),
    complete: z.boolean(),
    showcheck: z.boolean(),
    checkstate: z.number().int().min(0).max(2147483647),
    hasChildren: z.boolean(),
    img: nullableStr,
    Ex1: nullableStr,
    Code: nullableStr,
    Ex3: nullableStr,
  })
  .passthrough()
  .refine((row) => row.id === row.value, {
    message: 'nút chọn khoa lệch id/value',
  });

// dot-2471 (review 58 slice 2, A397): select Tổ chức của form
// nhà cung cấp thuốc (Organize_GetChildTreeSelectJson: Node(Id,
// Name, Id, Id==orgId ? null : ParentId) từ
// GetValidListByParentOrg) — id/value cùng Id nên ép khớp; id
// giữ nullable bảo thủ như Node khu bệnh/khoa ở trên, record
// lỏng cũ cho {}/{checkstate:"0"} qua như options thật rồi UI
// lặng lẽ bỏ dòng thành select rỗng giả.
export const OrganizeChildTreeSelectNodeSchema = z
  .object({
    id: nullableStr,
    text: nullableStr,
    value: nullableStr,
    parentId: nullableStr,
    isexpand: z.boolean(),
    complete: z.boolean(),
    showcheck: z.boolean(),
    checkstate: z.number().int().min(0).max(2147483647),
    hasChildren: z.boolean(),
    img: nullableStr,
    Ex1: nullableStr,
    Code: nullableStr,
    Ex3: nullableStr,
  })
  .passthrough()
  .refine((row) => row.id === row.value, {
    message: 'nút chọn tổ chức lệch id/value',
  });

export const SysWardBedFormSchema = z
  .object({
    cwId: entityInt,
    OrganizeId: nonBlankStr,
    cwCode: nullableStr,
    cwmc: nullableStr,
    bqCode: nullableStr,
    jcbz: nullableStr,
    cwf: nullableStr,
    djyyjsf: nullableStr,
    bszlf: nullableStr,
    yymjkqjhf: nullableStr,
    ...auditShape,
    px: entityInt.nullable(),
    bfCode: nullableStr,
    cwlx: nullableStr,
    sfzy: z.boolean().nullable(),
    cwdj: nullableStr,
    bqmc: nullableStr,
    bfNo: nullableStr,
  })
  .passthrough();

// dot-2367 (partial-fix319, verify359): nhóm Pharmacy trong 29
// 'row' entity còn lỏng (BaseController.Pharmacy.cs):
// PharmacyDepartment/PharmacyWindow FindEntity(KeyInt(r)),
// PharmacyDepartment_GetOpenMedicineFormJson FindEntity(Key(r)) với
// Key=P trim bỏ khóa trắng nên Id không trắng; FindEntity chỉ query
// PK, không lọc OrganizeId nên OrganizeId giữ nullable bảo thủ,
// không thấy -> data null. Entity Domain: PK int (yfbmId/yfckId),
// yjbmjb byte non-nullable 0..255 (không siết enum 1/2 của form),
// string còn lại null/trắng thật (xt_yfbm jsfs/px null 4/4,
// xt_yfbm_yp px null 17/17 + LastModifyTime null 10/17, xt_yfck
// yfbmCode/pfyms/kqbz/px null 4/4 — probe DB read-only; mẫu
// dot-2235), CreatorCode/LastModifierCode/zt string, CreateTime
// DateTime non-nullable chuỗi không trắng (Newtonsoft không bỏ null
// nên mọi property luôn có mặt), LastModifyTime DateTime?, px int?.
// Record lỏng cũ cho {}/{yfbmId:"1"}/{zt:1} qua như bản ghi thật;
// nay typed fail-closed theo action, passthrough field lạ. 'row'
// entity còn lại (26) giữ BaseRowSchema — residual riêng từng nhóm.
export const PharmacyDepartmentFormSchema = z
  .object({
    yfbmId: entityInt,
    yfbmCode: nullableStr,
    yfbmmc: nullableStr,
    OrganizeId: nullableStr,
    ksCode: nullableStr,
    ynwbz: nullableStr,
    yjbmjb: z.number().int().min(0).max(255),
    fybz: nullableStr,
    mzzybz: nullableStr,
    jsfs: nullableStr,
    py: nullableStr,
    ...auditShape,
    px: entityInt.nullable(),
  })
  .passthrough();

export const PharmacyDepartmentOpenMedicineFormSchema = z
  .object({
    Id: nonBlankStr,
    yfbmCode: nullableStr,
    dlCode: nullableStr,
    OrganizeId: nullableStr,
    ...auditShape,
    px: entityInt.nullable(),
  })
  .passthrough();

export const PharmacyWindowFormSchema = z
  .object({
    yfckId: entityInt,
    yfckCode: nullableStr,
    yfckmc: nullableStr,
    OrganizeId: nullableStr,
    yfbmCode: nullableStr,
    pfyms: nullableStr,
    kqbz: nullableStr,
    ...auditShape,
    px: entityInt.nullable(),
  })
  .passthrough();

// dot-2424 (review vòng 24, Tier A OpenMedicine A127/A134): 2 đường
// đọc còn lỏng của cụm khoa dược mở — lưới
// PharmacyDepartment_GetOpenMedicineGridJson kind 'paged' trả
// IList<PharmacyDepartmentOpenMedicineRepoVO> mảng trần
// (BaseController.Pharmacy.cs OpenMedicineIndex(Org(r),
// Keyword(r)); Org throw khi trắng + WHERE OrganizeId=@organizeId
// nên OrganizeId dòng không trắng, Id PK GUID không trắng,
// TopOrganizeId VO không có cột SELECT nên null, yfbmCode/dlCode/
// yfbmmc/dlmc string|null, audit + px int? như form dot-2367) và
// options PharmacyWindow_PharmacyDepartmentList kind 'rows' trả
// IList<SysPharmacyDepartmentEntity> cùng spec
// PharmacyDepartmentFormSchema. Record lỏng cũ cho [{}]/{Id:null}/
// {px:1.5} qua như lưới/options thật; nay typed fail-closed theo
// action, passthrough field lạ, [] thật giữ nguyên.
export const PharmacyDepartmentOpenMedicineGridRowSchema = z
  .object({
    Id: nonBlankStr,
    yfbmCode: nullableStr,
    dlCode: nullableStr,
    OrganizeId: nonBlankStr,
    TopOrganizeId: nullableStr,
    yfbmmc: nullableStr,
    dlmc: nullableStr,
    ...auditShape,
    px: entityInt.nullable(),
  })
  .passthrough();

// dot-2429 (review vòng 29, PharmacyWindow): lưới
// PharmacyWindow_GetWindowsInformation kind 'paged' trả
// IList<PharmacyWindowVO> (PharmacyDmnService.GetPagintionList
// SQL xt_yfck WHERE OrganizeId=@OrganizeId + keyword Tên/Mã):
// yfckId int PK, yfckCode/yfckmc string|null, px int?,
// TopOrganizeId VO không có cột SELECT nên null, audit + zt như
// form dot-2367 (CreateTime DateTime non-nullable chuỗi không
// trắng, LastModifyTime DateTime?). Record lỏng cũ cho
// [{}]/{yfckId:"1"}/{zt:1} qua như lưới thật; nay typed
// fail-closed theo action, passthrough field lạ, [] thật giữ
// nguyên.
// dot-2431 fix regression 502 (verify403): auditShape bắt buộc
// key LastModifyTime/LastModifierCode nhưng HOSP.API đang chạy
// (openhis-core) là snapshot trước dot-1666 — VO ở đó không có
// 2 property này và SQL không SELECT chúng, nên payload thật
// vắng mặt hoàn toàn 2 key (repo chính đã bổ sung ở dot-1666
// nhưng backend chưa redeploy) -> mọi dòng thật bị reject, BFF
// 502. Nay riêng lưới này 2 field audit sửa cuối nullable +
// optional: backend redeploy thì string|null có mặt vẫn qua,
// có mặt sai kiểu vẫn fail-closed; field cốt lõi giữ nguyên.
export const PharmacyWindowGridRowSchema = z
  .object({
    yfckId: entityInt,
    yfckCode: nullableStr,
    yfckmc: nullableStr,
    TopOrganizeId: nullableStr,
    CreatorCode: nullableStr,
    CreateTime: nonBlankStr,
    LastModifyTime: nullableStr.optional(),
    LastModifierCode: nullableStr.optional(),
    zt: nullableStr,
    px: entityInt.nullable(),
  })
  .passthrough();

// dot-2430 (review vòng 30, residual review24/dot-2424): options
// cây ChargeCategory_GetTreeSelectJson kind 'rows' dùng chung
// nhiều trang (sfdlCode hạng mục phí/thư viện chung, ParentId
// treeidFieldName=dlId, lọc sfdl) còn record lỏng. Spec gốc:
// HOSP.Web ChargeCategoryController.GetTreeSelectJson trả
// TreeSelectModel {id,text,parentId}; HOSP.API
// BaseController.Settlement.cs (ScopeOrg "*" ->
// SysChargeCategoryBaseRepo xt_sfdl_base, còn lại
// SysChargeCategoryRepo xt_sfdl; GetValidList OrganizeId=org &&
// zt="1" ORDER BY px) trả Node(id, text=dlmc, value=id,
// parentId) đủ {id,text,value,parentId,isexpand,complete,
// showcheck,checkstate,hasChildren,img,Ex1,Code,Ex3}: nhánh
// Code id=value=dlCode + parentId=dlCode cha/null, nhánh dlId
// id=value=dlId.ToString() + parentId=ParentId.ToString()/null.
// dlCode/dlmc string nullable nên id/text/value/parentId
// string|null (trắng giữ nguyên, UI tự bỏ option trắng như cũ),
// cờ cây bool, checkstate int>=0, img/Ex1/Code/Ex3 string|null
// (API hiện luôn null, giữ nullable bảo thủ như TopOrganizeId
// dot-2424). Record lỏng cũ cho [{}]/[{id:"DL01"}]/{id:1}/
// {checkstate:"0"} qua như options thật rồi UI lặng lẽ bỏ dòng
// thành select rỗng giả; nay typed fail-closed theo action,
// passthrough field lạ, [] thật giữ nguyên.
export const ChargeCategoryTreeNodeSchema = z
  .object({
    id: nullableStr,
    text: nullableStr,
    value: nullableStr,
    parentId: nullableStr,
    isexpand: z.boolean(),
    complete: z.boolean(),
    showcheck: z.boolean(),
    checkstate: z.number().int().min(0).max(2147483647),
    hasChildren: z.boolean(),
    img: nullableStr,
    Ex1: nullableStr,
    Code: nullableStr,
    Ex3: nullableStr,
  })
  .passthrough()
  .refine((row) => row.id === row.value, {
    message: 'nút cây nhóm thu phí lệch id/value',
  });

// dot-2368 (partial-fix320, verify360): nhóm Charge/Frequency
// trong 26 'row' entity còn lỏng (BaseController.Settlement.cs):
// ChargeCategory/SysChargeItem ScopeOrg="*" đọc entity Base
// (xt_sfdl_base/xt_sfxm_Base), còn lại entity thường
// (xt_sfdl/xt_sfxm) — hai cặp trùng hệt field, GetForm =
// FindEntity(KeyInt); SysChargeClassification (xt_sffl, bảng vắng
// trong demo DB nên live hiện lỗi envelope) / AgriInsurance
// (xt_nbsfdl) / MedicalRecord (xt_basfdl) GetForm = FindEntity;
// TypeRelation FindEntity(Key(r)) với Key=P trim bỏ khóa trắng
// nên Id không trắng; Frequency GetOrderFrequencyEntity(KeyInt,
// ScopeOrg) WHERE OrganizeId = ScopeOrg (Org throw khi trắng,
// "*" hợp lệ) nên OrganizeId không trắng. FindEntity chỉ query
// PK, không lọc OrganizeId nên OrganizeId còn lại giữ nullable
// bảo thủ, không thấy -> data null. Entity Domain: PK int,
// zxcs/zxzq int non-nullable, dj/zfbl decimal non-nullable hữu
// hạn (cột DB nullable -> null map 0), sn/cxjje decimal?,
// ParentId/dllb/duration/dwjls/jjcl/px int?, LastModifyTime/
// LastYBUploadTime DateTime?, string còn lại null/trắng thật
// (xt_sfdl ParentId/px null 58/58 + zt '0' 1 dòng, xt_sfxm
// cxjje/duration/LastYBUploadTime null 5854/5854, xt_sfdl_lx px
// null 47/47, xt_yzpc px null 49/49 — probe DB read-only; mẫu
// dot-2235), CreatorCode/LastModifierCode/zt string, CreateTime
// DateTime non-nullable chuỗi không trắng (Newtonsoft không bỏ
// null nên mọi property luôn có mặt). Record lỏng cũ cho
// {}/{dlId:"1"}/{zt:1} qua như bản ghi thật; nay typed
// fail-closed theo action, passthrough field lạ. 'row' entity
// còn lại (19) giữ BaseRowSchema — residual riêng từng nhóm.
const entityDecimal = z.number().finite();

export const ChargeCategoryFormSchema = z
  .object({
    dlId: entityInt,
    dlCode: nullableStr,
    dlmc: nullableStr,
    OrganizeId: nullableStr,
    mzzybz: nullableStr,
    mzprintreportcode: nullableStr,
    mzprintbillcode: nullableStr,
    py: nullableStr,
    ...auditShape,
    px: entityInt.nullable(),
    ParentId: entityInt.nullable(),
    reportdlcode: nullableStr,
    dllb: entityInt.nullable(),
    fjCode: nullableStr,
    fjmc: nullableStr,
    sn: entityDecimal.nullable(),
  })
  .passthrough();

// dot-2496 (review 66 slice 2, A365): lưới GetTreeGridJson trả
// TreeRow(entity xt_sfdl(_base) + id=dlId/parentId/isLeaf/
// expanded/hasChildren, ScopeOrg, lọc zt + keyword dlmc giữ tổ
// tiên) mảng trần — entity form 'row' đã typed dot-2368 nhưng
// field cây còn passthrough nên id/parentId lệch dlId/ParentId
// (ParentId null/0 -> parentId null như API) hay cờ cây sai
// kiểu vẫn qua như cây thật. Nay typed fail-closed như tiền lệ
// SysChargeClassificationGridRowSchema dot-2462, passthrough
// field lạ, [] thật giữ nguyên.
export const ChargeCategoryGridRowSchema = ChargeCategoryFormSchema.extend({
  id: nonBlankStr,
  parentId: nullableStr,
  isLeaf: z.boolean(),
  expanded: z.boolean(),
  hasChildren: z.boolean(),
})
  .passthrough()
  .refine(
    (row) =>
      row.id === String(row.dlId) &&
      row.parentId ===
        (row.ParentId !== null && row.ParentId !== 0
          ? String(row.ParentId)
          : null) &&
      row.isLeaf === !row.hasChildren &&
      row.expanded === row.hasChildren,
    { message: 'dòng cây nhóm thu phí lớn lệch id/cha/cờ cây' },
  );

export const SysChargeClassificationFormSchema = z
  .object({
    flId: entityInt,
    flCode: nullableStr,
    flmc: nullableStr,
    OrganizeId: nullableStr,
    py: nullableStr,
    ParentId: entityInt.nullable(),
    ...auditShape,
    px: entityInt.nullable(),
  })
  .passthrough();

// dot-2462 (review 55, A449/A450): lưới GetTreeGridJson trả
// TreeRow(entity xt_sffl + id=flId/parentId/isLeaf/expanded/
// hasChildren, lọc OrganizeId phiên, repo GetList bỏ qua
// keyword như gốc, sort px) mảng trần — entity form 'row' đã
// typed dot-2368 + field cây typed, id/parentId phải khớp
// flId/ParentId (ParentId null/0 -> parentId null như API).
// Select cấp trên GetTreeSelectJson trả Node(flId/flmc khi
// treeidFieldName=Id, flCode/flmc khi Code; GetValidList
// zt="1") — spec Node như ChargeCategoryTreeNodeSchema,
// id===value. Record lỏng cũ cho {}/{flId:"7"}/nút lệch
// id/value qua như dữ liệu thật rồi UI lặng lẽ hiện lưới/
// select rỗng giả; nay typed fail-closed, passthrough field
// lạ, [] thật giữ nguyên. xt_sffl vắng trong demo DB nên live
// vẫn lỗi envelope — giữ PARTIAL.
export const SysChargeClassificationGridRowSchema =
  SysChargeClassificationFormSchema.extend({
    id: nonBlankStr,
    parentId: nullableStr,
    isLeaf: z.boolean(),
    expanded: z.boolean(),
    hasChildren: z.boolean(),
  })
    .passthrough()
    .refine(
      (row) =>
        row.id === String(row.flId) &&
        row.parentId ===
          (row.ParentId !== null && row.ParentId !== 0
            ? String(row.ParentId)
            : null) &&
        row.isLeaf === !row.hasChildren &&
        row.expanded === row.hasChildren,
      { message: 'dòng cây phân loại phí lệch id/parentId' },
    );

// dot-2598 review100 A449: GetTreeSelectJson gọi Node() không
// tham số phụ nên isexpand/complete/showcheck=true, checkstate=0,
// hasChildren=false, img/Ex1/Code/Ex3=null là hằng số gốc — lệch
// là dòng hỏng, fail-closed như ProjectTreeNodeSchema dot-2505.
// id/text/value/parentId giữ nullable (flCode/flmc legacy null).
export const SysChargeClassificationTreeNodeSchema = z
  .object({
    id: nullableStr,
    text: nullableStr,
    value: nullableStr,
    parentId: nullableStr,
    isexpand: z.literal(true),
    complete: z.literal(true),
    showcheck: z.literal(true),
    checkstate: z.literal(0),
    hasChildren: z.literal(false),
    img: z.null(),
    Ex1: z.null(),
    Code: z.null(),
    Ex3: z.null(),
  })
  .passthrough()
  .refine((row) => row.id === row.value, {
    message: 'nút cây phân loại phí lệch id/value',
  });

export const SysChargeItemFormSchema = z
  .object({
    sfxmId: entityInt,
    sfxmCode: nullableStr,
    sfxmmc: nullableStr,
    sfdlCode: nullableStr,
    badlCode: nullableStr,
    nbdlCode: nullableStr,
    OrganizeId: nullableStr,
    py: nullableStr,
    dw: nullableStr,
    dj: entityDecimal,
    flCode: nullableStr,
    zfbl: entityDecimal,
    zfxz: nullableStr,
    mzzybz: nullableStr,
    ssbz: nullableStr,
    tsbz: nullableStr,
    sfbz: nullableStr,
    ybdm: nullableStr,
    wjdm: nullableStr,
    CreatorCode: nullableStr,
    CreateTime: nonBlankStr,
    LastModifyTime: nullableStr,
    LastModifierCode: nullableStr,
    px: entityInt.nullable(),
    zt: nullableStr,
    duration: entityInt.nullable(),
    bz: nullableStr,
    dwjls: entityInt.nullable(),
    jjcl: entityInt.nullable(),
    zxks: nullableStr,
    gg: nullableStr,
    LastYBUploadTime: nullableStr,
    ssdj: nullableStr,
    sqlx: nullableStr,
    ybbz: nullableStr,
    xnhybdm: nullableStr,
    gjybdm: nullableStr,
    cxjje: entityDecimal.nullable(),
    pzwh: nullableStr,
    sccj: nullableStr,
    gjybmc: nullableStr,
    iswzsame: nullableStr,
  })
  .passthrough();

// dot-2504 (review69 slice1, A035): lưới SysChargeItem trả
// Paged(List<SysChargeItemVO : SysChargeItemEntity>) SQL a.* +
// b.dlmc sfdlmc + case isSynch — 2 cột VO còn passthrough nên
// sfdlmc số/isSynch bool/thiếu cột vẫn qua như dòng thật. Nay
// typed fail-closed (string nullable: join không khớp sfdlmc
// null thật, isSynch case luôn '0'/'1'/'2'), passthrough lạ.
export const SysChargeItemGridRowSchema = SysChargeItemFormSchema.extend({
  sfdlmc: nullableStr,
  isSynch: nullableStr,
}).passthrough();

// dot-2468 (review 57, A240): GetYbbxblData trả
// List<ShybBrxzblVo> (Code/xmcode/xmmc/xzId/xzmc string,
// zfbl/fyxe/cxbl decimal non-nullable, SQL isnull 0.00) mảng
// trần — trước kind 'any' record lỏng, nay typed fail-closed,
// passthrough field lạ, [] thật giữ nguyên.
export const SysChargeItemYbbxblRowSchema = z
  .object({
    Code: nullableStr,
    xmcode: nullableStr,
    xmmc: nullableStr,
    xzId: nullableStr,
    xzmc: nullableStr,
    zfbl: entityDecimal,
    fyxe: entityDecimal,
    cxbl: entityDecimal,
  })
  .passthrough();

export const SysChargeCategoryTypeRelationFormSchema = z
  .object({
    Id: nonBlankStr,
    OrganizeId: nullableStr,
    Type: nullableStr,
    dlCode: nullableStr,
    ...auditShape,
    px: entityInt.nullable(),
  })
  .passthrough();

// dot-2485 (review 62 slice 3, A446): lưới quan hệ loại phí trả
// IList<GetSfDlMc> (entity xt_sfdl_lx + dlmc left join xt_sfdl
// zt='1' cùng OrganizeId, lọc OrganizeId phiên, tìm dlCode/Type)
// — form 'row' đã typed, lưới còn record lỏng; spec lưới =
// entity + dlmc nullable (join không khớp cho null thật).
export const SysChargeCategoryTypeRelationGridSchema =
  SysChargeCategoryTypeRelationFormSchema.extend({
    dlmc: nullableStr,
  });

export const SysMedicalOrderFrequencyFormSchema = z
  .object({
    yzpcId: entityInt,
    yzpcCode: nullableStr,
    yzpcmc: nullableStr,
    zxcs: entityInt,
    zxzq: entityInt,
    zxzqdw: nullableStr,
    zbz: nullableStr,
    zxsj: nullableStr,
    OrganizeId: nonBlankStr,
    ...auditShape,
    px: entityInt.nullable(),
    yzpcmcsm: nullableStr,
  })
  .passthrough();

export const SysAgriInsuranceChargeCategoryFormSchema = z
  .object({
    dlId: entityInt,
    dlCode: nullableStr,
    dlmc: nullableStr,
    OrganizeId: nullableStr,
    py: nullableStr,
    mzzybz: nullableStr,
    ...auditShape,
    px: entityInt.nullable(),
  })
  .passthrough();

export const SysMedicalRecordChargeCategoryFormSchema = z
  .object({
    dlId: entityInt,
    dlCode: nullableStr,
    dlmc: nullableStr,
    OrganizeId: nullableStr,
    py: nullableStr,
    ...auditShape,
    px: entityInt.nullable(),
  })
  .passthrough();

// dot-2369 (partial-fix321, verify361): nhóm SysMedicine trong
// 19 'row' entity còn lỏng (BaseController.Pharmacy.cs /
// Settlement.cs): SysMedicine_GetFormJson KeyInt ->
// SysMedicineDmnService.GetFormJson SQL xt_yp LEFT JOIN
// xt_ypsx/xt_sfdl/xt_ypjx/xt_ypfl/xt_ypyf WHERE ypId=@ypId ->
// SysMedicineVO 94 property (cột không select giữ default
// null/0) hoặc null, không lọc OrganizeId nên OrganizeId giữ
// nullable bảo thủ và CreateTime VO là DateTime? nên nullable
// (khác auditShape entity); GetKssById FindEntity(Id==Key &&
// OrganizeId==Org(r)) -> SysMedicineAntibioticInfoEntity
// (xt_ypKss), AntibioticType_GetById FindEntity(Id==Key &&
// OrganizeId==Org(r)) -> SysMedicineAntibioticTypeEntity
// (xt_kssType) — Id/OrganizeId không trắng (Key=P trim bỏ
// trắng, Org throw khi trắng); MedicineSupplier FindEntity
// (KeyInt) -> SysMedicineSupplierEntity (xt_ypgys),
// SysMedicineAuthority GetForm(Key)=FindEntity(qxId) ->
// SysMedicineAuthorityEntity (xt_qxkz), AuthorityRelation
// GetForm(Key)=FindEntity(id) ->
// SysMedicineAuthorityRelationEntity (xt_qxkz_rel) — FindEntity
// chỉ query PK nên OrganizeId giữ nullable bảo thủ, qxId/id
// không trắng, không thấy -> data null. Kiểu VO/entity: PK int
// (ypId/gysId), ypsxId/mrbzq/ypcd int non-nullable (LEFT JOIN
// null map 0), cfl/jl/bzs/mzcls/zycls/cls/lsj/pfj/zfbl decimal
// non-nullable hữu hạn (cột DB nullable -> null map 0),
// medid/medextid/px/syts/kcyjz int?, yl/dczdjl/dczdsl/ljzdjl/
// ljzdsl/mrjl/cxjje/dcxl/mbxl/jlfwBegin/jlfwEnd/pcfwBegin/
// pcfwEnd/DDDnum/xj decimal?, LastModifyTime/zjtzsj/
// LastYBUploadTime DateTime?, string còn lại null/trắng thật
// (xt_yp cxjje/px null 111/308 + zt '0' 4 dòng, xt_ypsx
// yl/dcxl/mbxl/zjtzsj/kcyjz null 308/308, xt_ypgys Email null
// 3/3, xt_kssType parentId null 34/58 + zt '0' 45/58, xt_ypKss
// jlfwBegin null 136/137 + xj null 137/137, xt_qxkz
// rel_qxId/memo null 43/43, xt_qxkz_rel memo/LastModifyTime
// null 5153/5153 — probe DB read-only; mẫu dot-2235),
// CreatorCode/LastModifierCode/zt string, CreateTime entity
// DateTime non-nullable chuỗi không trắng (Newtonsoft không bỏ
// null nên mọi property luôn có mặt). Record lỏng cũ cho
// {}/{ypId:"1"}/{zt:1} qua như bản ghi thật; nay typed
// fail-closed theo action, passthrough field lạ. 'row' entity
// còn lại (13) giữ BaseRowSchema — residual riêng từng nhóm.
export const SysMedicineFormSchema = z
  .object({
    ypId: entityInt,
    ypCode: nullableStr,
    ypmc: nullableStr,
    TopOrganizeId: nullableStr,
    OrganizeId: nullableStr,
    ypqz: nullableStr,
    yphz: nullableStr,
    spm: nullableStr,
    py: nullableStr,
    cfl: entityDecimal,
    cfdw: nullableStr,
    jl: entityDecimal,
    jldw: nullableStr,
    bzs: entityDecimal,
    bzdw: nullableStr,
    mzcls: entityDecimal,
    mzcldw: nullableStr,
    zxdw: nullableStr,
    zycls: entityDecimal,
    zycldw: nullableStr,
    cls: entityDecimal,
    cldw: nullableStr,
    djdw: nullableStr,
    lsj: entityDecimal,
    pfj: entityDecimal,
    zfbl: entityDecimal,
    zfxz: nullableStr,
    dlCode: nullableStr,
    jx: nullableStr,
    ycmc: nullableStr,
    medid: entityInt.nullable(),
    medextid: entityInt.nullable(),
    ypbzdm: nullableStr,
    yfbmCode: nullableStr,
    nbdl: nullableStr,
    mzzybz: nullableStr,
    CreatorCode: nullableStr,
    CreateTime: nullableStr,
    LastModifyTime: nullableStr,
    LastModifierCode: nullableStr,
    zt: nullableStr,
    px: entityInt.nullable(),
    ypsxId: entityInt,
    shbz: nullableStr,
    tsbz: nullableStr,
    jsbz: nullableStr,
    gzy: nullableStr,
    mzy: nullableStr,
    yljsy: nullableStr,
    zbbz: nullableStr,
    zlff: nullableStr,
    sjap: nullableStr,
    yl: entityDecimal.nullable(),
    yldw: nullableStr,
    ypgg: nullableStr,
    ybdm: nullableStr,
    syts: entityInt.nullable(),
    dczdjl: entityDecimal.nullable(),
    dczdsl: entityDecimal.nullable(),
    ljzdjl: entityDecimal.nullable(),
    ljzdsl: entityDecimal.nullable(),
    pzwh: nullableStr,
    yptssx: nullableStr,
    ypflCode: nullableStr,
    jzlx: nullableStr,
    mrbzq: entityInt,
    zjtzsj: nullableStr,
    xglx: nullableStr,
    ghdw: nullableStr,
    ypcd: entityInt,
    sfdlMc: nullableStr,
    jxmc: nullableStr,
    ypflMc: nullableStr,
    LastYBUploadTime: nullableStr,
    isSynch: nullableStr,
    mrjl: entityDecimal.nullable(),
    mrpc: nullableStr,
    isKss: nullableStr,
    kssId: nullableStr,
    jybz: nullableStr,
    ybbz: nullableStr,
    xnhybdm: nullableStr,
    bz: nullableStr,
    gjybdm: nullableStr,
    gjybmc: nullableStr,
    cxjje: entityDecimal.nullable(),
    tsypbz: nullableStr,
    dcxl: entityDecimal.nullable(),
    mbxl: entityDecimal.nullable(),
    mryf: nullableStr,
    mryfmc: nullableStr,
    ybgg: nullableStr,
    ypzsm: nullableStr,
    kcyjz: entityInt.nullable(),
  })
  .passthrough();

// dot-2469: GetItemDetailsByCode {result: string|null}.
export const SysMedicineItemDetailsSchema = z
  .object({ result: nullableStr })
  .passthrough();

export const SysMedicineKssFormSchema = z
  .object({
    Id: nonBlankStr,
    OrganizeId: nonBlankStr,
    kssLevel1TypeId: nullableStr,
    kssLevel2TypeId: nullableStr,
    qxjb: nullableStr,
    jlfwBegin: entityDecimal.nullable(),
    jlfwEnd: entityDecimal.nullable(),
    pcfwBegin: entityDecimal.nullable(),
    pcfwEnd: entityDecimal.nullable(),
    DDDnum: entityDecimal.nullable(),
    DDDdw: nullableStr,
    xj: entityDecimal.nullable(),
    kp: nullableStr,
    ...auditShape,
    kssjldw: nullableStr,
  })
  .passthrough();

export const MedicineSupplierFormSchema = z
  .object({
    gysId: entityInt,
    gysCode: nullableStr,
    gysmc: nullableStr,
    OrganizeId: nullableStr,
    Mcsx: nullableStr,
    Srm1: nullableStr,
    Srm2: nullableStr,
    Khyh: nullableStr,
    Yhzh: nullableStr,
    Dz: nullableStr,
    Yzbm: nullableStr,
    Lxr: nullableStr,
    Lxdh: nullableStr,
    Email: nullableStr,
    Bz: nullableStr,
    py: nullableStr,
    ...auditShape,
    px: entityInt.nullable(),
  })
  .passthrough();

export const AntibioticTypeFormSchema = z
  .object({
    Id: nonBlankStr,
    OrganizeId: nonBlankStr,
    typeName: nullableStr,
    typelevel: nullableStr,
    qxjb: nullableStr,
    qxjbmc: nullableStr,
    parentId: nullableStr,
    ...auditShape,
  })
  .passthrough();

export const SysMedicineAuthorityFormSchema = z
  .object({
    qxId: nonBlankStr,
    qxCode: nullableStr,
    qxmc: nullableStr,
    rel_lxcode: nullableStr,
    rel_value: nullableStr,
    rel_qxId: nullableStr,
    OrganizeId: nullableStr,
    ...auditShape,
    memo: nullableStr,
    rel_lxywcode: nullableStr,
    rel_lxywdesc: nullableStr,
  })
  .passthrough();

export const SysMedicineAuthorityRelationFormSchema = z
  .object({
    id: nonBlankStr,
    qxId: nullableStr,
    gh: nullableStr,
    OrganizeId: nullableStr,
    ...auditShape,
    memo: nullableStr,
  })
  .passthrough();

// dot-2465 (review 56 slice 2, A281/A283/A288): lưới/cây họ ủy
// quyền thuốc còn record lỏng dù form 'row' đã typed dot-2369 —
// Authority_GetGridJson List<SysMedicineAuthorityVO> mảng trần
// (entity xt_qxkz + rel_lxname/rel_name suy theo rel_lxcode,
// GetList zt=1 org phiên), Relation_GetGridQx
// List<SysMedicineAuthorityRelationVO> phẳng (SQL qxCode/qxmc/
// name/departmentCode/departmentName + b.* xt_qxkz_rel, ysxm
// không select giữ null, name/khoa LEFT JOIN null thật, id PK
// không trắng, CreateTime DateTime chuỗi không trắng),
// Relation_GetAuthorityList List<Node> (nhóm 1/2/3 parentId
// null + lá qxId/qxmc/qxCode/rel_lxcode, checkstate = số bản
// ghi đang gán >= 0). Record lỏng cũ cho {}/{checkstate:"0"}
// qua như dữ liệu thật rồi UI lặng lẽ bỏ dòng/thiếu quyền; nay
// typed fail-closed, passthrough field lạ, [] thật giữ nguyên.
export const SysMedicineAuthorityGridRowSchema =
  SysMedicineAuthorityFormSchema.extend({
    rel_lxname: nullableStr,
    rel_name: nullableStr,
  });

export const SysMedicineAuthorityRelationQxRowSchema = z
  .object({
    qxCode: nullableStr,
    qxmc: nullableStr,
    name: nullableStr,
    departmentCode: nullableStr,
    departmentName: nullableStr,
    id: nonBlankStr,
    qxId: nullableStr,
    gh: nullableStr,
    ysxm: nullableStr,
    OrganizeId: nullableStr,
    ...auditShape,
    memo: nullableStr,
  })
  .passthrough();

export const SysMedicineAuthorityRelationNodeSchema = z
  .object({
    id: nonBlankStr,
    text: nullableStr,
    value: nullableStr,
    parentId: nullableStr,
    isexpand: z.boolean(),
    complete: z.boolean(),
    showcheck: z.boolean(),
    checkstate: z.number().int().min(0).max(2147483647),
    hasChildren: z.boolean(),
    img: nullableStr,
    Ex1: nullableStr,
    Code: nullableStr,
    Ex3: nullableStr,
  })
  .passthrough();

// dot-2370 (partial-fix322, verify362): nhóm Organize/Department/
// Staff/Duty trong 13 'row' entity còn lỏng (BaseController.Sys.cs
// / UserStaff.cs): Organize/Department/Staff FindEntity(Key(r)),
// Duty GetForm(Key)=FindEntity — FindEntity (RepositoryBase:61)
// chỉ query PK Id=@pk, không lọc OrganizeId nên OrganizeId/
// TopOrganizeId Department/Staff giữ nullable bảo thủ, Id không
// trắng (Key=P trim bỏ trắng), không thấy -> data null. Entity
// Domain: Organize 24 property (Sys_Organize), Department 20
// (Sys_Department, mzzybz byte 0..255, yjbz bool, UploadYB/
// RevokeYB int?), Staff 29 (Sys_Staff, Gender bool?, Birthday
// DateTime?), Duty 10 (Sys_Duty); px int?, LastModifyTime
// DateTime?, string còn lại null/trắng thật (Sys_Organize 2 dòng
// px null 2/2 + zt '0' 1 + Email/gjjgdm null, Sys_Department 18
// ParentId/px null 18/18 + mzzybz 0..2, Sys_Staff 6 Gender null
// 4/6 + Birthday null 5/6 + px null 6/6, Sys_Duty 17 px/
// Description null 17/17 — probe DB read-only; mẫu dot-2235),
// CreatorCode/LastModifierCode/zt string, CreateTime DateTime
// non-nullable chuỗi không trắng (Newtonsoft không bỏ null nên
// mọi property luôn có mặt). Record lỏng cũ cho {}/{Id:5}/{zt:1}
// qua như bản ghi thật; nay typed fail-closed theo action,
// passthrough field lạ. 'row' entity còn lại (9) giữ
// BaseRowSchema — residual riêng từng nhóm.
export const OrganizeFormSchema = z
  .object({
    Id: nonBlankStr,
    ParentId: nullableStr,
    TopOrganizeId: nullableStr,
    Name: nullableStr,
    Code: nullableStr,
    ShortName: nullableStr,
    CategoryCode: nullableStr,
    ManagerCode: nullableStr,
    TelePhone: nullableStr,
    WeChat: nullableStr,
    Fax: nullableStr,
    Email: nullableStr,
    AreaId: nullableStr,
    Address: nullableStr,
    Description: nullableStr,
    ...auditShape,
    px: entityInt.nullable(),
    gjjgdm: nullableStr,
    ybxzqhCode: nullableStr,
    ybxzqhName: nullableStr,
  })
  .passthrough();

export const DepartmentFormSchema = z
  .object({
    Id: nonBlankStr,
    OrganizeId: nullableStr,
    TopOrganizeId: nullableStr,
    ParentId: nullableStr,
    Name: nullableStr,
    Code: nullableStr,
    py: nullableStr,
    mzzybz: z.number().int().min(0).max(255),
    yjbz: z.boolean(),
    ...auditShape,
    px: entityInt.nullable(),
    zxks: nullableStr,
    ybksbm: nullableStr,
    zlks: nullableStr,
    UploadYB: entityInt.nullable(),
    RevokeYB: entityInt.nullable(),
  })
  .passthrough();

export const StaffFormSchema = z
  .object({
    Id: nonBlankStr,
    OrganizeId: nullableStr,
    TopOrganizeId: nullableStr,
    gh: nullableStr,
    zjlx: nullableStr,
    zjh: nullableStr,
    Name: nullableStr,
    py: nullableStr,
    DepartmentCode: nullableStr,
    zc: nullableStr,
    HeadIcon: nullableStr,
    Gender: z.boolean().nullable(),
    Birthday: nullableStr,
    MobilePhone: nullableStr,
    Email: nullableStr,
    WeChat: nullableStr,
    ManagerCode: nullableStr,
    px: entityInt.nullable(),
    Description: nullableStr,
    ...auditShape,
    kflb: nullableStr,
    mbqx: nullableStr,
    gjybdm: nullableStr,
    MsEmail: nullableStr,
    yszydm: nullableStr,
  })
  .passthrough();

// dot-2465 (review 56 slice 2, A288): lưới nhân viên trái
// Relation_GetGridJson trả Paged(List<SysStaffVO>) (SQL
// dept.Name DepartmentName, org.Name OrganizeName, staff.*
// lọc staff.organizeId = org phiên, staffName/staffNames
// không select giữ null) — cùng spec entity form 'row' đã
// typed dot-2370 + 4 field VO, OrganizeId siết không trắng
// vì equality org phiên; record lỏng cũ cho {}/{gh:5} qua
// như nhân viên thật rồi nút Gán quyền khóa theo gh rác.
export const SysMedicineAuthorityRelationStaffRowSchema =
  StaffFormSchema.extend({
    OrganizeId: nonBlankStr,
    DepartmentName: nullableStr,
    OrganizeName: nullableStr,
    staffName: nullableStr,
    staffNames: nullableStr,
  });

export const DutyFormSchema = z
  .object({
    Id: nonBlankStr,
    Name: nullableStr,
    Code: nullableStr,
    Description: nullableStr,
    px: entityInt.nullable(),
    ...auditShape,
  })
  .passthrough();

// dot-2446 (review 46, A383): Duty_GetDutyList trả List<Node>
// (id=Id chức vụ không trắng, text=Name, value=Code,
// parentId=null, checkstate = số gán của nhân viên >= 0) cho
// checkbox vị trí form Staff — record lỏng cũ cho {}/{id:null}/
// {checkstate:"1"} qua như options thật rồi UI lặng lẽ bỏ dòng;
// nay typed fail-closed, passthrough field lạ, [] thật giữ nguyên.
export const DutyListNodeSchema = z
  .object({
    id: nonBlankStr,
    text: nullableStr,
    value: nullableStr,
    parentId: nullableStr,
    isexpand: z.boolean(),
    complete: z.boolean(),
    showcheck: z.boolean(),
    checkstate: z.number().int().min(0).max(2147483647),
    hasChildren: z.boolean(),
    img: nullableStr,
    Ex1: nullableStr,
    Code: nullableStr,
    Ex3: nullableStr,
  })
  .passthrough();

// dot-2511 (review71 slice2, A058/A062): Department_GetWardInfo
// trả List<Node> mảng trần (BaseController.Node(bqCode, bqmc,
// bqCode, null, checkstate: Count quan hệ khoa-khu)) nhưng kind
// 'rows' chưa typed — record lỏng cho {}/{checkstate:"1"}/value
// lệch id qua BFF như khu thật rồi client hiện thiếu giả (lưu
// trên trạng thái thiếu = xóa liên kết thật). Node ẩn danh đúng
// 12 field nên strict thay passthrough: id=value=bqCode không
// trắng/không dấu phẩy (csv wardList gốc), text=bqmc không
// trắng như client fail-closed, parentId/img/Ex1/Code/Ex3=null,
// isexpand/complete/showcheck=true, hasChildren=false cố định,
// checkstate int>=0; [] thật (khoa sai/tổ chức chưa có khu) giữ.
export const DepartmentWardNodeSchema = z
  .object({
    id: nonBlankStr.refine((v) => !v.trim().includes(',')),
    text: nonBlankStr,
    value: nonBlankStr,
    parentId: z.null(),
    isexpand: z.literal(true),
    complete: z.literal(true),
    showcheck: z.literal(true),
    checkstate: z.number().int().min(0).max(2147483647),
    hasChildren: z.literal(false),
    img: z.null(),
    Ex1: z.null(),
    Code: z.null(),
    Ex3: z.null(),
  })
  .strict()
  .refine((v) => v.value.trim() === v.id.trim(), {
    message: 'mã khu bệnh không nhất quán',
  });

// dot-2371 (partial-fix323, verify363): nhóm Role/User/Module/
// ModuleButton trong 9 'row' entity còn lỏng (BaseController.Sys.cs
// / UserStaff.cs): Role/Module/ModuleButton GetForm(Key(r)) =
// FindEntity(keyValue), User Safe(GetSysUserByUserId(Key(r))) với
// SQL select a.* from Sys_User where a.Id=@userId -> SysUserVO
// (Safe cắt password/secretkey/accesskey, VO không có field như
// vậy) — FindEntity (RepositoryBase:61) chỉ query PK Id=@pk,
// không lọc OrganizeId nên OrganizeId/TopOrganizeId giữ nullable
// bảo thủ (Module OrganizeId null/trắng 46/58 dòng thật), Id không
// trắng (Key=P trim bỏ trắng), không thấy -> data null. Entity/VO
// Domain: Role 11 property (Sys_Role), User 18 (SysUserEntity 10
// + SysUserVO 8, Locked bool?, field VO gh/Name/DepartmentCode/
// DepartmentName/OrganizeId/OrganizeName/Description không có cột
// Sys_User nên null thật nhưng chỉ chặn sai kiểu, không siết
// null-only), Module 16 (Sys_Module, cột AppId ngoài entity),
// ModuleButton 12 (Sys_ModuleButton); px int?, LastModifyTime
// DateTime?, string còn lại null/trắng thật (Sys_Role px null
// 142/159 + zt '0' 1, Sys_User LanguageType null 10/10 + zt '0' 2,
// Sys_Module EnName null 56/58 + zt '0' 5, Sys_ModuleButton px
// null 6/9 — probe DB read-only; mẫu dot-2235), CreatorCode/
// LastModifierCode/zt string, CreateTime DateTime non-nullable
// chuỗi không trắng (Newtonsoft không bỏ null nên mọi property
// luôn có mặt). Record lỏng cũ cho {}/{Id:5}/{zt:1} qua như bản
// ghi thật; nay typed fail-closed theo action, passthrough field
// lạ. 'row' entity còn lại (5) giữ BaseRowSchema — residual riêng.
export const RoleFormSchema = z
  .object({
    Id: nonBlankStr,
    OrganizeId: nullableStr,
    Name: nullableStr,
    Code: nullableStr,
    Description: nullableStr,
    px: entityInt.nullable(),
    ...auditShape,
  })
  .passthrough();

// dot-2472 (review 58 slice 3, A437/A438/A201): cây quyền
// RoleAuthorize_GetPermissionTree + cây vai trò Role_GetRoleList
// trả List<Node> mảng trần (BaseController.Node: id/text/value/
// parentId/isexpand/complete/showcheck/checkstate/hasChildren/
// img/Ex1/Code/Ex3) nhưng kind 'rows' chưa typed — record lỏng
// cho {}/{checkstate:"1"} qua như cây thật rồi client bỏ dòng/
// hiện thiếu giả (lưu trên cây thiếu = xóa quyền/liên kết thật).
// Spec gốc: quyền id=SysModule.Id không trắng, text=Name,
// value=Code, parentId=ParentId, checkstate=Count
// SysRoleAuthorize >= 0, hasChildren/showcheck/isexpand/
// complete=true cố định, img=Icon ("" khi Icon rỗng, null khi
// Icon null); vai trò id=SysRole.Id không trắng, text=Name,
// value=Code, parentId=null cố định (cây phẳng),
// checkstate=Count Sys_UserRole >= 0, hasChildren=false,
// img=null. Nay typed fail-closed, passthrough field lạ, []
// thật giữ nguyên (tổ chức chưa có menu/vai trò hiệu lực).
const roleTreeNodeShape = {
  id: nonBlankStr,
  text: nullableStr,
  value: nullableStr,
  isexpand: z.literal(true),
  complete: z.literal(true),
  showcheck: z.literal(true),
  checkstate: z.number().int().min(0).max(2147483647),
  Ex1: nullableStr,
  Code: nullableStr,
  Ex3: nullableStr,
};

export const RoleAuthorizePermissionNodeSchema = z
  .object({
    ...roleTreeNodeShape,
    parentId: nullableStr,
    hasChildren: z.literal(true),
    img: nullableStr,
  })
  .passthrough();

export const RoleListNodeSchema = z
  .object({
    ...roleTreeNodeShape,
    parentId: z.null(),
    hasChildren: z.literal(false),
    img: z.null(),
  })
  .passthrough();

// dot-2484 (review62 slice2, A348/A344): cây chọn người dùng
// User_GetSysUserSelectorTree trả List<Node> mảng trần
// (TreeNode.ToNode: complete=true, img/Ex1 luôn null). Nút
// người dùng showcheck=true: parentId=khoa, value=UserId,
// Ex3=orgId đều không trắng, hasChildren=false, checkstate
// 0/1 (1 khi from=rolerelatioinuser khớp vai trò), Code=
// UserCode nullable bảo thủ; nút khoa/cơ sở showcheck=false:
// Code/Ex3=null, checkstate=0, value=Code khoa/cơ sở nullable.
// Record lỏng cũ cho [{}]/checkstate:"0"/showcheck:"true" qua
// BFF rồi UI parser mới vỡ; nay typed fail-closed, [] thật giữ.
// dot-2491 (review64 slice3, A348): passthrough không được lọt
// field bí mật (password/secretkey/accesskey mọi hoa-thường)
// nếu upstream thoái lui — fail-closed như Safe() phía API.
export const UserSelectorTreeNodeSchema = z
  .object({
    id: nonBlankStr,
    text: nullableStr,
    value: nullableStr,
    parentId: nullableStr,
    isexpand: z.boolean(),
    complete: z.literal(true),
    showcheck: z.boolean(),
    checkstate: z.number().int().min(0).max(1),
    hasChildren: z.boolean(),
    img: z.null(),
    Ex1: z.null(),
    Code: nullableStr,
    Ex3: nullableStr,
  })
  .passthrough()
  .refine(
    (row) =>
      row.showcheck
        ? row.hasChildren === false &&
          typeof row.parentId === 'string' &&
          row.parentId.trim() !== '' &&
          typeof row.value === 'string' &&
          row.value.trim() !== '' &&
          typeof row.Ex3 === 'string' &&
          row.Ex3.trim() !== ''
        : row.checkstate === 0 && row.Code === null && row.Ex3 === null,
    { message: 'nút cây chọn người dùng lệch spec Node gốc' },
  )
  .refine(
    (row) =>
      !Object.keys(row).some((k) => {
        const lower = k.toLowerCase();
        return (
          lower.includes('password') ||
          lower.includes('secretkey') ||
          lower === 'accesskey'
        );
      }),
    { message: 'nút cây chọn người dùng chứa field bí mật' },
  );

export const UserFormSchema = z
  .object({
    Id: nonBlankStr,
    TopOrganizeId: nullableStr,
    Account: nullableStr,
    LanguageType: nullableStr,
    px: entityInt.nullable(),
    ...auditShape,
    gh: nullableStr,
    Name: nullableStr,
    DepartmentCode: nullableStr,
    DepartmentName: nullableStr,
    OrganizeId: nullableStr,
    OrganizeName: nullableStr,
    Description: nullableStr,
    Locked: z.boolean().nullable(),
  })
  .passthrough();

export const ModuleFormSchema = z
  .object({
    Id: nonBlankStr,
    ParentId: nullableStr,
    Name: nullableStr,
    EnName: nullableStr,
    Code: nullableStr,
    Icon: nullableStr,
    UrlAddress: nullableStr,
    Target: nullableStr,
    px: entityInt.nullable(),
    Description: nullableStr,
    ...auditShape,
    OrganizeId: nullableStr,
  })
  .passthrough();

// dot-2588 review97 A403: px form/lưới chỉ nguyên không âm
// (dot-2586), zt chỉ ''/0/1, IsOpenToOrg là bool của
// SysModuleButtonVO (cast bit) — schema cũ cho px âm/zt lạ/
// IsOpenToOrg sai kiểu qua BFF rồi UI ném MALFORMED.
export const ModuleButtonFormSchema = z
  .object({
    Id: nonBlankStr,
    ModuleId: nullableStr,
    Name: nullableStr,
    Code: nullableStr,
    UrlAddress: nullableStr,
    Description: nullableStr,
    ...auditShape,
    zt: z.enum(['', '0', '1']).nullable(),
    px: z.number().int().min(0).max(2147483647).nullable(),
    IsOpenToOrg: z.boolean().optional(),
  })
  .passthrough();

// dot-2372 (partial-fix324, verify364): đóng 5/52 'row' entity còn
// lỏng cuối cùng (BaseController.Sys.cs/Sys2.cs): Application/
// ItemsData/ItemsType FindEntity(Key(r)) -> SysApplicationEntity
// 8 property (không px)/SysItemsDetailEntity 14/SysItemsEntity 11,
// Registor Safe(FindEntity(Key(r))) -> AccessAuthEntity 15 property
// nhưng Safe (BaseController:582) cắt accesskey nên payload thật
// còn 14, CommonLibrary KeyInt -> GetFormJson SQL xt_yp_base LEFT
// JOIN xt_ypsx_base/... -> cùng SysMedicineVO 94 property như
// SysMedicine_GetFormJson (dot-2369) nên tái dùng
// SysMedicineFormSchema, không khóa/không thấy -> data null.
// FindEntity chỉ query PK, không lọc OrganizeId nên OrganizeId/
// TopOrganizeId giữ nullable bảo thủ (ItemsData OrganizeId '*'
// 364/507 dòng dùng chung thật), Id không trắng (Key=P trim bỏ
// trắng). px/AuthorizedLev/AuthorizedPeriod int?, LastModifyTime
// DateTime?, string còn lại null/trắng thật (Sys_Application Host
// null 1/4, Sys_ItemsDetail ParentId null 507/507 + px null
// 440/507 + zt '0' 47, Sys_Items px null 73/73 + zt '0' 1,
// xt_yp_base 0 dòng, xt_accessregistor vắng ở demo DB vendor DDL
// nên Registor theo entity nullable bảo thủ — probe DB read-only;
// mẫu dot-2235), CreatorCode/LastModifierCode/zt string, CreateTime
// DateTime non-nullable chuỗi không trắng (Newtonsoft không bỏ
// null nên mọi property luôn có mặt). Registor chặn luôn accesskey
// (z.never) nếu backend thoái lui lộ khóa — không passthrough bí
// mật qua BFF, field lạ khác vẫn passthrough như convention
// portal. Record lỏng cũ cho {}/{Id:5}/{zt:1}/{accesskey:...} qua
// như bản ghi thật; nay typed fail-closed theo action. Sau vòng
// này 52/52 action 'row' đã typed (dot-2373 chặn fallback ngoài
// bảng, dot-2379 gỡ hẳn export record lỏng).
export const ApplicationFormSchema = z
  .object({
    Id: nonBlankStr,
    Name: nullableStr,
    Host: nullableStr,
    ...auditShape,
  })
  .passthrough();

export const ItemsDataFormSchema = z
  .object({
    Id: nonBlankStr,
    TopOrganizeId: nullableStr,
    OrganizeId: nullableStr,
    ItemId: nullableStr,
    ParentId: nullableStr,
    Name: nullableStr,
    Code: nullableStr,
    Description: nullableStr,
    px: entityInt.nullable(),
    ...auditShape,
  })
  .passthrough();

export const ItemsTypeFormSchema = z
  .object({
    Id: nonBlankStr,
    ParentId: nullableStr,
    Name: nullableStr,
    Code: nullableStr,
    Description: nullableStr,
    px: entityInt.nullable(),
    ...auditShape,
  })
  .passthrough();

// dot-2450 (review 50, A389): lưới loại từ điển trả TreeRow
// (SysItemsEntity + id/parentId/isLeaf/expanded/hasChildren,
// TreeFilter theo Name/Code) — id khớp Id, parentId khớp
// ParentId; record lỏng cũ cho [{}] qua như dòng thật.
export const ItemsTypeGridRowSchema = ItemsTypeFormSchema.extend({
  id: nonBlankStr,
  parentId: nullableStr,
  isLeaf: z.boolean(),
  expanded: z.boolean(),
  hasChildren: z.boolean(),
}).refine((row) => row.id === row.Id && row.parentId === row.ParentId, {
  message: 'dòng cây loại từ điển lệch id/Id hoặc parentId/ParentId',
});

// dot-2450 (review 50, A390): select Cấp trên trả Node(Id, Name,
// Id, ParentId) từ GetValidList (zt="1") — cùng spec Node cây
// dot-2429/2446/2448, id/value đều là Id nên ép khớp; record lỏng
// cũ cho {}/{checkstate:"0"} qua như options thật rồi UI lặng lẽ
// bỏ dòng thành select rỗng giả.
export const ItemsTypeTreeNodeSchema = z
  .object({
    id: nonBlankStr,
    text: nullableStr,
    value: nullableStr,
    parentId: nullableStr,
    isexpand: z.boolean(),
    complete: z.boolean(),
    showcheck: z.boolean(),
    checkstate: z.number().int().min(0).max(2147483647),
    hasChildren: z.boolean(),
    img: nullableStr,
    Ex1: nullableStr,
    Code: nullableStr,
    Ex3: nullableStr,
  })
  .passthrough()
  .refine((row) => row.id === row.value, {
    message: 'nút cây loại từ điển lệch id/value',
  });

// dot-2450 (review 50, A090 kề): cây trái ItemsData/Index gốc
// ItemsType_GetTreeJson trả Node(Id, Name, Code, ParentId,
// hasChildren, showcheck=false) từ GetValidList (zt="1") — value
// là Code (có thể null như entity) nên không ép khớp id.
export const ItemsTypeTreeJsonNodeSchema = z
  .object({
    id: nonBlankStr,
    text: nullableStr,
    value: nullableStr,
    parentId: nullableStr,
    isexpand: z.boolean(),
    complete: z.boolean(),
    showcheck: z.boolean(),
    checkstate: z.number().int().min(0).max(2147483647),
    hasChildren: z.boolean(),
    img: nullableStr,
    Ex1: nullableStr,
    Code: nullableStr,
    Ex3: nullableStr,
  })
  .passthrough();

// dot-2470 (review 58, ItemsData A386): lưới mục từ điển trả
// List<SysItemsDetailVO> mảng trần (GetListByOrgId SQL select *
// zt="1", OrganizeId phiên hoặc "*", AllowEdit=OrganizeId!="*"
// controller/API gán) hoặc List<SysItemsDetailEntity> khi
// ScopeOrg="*" (GetCommonList, không AllowEdit) — cùng spec
// entity form 'row' dot-2372 + AllowEdit bool tùy nhánh, có
// mặt thì phải khớp dẫn xuất gốc; record lỏng cũ cho [{}]/
// AllowEdit "true"/lệch OrganizeId qua như dòng thật rồi gate
// Sửa (btn_edit gốc chặn toggle-off) quyết sai.
export const ItemsDataGridRowSchema = ItemsDataFormSchema.extend({
  AllowEdit: z.boolean().optional(),
}).refine(
  (row) =>
    row.AllowEdit === undefined || row.AllowEdit === (row.OrganizeId !== '*'),
  { message: 'dòng mục từ điển lệch AllowEdit/OrganizeId' },
);

// dot-2470 (review 58, ItemsData GetSelectJson liên quan):
// select theo code trả {id:Code,text:Name} từ
// GetValidListByItemCode (zt="1"), riêng code="tsypbz" trả
// EnumYpsx {id:int 9/4/5/6,text:Description} — id chuỗi
// nullable hoặc số nguyên, text chuỗi nullable; record lỏng
// cũ cho {}/id bool-mảng/text số qua như options thật rồi UI
// lặng lẽ bỏ dòng thành select rỗng giả.
export const ItemsDataSelectRowSchema = z
  .object({
    id: z.union([nullableStr, entityInt]),
    text: nullableStr,
  })
  .passthrough();

export const RegistorFormSchema = z
  .object({
    Id: nonBlankStr,
    OrganizeId: nullableStr,
    RegCode: nullableStr,
    RegName: nullableStr,
    py: nullableStr,
    AuthorizedLev: entityInt.nullable(),
    AuthorizedPeriod: entityInt.nullable(),
    Memo: nullableStr,
    ...auditShape,
    px: entityInt.nullable(),
    accesskey: z.never().optional(),
  })
  .passthrough();

// dot-2456 (review 53, GzybBaseInfo A073/A074): GetVer trả
// {bbh: Header(tbname) ?? "0"} chuỗi không trắng, MaxLsh trả
// {maxlsh: int>=0} hoặc null khi API bắt lỗi như gốc trả rỗng —
// trước khai 'any' nên {bbh:0}/{maxlsh:"12"} lọt tới parser UI.
// Lưới CatalogueData trả Paged(List<G_yb_mluCommon_Info>): VO
// string mọi cột SELECT 13 danh mục trừ MIN_PAC_CNT int? và
// VALI_FLAG SQL case '1'->'Có'/'0'->'Không'/else '' (Newtonsoft
// không bỏ null nên mọi property VO luôn có mặt, cột không thuộc
// danh mục đang xem = null); dòng record lỏng cũ cho
// VALI_FLAG "1"/true, MIN_PAC_CNT chuỗi, thiếu cột qua như thật.
export const GzybVerSchema = z
  .object({ bbh: nonBlankStr })
  .passthrough();

export const GzybMaxLshSchema = z
  .object({ maxlsh: entityInt.min(0).nullable() })
  .passthrough();

const GZYB_CATALOGUE_STRING_FIELDS = [
  'MED_LIST_CODG', 'REG_NAME', 'DRUGSTDCODE', 'DRUG_DOSFORM',
  'DRUG_DOSFORM_NAME', 'DRUG_TYPE', 'DRUG_SPEC', 'REG_DOSFORM',
  'REG_SPEC', 'EACH_DOS', 'OTC_FLAG', 'PACMATL',
  'EFCC_ATD', 'MIN_PACUNT', 'MIN_PREPUNT', 'DRUG_EXPY',
  'MIN_PRCUNT', 'PRODENTP_CODE', 'PRODENTP_NAME', 'MKT_STAS',
  'VER', 'VER_NAME', 'TCMHERB_NAME', 'MED_PART',
  'CNVL_USED', 'NATFLA', 'CAT', 'BEGNDATE',
  'ENDDATE', 'MLMS_NAME', 'PSDG_MTD', 'ECY_TYPE',
  'MLMS_CAT_SOUC', 'DRUG_PRODNAME', 'DOSFORM', 'BEGNTIME',
  'ENDTIME', 'PRCUNT', 'PRCUNT_NAME', 'TRT_ITEM_DSCR',
  'TRT_EXCT_CONT', 'SERVITEM_TYPE', 'SERVITEM_NAME', 'HI_GENNAME',
  'SPEC', 'MCS_MATL', 'DIAG_LIST_ID', 'CPR',
  'CPR_CODE_SCP', 'CPR_NAME', 'SEC_CODE_SCP', 'SEC_NAME',
  'CGY_CODE', 'CGY_NAME', 'SOR_CODE', 'SOR_NAME',
  'DIAG_CODE', 'DIAG_NAME', 'USED_STD', 'NATSTD_DIAG_CODE',
  'NATSTD_DIAG_NAME', 'CLNC_DIAG_CODE', 'CLNC_DIAG_NAME', 'OPRN_STD_LIST_ID',
  'DTLS_CODE', 'DTLS_NAME', 'OPRN_OPRT_CODE', 'OPRN_OPRT_NAME',
  'OPSP_DISE_CODE', 'OPSP_DISE_MAJCLS_NAME', 'OPSP_DISE_SUBD_CLSS_NAME', 'ADMDVS',
  'OPSP_DISE_NAME', 'OPSP_DISE_MAJCLS_CODE', 'DISE_SETL_LIST_ID', 'BYDISE_SETL_LIST_CODE',
  'BYDISE_SETL_DISE_NAME', 'QUA_OPRN_OPRT_CODE', 'QUA_OPRN_OPRT_NAME', 'DAYSRG_TRT_LIST_ID',
  'DAYSRG_DISE_LIST_CODE', 'DAYSRG_DISE_NAME', 'TMOR_MPY_ID', 'TMOR_CELL_TYPE_CODE',
  'TMOR_CELL_TYPE', 'MPY_TYPE_CODE', 'MPY_TYPE', 'TCM_DIAG_ID',
  'CATY_CGY_CODE', 'CATY_CGY_NAME', 'SPCY_SYS_TAXA_CODE', 'SPCY_SYS_TAXA_NAME',
  'DISE_TYPE_CODE', 'DISE_TYPE_NAME', 'TCMSYMP_ID', 'SDS_CGY_CODE',
  'SDS_CGY_NAME', 'SDS_ATTR_CODE', 'SDS_ATTR', 'SDS_TYPE_CODE',
  'SDS_TYPE_NAME',
] as const;

export const GzybCatalogueRowSchema = z
  .object({
    ...Object.fromEntries(
      GZYB_CATALOGUE_STRING_FIELDS.map((f) => [f, nullableStr]),
    ),
    MIN_PAC_CNT: entityInt.nullable(),
    VALI_FLAG: z.enum(['Có', 'Không', '']),
  })
  .passthrough();

const BASE_TYPED_ROW_SCHEMAS: Record<
  string,
  z.ZodType<unknown, z.ZodTypeDef, unknown>
> = {
  Staff_GetFormPicture: StaffFormPictureSchema,
  Staff_CheckEamil: StaffCheckEmailSchema,
  Staff_OutpatientExport: StaffExportFileSchema,
  Consult_InitConsultInfo: ConsultInitInfoSchema,
  SysNation_GetFormJson: SysNationFormSchema,
  SysNationality_GetFormJson: SysNationalityFormSchema,
  SysMedicineUsage_GetFormJson: SysMedicineUsageFormSchema,
  SysMedicineFormulation_GetFormJson: SysMedicineFormulationFormSchema,
  SysMedicineUnit_GetFormJson: SysMedicineUnitFormSchema,
  SysMedicineClassification_GetFormJson: SysMedicineClassificationFormSchema,
  SysMedicineStorageIOMode_GetFormJson: SysMedicineStorageIOModeFormSchema,
  RehabChargeClassification_GetFormJson: RehabChargeClassificationFormSchema,
  RehabChargeItem_GetFormJson: RehabChargeItemFormSchema,
  RehabChargeItemComparison_GetFormJson: RehabChargeItemComparisonFormSchema,
  ProductType_GetFormJson: ProductTypeFormSchema,
  ProductUnit_GetFormJson: ProductUnitFormSchema,
  ProductCrkfs_GetFormJson: ProductCrkfsFormSchema,
  SysTCMSyndrome_GetFormJson: SysTCMSyndromeFormSchema,
  SysGlobalConfig_GetFormJson: SysGlobalConfigFormSchema,
  SysDiagnosis_GetFormJson: SysDiagnosisFormSchema,
  SysDiagnosis_SurgeryUpGetGridJson: SurgeryFormSchema,
  Ward_GetFormJson: WardFormSchema,
  SysWardRoom_GetFormJson: SysWardRoomFormSchema,
  SysWardBed_GetFormJson: SysWardBedFormSchema,
  PharmacyDepartment_GetFormJson: PharmacyDepartmentFormSchema,
  PharmacyDepartment_GetOpenMedicineFormJson:
    PharmacyDepartmentOpenMedicineFormSchema,
  PharmacyWindow_GetFormJson: PharmacyWindowFormSchema,
  ChargeCategory_GetFormJson: ChargeCategoryFormSchema,
  SysChargeClassification_GetFormJson: SysChargeClassificationFormSchema,
  SysChargeItem_GetFormJson: SysChargeItemFormSchema,
  SysChargeCategoryTypeRelation_GetFormJson:
    SysChargeCategoryTypeRelationFormSchema,
  SysMedicalOrderFrequency_GetFormJson: SysMedicalOrderFrequencyFormSchema,
  SysAgriInsuranceChargeCategory_GetFormJson:
    SysAgriInsuranceChargeCategoryFormSchema,
  SysMedicalRecordChargeCategory_GetFormJson:
    SysMedicalRecordChargeCategoryFormSchema,
  SysMedicine_GetFormJson: SysMedicineFormSchema,
  // dot-2469: {result: string|null} typed, thôi 'any'.
  SysMedicine_GetItemDetailsByCode: SysMedicineItemDetailsSchema,
  SysMedicine_GetKssById: SysMedicineKssFormSchema,
  MedicineSupplier_GetFormJson: MedicineSupplierFormSchema,
  AntibioticType_GetById: AntibioticTypeFormSchema,
  SysMedicineAuthority_GetFormJson: SysMedicineAuthorityFormSchema,
  SysMedicineAuthorityRelation_GetFormJson:
    SysMedicineAuthorityRelationFormSchema,
  Organize_GetFormJson: OrganizeFormSchema,
  Department_GetFormJson: DepartmentFormSchema,
  Staff_GetFormJson: StaffFormSchema,
  Duty_GetFormJson: DutyFormSchema,
  Role_GetFormJson: RoleFormSchema,
  User_GetFormJson: UserFormSchema,
  Module_GetFormJson: ModuleFormSchema,
  ModuleButton_GetFormJson: ModuleButtonFormSchema,
  Application_GetFormJson: ApplicationFormSchema,
  ItemsData_GetFormJson: ItemsDataFormSchema,
  ItemsType_GetFormJson: ItemsTypeFormSchema,
  Registor_GetRegistorForm: RegistorFormSchema,
  CommonLibrary_GetFormJson: SysMedicineFormSchema,
  // dot-2456 (review 53, A073/A074): object đơn {bbh}/{maxlsh}
  // typed ở trên, thôi 'any'.
  GzybBaseInfo_GetVer: GzybVerSchema,
  GzybBaseInfo_GetGzybItemCode_MaxLsh: GzybMaxLshSchema,
};

/**
 * dot-2373 (partial-fix325, verify365): khóa residual verify364 —
 * 52/52 action 'row' của allowlist (base-actions.ts) đã typed sau
 * dot-2372 nên record lỏng cũ không còn là fallback (export đã
 * gỡ hẳn ở dot-2379):
 * action 'row' mới thêm vào allowlist mà chưa khai schema typed
 * theo spec .NET sẽ bị chặn fail-closed thay vì lặng lẽ qua BFF
 * như bản ghi thật. Danh sách typed export để test khóa bằng đúng
 * danh sách action 'row' của cả hai allowlist (52, không trùng);
 * thêm action 'row' hợp lệ phải khai schema ở bảng trên và cập
 * nhật khóa test một cách có ý thức.
 */
export const BASE_TYPED_ROW_ACTIONS: readonly string[] = Object.freeze(
  Object.keys(BASE_TYPED_ROW_SCHEMAS),
);

/** Schema kind 'row' theo action: chỉ action đã đối chiếu spec mới có schema; ngoài bảng fail-closed. */
export function baseRowSchemaForAction(
  action: string,
): z.ZodType<unknown, z.ZodTypeDef, unknown> {
  return Object.hasOwn(BASE_TYPED_ROW_SCHEMAS, action)
    ? BASE_TYPED_ROW_SCHEMAS[action]
    : z.never();
}

// dot-2488 (review 63 slice 3, A295/A296): lưới đơn thuốc điện tử
// trả Paged(List<SysMedicineElectronicPrescriptionVO>) — VO đúng
// 21 property string (20 cột lưới Index gốc gồm oppoolFlag hidden
// + zt lọc), service select * Dzcf_CFYP_output QueryWithPage.
// Newtonsoft không bỏ null nên mọi property luôn có mặt, string
// null/trắng thật giữ nguyên (listTypeName '' formatter gốc thành
// Thuốc thang Đông y ở UI). Record lỏng cũ cho [{}]/
// {medListCodg:1}/{minPacCnt:10} qua như dòng thật rồi UI hiện
// cột rỗng giả; nay typed fail-closed tại BFF, passthrough field
// lạ, [] thật/paged 0 giữ nguyên.
export const SysMedicineElectronicPrescriptionGridRowSchema = z
  .object({
    medListCodg: nullableStr,
    natDrugNo: nullableStr,
    genname: nullableStr,
    prodname: nullableStr,
    regName: nullableStr,
    listType: nullableStr,
    listTypeName: nullableStr,
    specName: nullableStr,
    prdrName: nullableStr,
    aprvno: nullableStr,
    dosformName: nullableStr,
    minPacunt: nullableStr,
    minPacCnt: nullableStr,
    minPrepunt: nullableStr,
    poolareaNo: nullableStr,
    poolareaName: nullableStr,
    dualchnlFlag: nullableStr,
    oppoolFlag: nullableStr,
    begntime: nullableStr,
    endtime: nullableStr,
    zt: nullableStr,
  })
  .passthrough();

// dot-2424: registry typed cho kind 'paged'/'rows' theo action đã
// đối chiếu spec .NET (mẫu 'row' dot-2362..2373) — action ngoài
// bảng giữ BasePagedSchema/BaseRowsSchema cũ, không suy rộng.
const BASE_TYPED_PAGED_ROW_SCHEMAS: Record<
  string,
  z.ZodType<Record<string, unknown>, z.ZodTypeDef, unknown>
> = {
  // dot-2503 (review 68 slice 3, A408): lưới khoa dược trả
  // Paged(List<SysPharmacyDepartmentEntity>) (repo GetPagintionList
  // select * xt_yfbm lọc OrganizeId phiên, tìm yfbmCode/yfbmmc/py)
  // — cùng spec entity form 'row' dot-2367, không chặt hơn runtime
  // (OrganizeId/string nullable, yjbmjb byte 0..255 không siết
  // enum form, jsfs/px/LastModifyTime null thật).
  PharmacyDepartment_GetGridJson: PharmacyDepartmentFormSchema,
  PharmacyDepartment_GetOpenMedicineGridJson:
    PharmacyDepartmentOpenMedicineGridRowSchema,
  PharmacyWindow_GetWindowsInformation: PharmacyWindowGridRowSchema,
  // dot-2433 (review 32, A171): lưới phân loại phí phục hồi trả
  // List<RehabChargeClassificationEntity> mảng trần (repo lọc
  // OrganizeId==Org(r)) — cùng spec entity form 'row' dot-2364.
  RehabChargeClassification_GetRehabChargeClassificationList:
    RehabChargeClassificationFormSchema,
  // dot-2483 (review 62 slice 1, A165): lưới đăng ký truy cập trả
  // Paged(Safe(FindList zt='1' + OrganizeId phiên, tìm
  // RegName/RegCode/py)) — cùng spec entity form 'row' dot-2372,
  // accesskey z.never nên khóa lọt upstream bị fail-closed.
  Registor_GetRegistorList: RegistorFormSchema,
  // dot-2463 (review 55 slice 3, A176): lưới hạng mục phí phục
  // hồi trả List<RehabChargeItemVO> mảng trần (SQL kf_sfxm.* +
  // sfflName JOIN kf_sffl, lọc OrganizeId phiên) — cùng spec VO
  // form 'row' đã typed dot-2364.
  RehabChargeItem_GetRehabChargeItemList: RehabChargeItemFormSchema,
  // dot-2464 (review 56, A185): lưới đối chiếu hạng mục trả
  // List<RehabChargeItemComparisonVO> mảng trần, SQL list không
  // select OrganizeId/zt — spec lưới riêng ở trên.
  RehabChargeItemComparison_GetRehabChargeItemComparisonList:
    RehabChargeItemComparisonListRowSchema,
  // dot-2434 (review 33, A315): lưới cách dùng thuốc trả
  // Paged(List<SysMedicineUsageEntity>) (repo QueryWithPage
  // xt_ypyf) — cùng spec entity form 'row' đã typed.
  SysMedicineUsage_GetGridJson: SysMedicineUsageFormSchema,
  // dot-2435 (review 34, A300): lưới dạng bào chế trả
  // Paged(List<SysMedicineFormulationEntity>) (repo QueryWithPage
  // xt_ypjx) — cùng spec entity form 'row' đã typed.
  SysMedicineFormulation_GetGridJson: SysMedicineFormulationFormSchema,
  // dot-2436 (review 35, A309): lưới đơn vị thuốc trả
  // List<SysMedicineUnitEntity> mảng trần (repo GetList select *
  // xt_ypdw, không lọc zt) — cùng spec entity form 'row' đã typed.
  SysMedicineUnit_GetGridJson: SysMedicineUnitFormSchema,
  // dot-2437 (review 36, A292): lưới phân loại thuốc trả
  // Paged(List<SysMedicineClassificationEntity>) (repo
  // QueryWithPage xt_ypfl, lọc zt='1') — cùng spec entity form
  // 'row' đã typed.
  SysMedicineClassification_GetGridJson: SysMedicineClassificationFormSchema,
  // dot-2438 (review 37, A306): lưới phương thức nhập/xuất trả
  // List<SysMedicineStorageIOModeEntity> mảng trần (repo GetList
  // select * xt_ypcrkfs, tìm crkfsmc/crkfsCode) — cùng spec
  // entity form 'row' đã typed.
  SysMedicineStorageIOMode_GetGridJson: SysMedicineStorageIOModeFormSchema,
  // dot-2439 (review 38, A319/A322): lưới dân tộc/quốc tịch trả
  // List<SysNationEntity>/List<SysNationalityEntity> mảng trần
  // (repo GetList select * xt_mz/xt_gj, tìm Code/mc) — cùng spec
  // entity form 'row' đã typed.
  SysNation_GetGridJson: SysNationFormSchema,
  SysNationality_GetGridJson: SysNationalityFormSchema,
  // dot-2440 (review 39 lát 2, A200): lưới vai trò trả
  // Paged(List<SysRoleEntity>) (RoleApp.GetPagintionList, lọc
  // OrganizeId org session/'*') — cùng spec entity form 'row'
  // đã typed dot-2371.
  Role_GetGridJson: RoleFormSchema,
  // dot-2441 (review 40, A112): lưới nút chức năng trả
  // List<SysModuleButtonVO> mảng trần (entity + IsOpenToOrg bit,
  // SysModuleDmnService.GetMenuButtonListByTopOrg) — cùng spec
  // entity form 'row' đã typed dot-2371, passthrough IsOpenToOrg.
  ModuleButton_GetGridJson: ModuleButtonFormSchema,
  // dot-2446 (review 46, A383): lưới chức vụ trả
  // IList<SysDutyEntity> mảng trần (repo GetList select *
  // Sys_Duty, tìm Name/Code, không lọc zt) — cùng spec entity
  // form 'row' đã typed dot-2370.
  Duty_GetGridJson: DutyFormSchema,
  // dot-2447 (review 47, A420): lưới đơn vị sản phẩm trả
  // Paged(List<WzUnitEntity>) (repo FindList wz_unit, tìm name,
  // sort name asc, không lọc zt) — cùng spec entity form 'row'
  // đã typed dot-2364.
  ProductUnit_GetUnitGridJson: ProductUnitFormSchema,
  // dot-2448 (review 48, A417): lưới loại sản phẩm trả TreeRow
  // mảng trần (IQueryable wz_type, TreeFilter theo name) — spec
  // TreeRow typed ở trên.
  ProductType_GetTypeGridJson: ProductTypeGridRowSchema,
  // dot-2449 (review 49, A414): lưới phương thức nhập/xuất trả
  // Paged(List<WzCrkfsEntity>) (repo FindList wz_crkfs, tìm
  // crkfsmc, sort crkfsmc asc, không lọc zt) — cùng spec entity
  // form 'row' đã typed dot-2364.
  ProductCrkfs_GetCrkfsGridJson: ProductCrkfsFormSchema,
  // dot-2450 (review 50, A389): lưới loại từ điển trả TreeRow
  // mảng trần (SysItemsRepo.GetList, TreeFilter Name/Code) —
  // spec TreeRow typed ở trên.
  ItemsType_GetTreeGridJson: ItemsTypeGridRowSchema,
  // dot-2470 (review 58, A386): lưới mục từ điển VO/entity
  // mảng trần — spec typed ở trên.
  ItemsData_GetGridJson: ItemsDataGridRowSchema,
  // dot-2451 (review 51, A490): lưới chứng hậu Đông y trả Paged
  // (List<SysTCMSyndromeEntity>, lọc OrganizeId='*' hoặc org
  // phiên, tìm zhCode/zhmc/py), AllowEdit không phải property
  // entity (formatter gốc suy từ OrganizeId) nên passthrough.
  // dot-2502: spec lưới riêng OrganizeId không trắng + zhId
  // identity dương đúng lọc SQL/runtime, form row giữ nullable.
  SysTCMSyndrome_GetGridJson: SysTCMSyndromeGridRowSchema,
  // dot-2452 (review 52, A494): lưới phòng bệnh trả
  // Paged(List<SysWardRoomVO>, lọc OrganizeId phiên, tìm
  // bfCode/bfNo/bqCode) — spec VO typed ở trên.
  SysWardRoom_GetGridJson: SysWardRoomGridRowSchema,
  // dot-2453 (review 52, A500): lưới khu bệnh trả Paged
  // (List<SysWardEntity>, lọc OrganizeId org phiên, tìm
  // bqCode/bqmc/py, JOIN Sys_Staff.Name vào kzr_gh/hsz_gh/
  // kfzlsz_gh) — cùng spec entity form 'row' đã typed dot-2366.
  Ward_GetGridJson: WardFormSchema,
  // dot-2454 (review 52, A458): lưới cấu hình toàn cục trả
  // IList<SysGlobalConfigEntity> mảng trần (repo GetList
  // select * Sys_GlobalConfig, tìm Name/Code, sort CreateTime
  // desc, không lọc zt) — cùng spec entity form 'row' đã typed
  // dot-2365.
  SysGlobalConfig_GetGridJson: SysGlobalConfigFormSchema,
  // dot-2455 (review 53, A021/A029/A033/A034): 7 lưới đối mã
  // Combination typed ở trên — hệ thống thuốc/vật tư
  // SysMedicineVO, hạng mục SysChargeItemEntity, đối chiếu
  // danh mục MldzxxVO, BHYT mảng trần G_yb_*VO.
  Combination_GetYpxxList: SysMedicineFormSchema,
  Combination_GetClxxList: SysMedicineFormSchema,
  Combination_GetXmxxList: SysChargeItemFormSchema,
  Combination_GetMldzxxList: CombinationMldzxxRowSchema,
  Combination_GetYpypxxList: CombinationYbYpxxRowSchema,
  Combination_GetYbclxxList: CombinationYbClxxRowSchema,
  Combination_GetYbxmxxList: CombinationYbXmxxRowSchema,
  // dot-2456 (review 53, A074): lưới danh mục BHYT trả
  // Paged(List<G_yb_mluCommon_Info>) — spec VO typed ở trên.
  GzybBaseInfo_CatalogueData: GzybCatalogueRowSchema,
  // dot-2457 (review 53, CommonLibrary A035/A041/A042/A043/
  // A044): lưới thư viện chung + trang danh mục cùng entity
  // còn record lỏng — spec gốc: CommonLibrary_GetGridJson
  // Paged(List<SysMedicineVO>) (CommonLibraryDmnService SQL
  // xt_yp_base/xt_ypsx_base, cột không select giữ default
  // null/0, Newtonsoft phát đủ property như form 'row'
  // dot-2369), ChargeCategory_GetTreeGridJson TreeRow(entity
  // xt_sfdl(_base)) mảng trần, SysChargeItem_GetGridJson
  // Paged(List<SysChargeItemVO : SysChargeItemEntity>),
  // SysMedicalOrderFrequency_GetGridJson
  // List<SysMedicalOrderFrequencyEntity> mảng trần — cùng
  // spec entity/VO form 'row' đã typed, passthrough field
  // cây/VO phụ (level/sfdlMc/isSynch...).
  CommonLibrary_GetGridJson: SysMedicineFormSchema,
  // dot-2469 (review 57, A465): lưới danh mục thuốc
  // Paged(List<SysMedicineVO>) (GetPaginationList xt_yp,
  // sort CreateTime desc) — cùng spec VO form 'row' dot-2369,
  // trước đây record lỏng dù bản CommonLibrary đã typed.
  SysMedicine_GetGridJson: SysMedicineFormSchema,
  ChargeCategory_GetTreeGridJson: ChargeCategoryGridRowSchema,
  SysChargeItem_GetGridJson: SysChargeItemGridRowSchema,
  SysMedicalOrderFrequency_GetGridJson: SysMedicalOrderFrequencyFormSchema,
  // dot-2461 (review 55, A332): lưới giường bệnh trả
  // Paged(List<SysWardBedVO : SysWardBedEntity> + bqmc/bfNo,
  // lọc OrganizeId phiên + tổ chức y tế, tìm cwCode/cwmc) —
  // cùng spec VO form 'row' đã typed dot-2366.
  SysWardBed_GetGridJson: SysWardBedFormSchema,
  // dot-2485 (review 62 slice 3, A446): lưới quan hệ loại phí
  // Paged(IList<GetSfDlMc>, repo GetList left join dlmc) — spec
  // lưới typed ở trên.
  SysChargeCategoryTypeRelation_GetGridJson:
    SysChargeCategoryTypeRelationGridSchema,
  // dot-2480 (review 61 slice 1, A443/A462): lưới phân loại BH
  // nông nghiệp/phí bệnh án trả Paged(IList<entity xt_nbsfdl/
  // xt_basfdl>, repo GetList select * lọc OrganizeId phiên, tìm
  // dlCode/dlmc/py, sort CreateTime desc) — cùng spec entity
  // form 'row' đã typed.
  SysAgriInsuranceChargeCategory_GetGridJson:
    SysAgriInsuranceChargeCategoryFormSchema,
  SysMedicalRecordChargeCategory_GetGridJson:
    SysMedicalRecordChargeCategoryFormSchema,
  // dot-2462 (review 55, A449): lưới phân loại phí trả TreeRow
  // (entity xt_sffl + id/parentId/isLeaf/expanded/hasChildren)
  // mảng trần — spec TreeRow typed ở trên.
  SysChargeClassification_GetTreeGridJson:
    SysChargeClassificationGridRowSchema,
  // dot-2465 (review 56 slice 2, A281/A288): lưới ủy quyền
  // thuốc List<SysMedicineAuthorityVO> mảng trần + lưới nhân
  // viên quan hệ Paged(List<SysStaffVO>) — spec VO typed ở trên.
  SysMedicineAuthority_GetGridJson: SysMedicineAuthorityGridRowSchema,
  SysMedicineAuthorityRelation_GetGridJson:
    SysMedicineAuthorityRelationStaffRowSchema,
  // dot-2466 (review 56 slice 3, A246/A455): lưới phẫu thuật
  // trả Paged(List<SurgeryEntity>) (repo QueryWithPage xt_ssm,
  // tìm ssm/ssmc/pym, sort id desc) và lưới chẩn đoán trả
  // Paged(List<SysDiagnosisEntity>) (QueryWithPage xt_zd lọc
  // OrganizeId '*'/org phiên) — cùng spec entity form 'row'
  // đã typed dot-2365.
  SysDiagnosis_SurgeryGetGridJson: SurgeryFormSchema,
  SysDiagnosis_GetGridJson: SysDiagnosisFormSchema,
  // dot-2471 (review 58 slice 2, A396): lưới nhà cung cấp thuốc
  // trả Paged(List<SysMedicineSupplierEntity>, repo select *
  // xt_ypgys lọc OrganizeId phiên, tìm gysmc/gysCode/py, sort
  // CreateTime desc) — cùng spec entity form 'row' đã typed
  // dot-2369.
  MedicineSupplier_GetGridJson: MedicineSupplierFormSchema,
  // dot-2488 (review 63 slice 3, A295): lưới đơn thuốc điện tử
  // Paged(List<SysMedicineElectronicPrescriptionVO> 21 string).
  SysMedicineElectronicPrescription_GetGridJson:
    SysMedicineElectronicPrescriptionGridRowSchema,
  // dot-2494 (review 65 slice 3, A362): lưới ứng dụng trả
  // IList<SysApplicationEntity> mảng trần (repo GetList
  // IQueryable().ToList(), gồm cả vô hiệu) — cùng spec entity
  // form 'row' đã typed dot-2372.
  Application_GetGridJson: ApplicationFormSchema,
  // dot-2497 (review 66 slice 3, A359): lưới loại kháng sinh
  // trả IList<SysMedicineAntibioticTypeEntity> mảng trần
  // (repo GetValidListByOrg select đủ 12 cột xt_kssType,
  // zt='1' + OrganizeId phiên) — cùng spec entity form 'row'
  // đã typed dot-2369.
  AntibioticType_SelectGridList: AntibioticTypeFormSchema,
};

// dot-2457 (review 53): CommonLibrary_GetPcSelectJson trả
// List<{id=yzpcCode, text=yzpcmc}> (GetOrderFrequencyList org
// session) — hai cột string nullable, passthrough field lạ.
export const CommonLibraryPcSelectRowSchema = z
  .object({
    id: nullableStr,
    text: nullableStr,
  })
  .passthrough();

// dot-2469 (review 57, A276/A465): spec list họ SysMedicine
// còn lỏng/'any' — GetEmpowermentPharmacyDepartment
// List<SysPharmacyDepartmentVEntity> (V_S_xt_yfbm, yjbmjb
// byte), 3 floating BHYT IList<GzybybItemCodeVO>/
// IList<GzybNameCodeVO> (id int, ybxj decimal non-nullable)/
// IList<GzxnhybItemCodeVO> (repo catch/thiếu keyword trả
// null — schema rows nullable giữ null, xem
// BASE_NULLABLE_ROWS_ACTIONS), GetItemDetailsByCode
// {result: string|null} (FirstOrDefault<string> code
// Sys_ItemsDetail). Record lỏng/'any' cũ cho {}/sai kiểu qua
// như dữ liệu thật; nay typed fail-closed, passthrough.
export const SysPharmacyDepartmentVRowSchema = z
  .object({
    yfbmId: entityInt,
    yfbmmc: nullableStr,
    yfbmCode: nullableStr,
    OrganizeId: nullableStr,
    mzzybz: nullableStr,
    yjbmjb: z.number().int().min(0).max(255),
    ksCode: nullableStr,
    zt: nullableStr,
  })
  .passthrough();

export const SysMedicineYbFloatingRowSchema = z
  .object({
    ypmc: nullableStr,
    ybdm: nullableStr,
    gg: nullableStr,
    ycmc: nullableStr,
    ypxz: nullableStr,
    ybxz: nullableStr,
    py: nullableStr,
    ybdj: entityDecimal.nullable(),
    gjybdm: nullableStr,
    jxmc: nullableStr,
    pzwh: nullableStr,
  })
  .passthrough();

export const SysMedicineYbNameRowSchema = z
  .object({
    id: entityInt,
    xmmc: nullableStr,
    pym: nullableStr,
    ybxj: entityDecimal,
    dfybdm: nullableStr,
    gjybdm: nullableStr,
    lx: nullableStr,
    gg: nullableStr,
    dw: nullableStr,
    dj: nullableStr,
    pzwh: nullableStr,
    sccj: nullableStr,
    dfxmmc: nullableStr,
  })
  .passthrough();

export const SysMedicineXnhFloatingRowSchema = z
  .object({
    name: nullableStr,
    code: nullableStr,
    dosageForm: nullableStr,
    isBase: nullableStr,
  })
  .passthrough();


// dot-2497 (review 66 slice 3, A359 liên quan): select loại
// kháng sinh trả {id: Id + "|" + qxjb, text: typeName}
// (GetListByParentId zt='1' + OrganizeId phiên; qxjb null
// thành "Id|", typeName nullable) — record lỏng cũ cho {}/
// id thiếu "|"/text số qua như options thật rồi UI lặng lẽ
// bỏ dòng thành select rỗng giả / tách cha sai.
export const AntibioticTypeSelectRowSchema = z
  .object({
    id: nonBlankStr.refine(
      (v) => /^[^|]+\|/.test(v.trim()),
      'mã loại kháng sinh không hợp lệ',
    ),
    text: nullableStr,
  })
  .passthrough();

const BASE_TYPED_ROWS_SCHEMAS: Record<
  string,
  z.ZodType<Record<string, unknown>, z.ZodTypeDef, unknown>
> = {
  PharmacyWindow_PharmacyDepartmentList: PharmacyDepartmentFormSchema,
  ChargeCategory_GetTreeSelectJson: ChargeCategoryTreeNodeSchema,
  // dot-2446 (review 46): Node chức vụ typed ở trên.
  Duty_GetDutyList: DutyListNodeSchema,
  // dot-2511 (review71 slice2, A058/A062): Node khu bệnh của khoa
  // strict typed ở trên.
  Department_GetWardInfo: DepartmentWardNodeSchema,
  // dot-2472 (review 58 slice 3, A437/A438/A201): cây quyền +
  // cây vai trò List<Node> mảng trần — spec Node typed ở trên.
  RoleAuthorize_GetPermissionTree: RoleAuthorizePermissionNodeSchema,
  Role_GetRoleList: RoleListNodeSchema,
  // dot-2447 (review 47, A420): select đơn vị sản phẩm trả
  // List<WzUnitEntity> mảng trần (IQueryable zt="1") — cùng spec
  // entity form 'row' đã typed dot-2364.
  ProductUnit_GetProductUnitSelectJson: ProductUnitFormSchema,
  // dot-2448 (review 48, A418): select Cấp trên trả Node(Id, name,
  // Id, parentId) mảng trần (IQueryable zt="1") — spec Node typed
  // ở trên.
  ProductType_GetPatientTreeSelectJson: ProductTypeTreeNodeSchema,
  // dot-2450 (review 50, A390/A090): select Cấp trên + cây trái
  // loại từ điển trả Node mảng trần (GetValidList zt="1") — spec
  // Node typed ở trên.
  ItemsType_GetTreeSelectJson: ItemsTypeTreeNodeSchema,
  ItemsType_GetTreeJson: ItemsTypeTreeJsonNodeSchema,
  // dot-2470 (review 58, A386 liên quan): select mục từ điển
  // {id:Code|EnumYpsx int,text:Name} — spec typed ở trên.
  ItemsData_GetSelectJson: ItemsDataSelectRowSchema,
  // dot-2452 (review 52, A495): select Khu bệnh/Khoa của form
  // phòng bệnh trả Node mảng trần — spec Node typed ở trên.
  SysWardBed_GetWardBindSelect: WardBindSelectNodeSchema,
  Department_GetTreeSelectJson: DepartmentTreeSelectNodeSchema,
  // dot-2453 (review 52, A501): select nhân viên phụ trách khu
  // bệnh trả List<Getcz> mảng trần — spec WardHeadRow typed ở
  // trên (gh/Name/zc).
  Ward_Selectzccx: WardHeadRowSchema,
  // dot-2457 (review 53): select tần suất mặc định mrpc của
  // form thuốc/vật tư thư viện chung — spec {id,text} ở trên.
  CommonLibrary_GetPcSelectJson: CommonLibraryPcSelectRowSchema,
  // dot-2462 (review 55, A450): select Phân loại cấp trên trả
  // Node mảng trần (GetValidList zt="1") — spec Node typed ở
  // trên.
  SysChargeClassification_GetTreeSelectJson:
    SysChargeClassificationTreeNodeSchema,
  // dot-2464 (review 56, A183/A182): lookup phục hồi =
  // GetRehabChargeItemList List<RehabChargeItemVO> (cùng spec
  // form 'row' dot-2364), lookup HIS = List<SysChargeItemVO>
  // Rehabilitation — spec typed ở trên.
  RehabChargeItemComparison_GetRehabBindSelect: RehabBindSelectRowSchema,
  RehabChargeItemComparison_GetHisBindSelect: RehabHisBindSelectRowSchema,
  // dot-2465 (review 56 slice 2, A283/A288): lưới phải
  // GetGridQx List<RelationVO> phẳng + cây Form
  // GetAuthorityList List<Node> — spec VO/Node typed ở trên.
  SysMedicineAuthorityRelation_GetGridQx:
    SysMedicineAuthorityRelationQxRowSchema,
  SysMedicineAuthorityRelation_GetAuthorityList:
    SysMedicineAuthorityRelationNodeSchema,
  // dot-2467 (review 57 slice 1, Project): cây Node + chi tiết
  // ProjectZbVO + Mx ProjectMxVO + ứng viên XmandYp + gốc
  // {Id,Name} — spec typed ở trên.
  Project_TreeViewdata: ProjectTreeNodeSchema,
  Project_GetMlByKmdm: ProjectZbRowSchema,
  Project_GetProjectMx: ProjectMxRowSchema,
  Project_GetXmandYp: ProjectCandidateRowSchema,
  Project_GetSjdm: ProjectRootRowSchema,
  // dot-2468 (review 57, A240): tỉ lệ BHYT List<ShybBrxzblVo>
  // mảng trần — spec VO typed ở trên.
  SysChargeItem_GetYbbxblData: SysChargeItemYbbxblRowSchema,
  // dot-2469 (review 57, A276/A465): select/list họ
  // SysMedicine typed — mrpc {id,text} như CommonLibrary,
  // mryf IList<SysMedicineUsageEntity>, GetAllYfbm
  // IList<SysPharmacyDepartmentEntity> (GetEffectiveList),
  // GetEmpowerment List<VEntity>, 3 floating BHYT IList<VO>
  // nullable (repo trả null khi bảng vắng/thiếu keyword).
  SysMedicine_GetPcSelectJson: CommonLibraryPcSelectRowSchema,
  SysMedicine_GetUsageFloat: SysMedicineUsageFormSchema,
  SysMedicine_GetAllYfbm: PharmacyDepartmentFormSchema,
  SysMedicine_GetEmpowermentPharmacyDepartment:
    SysPharmacyDepartmentVRowSchema,
  SysMedicine_GetFloatingYPXXJson: SysMedicineYbFloatingRowSchema,
  SysMedicine_GetYbName: SysMedicineYbNameRowSchema,
  SysMedicine_GetFloatingYPXNHXXJson: SysMedicineXnhFloatingRowSchema,
  // dot-2471 (review 58 slice 2, A397): select Tổ chức trả Node
  // mảng trần — spec Node typed ở trên.
  Organize_GetChildTreeSelectJson: OrganizeChildTreeSelectNodeSchema,
  // dot-2480 (review 61 slice 1, A444/A463 liên quan): select
  // phân loại BH nông nghiệp/phí bệnh án trả IList<entity> mảng
  // trần (GetValidList zt="1", lọc OrganizeId phiên/ScopeOrg) —
  // cùng spec entity form 'row' đã typed.
  SysAgriInsuranceChargeCategory_GetListSelectJson:
    SysAgriInsuranceChargeCategoryFormSchema,
  SysMedicalRecordChargeCategory_GetListSelectJson:
    SysMedicalRecordChargeCategoryFormSchema,
  // dot-2481 (review 61, A310): select đơn vị thuốc trả
  // List<SysMedicineUnitEntity> mảng trần (repo GetValidList
  // select * xt_ypdw zt='1', tìm ypdwmc) — cùng spec entity
  // form 'row' đã typed.
  SysMedicineUnit_GetListSelectJson: SysMedicineUnitFormSchema,
  // dot-2499 (review 67 slice 2, A471/A472): selector phân loại
  // thuốc trả List<SysMedicineClassificationEntity> mảng trần
  // (repo GetValidList select * xt_ypfl zt='1', tìm
  // ypflCode/ypflmc/py) — cùng spec entity form 'row' đã typed.
  SysMedicineClassification_GetListSelectJson:
    SysMedicineClassificationFormSchema,
  // dot-2489 (review 64 slice 1, A297): cây cách dùng liên quan
  // List<Node> mảng trần — spec Node typed ở trên.
  SysMedicineFormulation_GetDosageTree:
    SysMedicineFormulationDosageTreeNodeSchema,
  // dot-2500 (review 67 slice 3, A474): select dạng bào chế trả
  // IList<SysMedicineFormulationEntity> mảng trần (repo
  // GetValidList select * xt_ypjx zt='1', tìm jxCode/jxmc/py,
  // order py) — cùng spec entity form 'row' đã typed.
  SysMedicineFormulation_GetListSelectJson:
    SysMedicineFormulationFormSchema,
  // dot-2484 (review62 slice2, A348/A344): cây chọn người dùng
  // trả List<Node> mảng trần — spec Node typed ở trên.
  User_GetSysUserSelectorTree: UserSelectorTreeNodeSchema,
  // dot-2497 (review 66 slice 3): select {id:Id|qxjb,text}
  // — spec typed ở trên.
  AntibioticType_GetSelectJson: AntibioticTypeSelectRowSchema,
  // dot-2512 (review71 A111/A117): Node checkbox tổ chức ủy
  // quyền — spec typed ở trên.
  Organize_GetAuthOrganizeList: OrganizeAuthNodeSchema,
};

// dot-2469: repo floating BHYT trả null thật (bảng danh mục
// vắng/tổ chức rỗng/keyword rỗng) khác [] không khớp — giữ
// null qua BFF để UI cảnh báo đúng (medicine-bhyt nullResult),
// không biến thành rỗng giả; dòng trong mảng vẫn typed.
const BASE_NULLABLE_ROWS_ACTIONS = new Set([
  'SysMedicine_GetFloatingYPXXJson',
  'SysMedicine_GetYbName',
  'SysMedicine_GetFloatingYPXNHXXJson',
]);

export const BASE_TYPED_PAGED_ROW_ACTIONS: readonly string[] = Object.freeze(
  Object.keys(BASE_TYPED_PAGED_ROW_SCHEMAS),
);

export const BASE_TYPED_ROWS_ACTIONS: readonly string[] = Object.freeze(
  Object.keys(BASE_TYPED_ROWS_SCHEMAS),
);

/** Schema kind 'paged' theo action: typed nếu đã đối chiếu spec, còn lại BasePagedSchema. */
export function basePagedSchemaForAction(
  action: string,
): z.ZodType<unknown, z.ZodTypeDef, unknown> {
  return Object.hasOwn(BASE_TYPED_PAGED_ROW_SCHEMAS, action)
    ? makeBasePagedSchema(
        z.array(BASE_TYPED_PAGED_ROW_SCHEMAS[action]) as z.ZodType<
          Record<string, unknown>[],
          z.ZodTypeDef,
          unknown
        >,
      )
    : BasePagedSchema;
}

/** Schema kind 'rows' theo action: typed nếu đã đối chiếu spec, còn lại BaseRowsSchema. */
export function baseRowsSchemaForAction(
  action: string,
): z.ZodType<unknown, z.ZodTypeDef, unknown> {
  if (!Object.hasOwn(BASE_TYPED_ROWS_SCHEMAS, action)) return BaseRowsSchema;
  const rows = z.array(BASE_TYPED_ROWS_SCHEMAS[action]);
  return BASE_NULLABLE_ROWS_ACTIONS.has(action) ? rows.nullable() : rows;
}

const GetTokenDataSchema = z.object({ token: z.string().min(1) }).passthrough();

export class BaseApiError extends Error {
  readonly code: number | string;
  readonly subCode?: string;
  constructor(message: string, code: number | string, subCode?: string) {
    super(message);
    this.name = 'BaseApiError';
    this.code = code;
    this.subCode = subCode;
  }
}

/**
 * dot-3064 (quyết định senior, pilot DeleteForm khóa ZZFAKE không
 * tồn tại): upstream trả FAIL nghiệp vụ 40004 nhưng BFF map mọi
 * lỗi thành 502 gateway — sai ngữ nghĩa, đọc như hạ tầng hỏng.
 * Chỉ action *_DeleteForm + code 40004 -> 400 (giữ nguyên sub_msg
 * ở caller); không dùng 404 vì 40004 còn gồm từ chối nghiệp vụ
 * khác (đang dùng/trùng) không phân biệt chắc chắn được. Lỗi hệ
 * thống 20000/mạng/BAD_SCHEMA/HTTP giữ 502.
 * dot-3069 (pilot live 76-100, vòng 91/100): cùng sai ngữ nghĩa ở
 * Application_AuthAllOrganize + User_Disabled/EnabledAccount —
 * FAIL nghiệp vụ 40004 không sub_code (Fail/FailedException phía
 * Base) bị map 502. Mở rộng cho mọi action với guard sub_code của
 * dot-3068: 40004 kèm sub_code hệ thống/xác thực
 * (IDENTITY_SIG_INVALID, TOKEN_*, SYS_GET_ORGANIZATIONAL_FAILURE,
 * *_IS_REQUIRED) vẫn 502, không che lỗi hạ tầng thành lỗi client.
 * dot-3074 (pilot fix vòng 26/32, quyết định senior tự approve):
 * riêng "Không tìm thấy vai trò/tài khoản" là không-tìm-thấy chắc
 * chắn (thông điệp cố định của SysRoleDmnService/UserRoleAuth/
 * BaseController.UserStaff) nên 404 đúng ngữ nghĩa thay 400 chung
 * hoặc 502 ở route trực tiếp; chỉ khi 40004 không sub_code, lỗi
 * kết nối/hệ thống (20000/mạng/BAD_SCHEMA/HTTP, Error thường kể
 * cả trùng thông điệp) giữ 502, FAIL nghiệp vụ khác giữ 400.
 */
const ROLE_ACCOUNT_NOT_FOUND =
  /^Không tìm thấy (?:vai trò|tài khoản)(?=$|[\s.])/;

export function baseBffErrorStatus(
  action: string,
  e: unknown,
): 400 | 404 | 502 {
  void action;
  if (
    !(e instanceof BaseApiError) ||
    e.code !== 40004 ||
    e.subCode?.trim()
  ) {
    return 502;
  }
  return ROLE_ACCOUNT_NOT_FOUND.test(e.message.trim()) ? 404 : 400;
}

interface BaseEnvelope {
  code: number;
  msg?: string | null;
  sub_code?: string | null;
  sub_msg?: string | null;
  data?: unknown;
}

/**
 * Mẫu 3 S2 (nối label-s3): backend HOSP.API còn ném nguyên văn
 * "Phân loại sở thuộc không đúng định dạng." khi fjCode không
 * parse được (BaseController.Settlement.cs, ChargeCategory_
 * SubmitForm) — nhãn cột fjmc/fjCode ở Next đã là "Nhóm phân
 * loại phí" nên message backend hiển thị phải map cùng nhãn,
 * tránh 2 tên cho 1 trường. Chỉ đổi chuỗi hiển thị tại điểm
 * message backend vào BFF/UI; key fjmc/fjCode, giá trị và
 * payload/API giữ nguyên, message khác giữ nguyên văn.
 */
export function mapBaseBackendDisplayMessage(message: string): string {
  return message.split('Phân loại sở thuộc').join('Nhóm phân loại phí');
}

/** Message lỗi từ envelope: sub_msg (chi tiết nghiệp vụ) trước, msg dự phòng,
 * rỗng cả hai thì giữ sub_code/mã để còn chẩn đoán được (dot-467). */
export function baseEnvelopeErrorMessage(env: {
  code: number;
  msg?: string | null;
  sub_code?: string | null;
  sub_msg?: string | null;
}): string {
  const subMsg = typeof env.sub_msg === 'string' ? env.sub_msg.trim() : '';
  if (subMsg) return mapBaseBackendDisplayMessage(subMsg);
  const msg = typeof env.msg === 'string' ? env.msg.trim() : '';
  if (msg) return mapBaseBackendDisplayMessage(msg);
  const subCode = typeof env.sub_code === 'string' ? env.sub_code.trim() : '';
  if (subCode) return `Thao tác thất bại (${subCode})`;
  return env.code === 20000
    ? 'Lỗi hệ thống, vui lòng thử lại sau'
    : `Lỗi nghiệp vụ (mã ${env.code})`;
}

/**
 * Unwrap envelope HOSP.API (kể cả dạng bọc {httpStatus,message,busData} của
 * BaseAPI nếu qua gateway): code != 10000 throw BaseApiError giữ nguyên
 * sub_msg/sub_code (trừ nhãn backend cũ của fjmc, xem
 * mapBaseBackendDisplayMessage); data null trả null (đọc form/list rỗng thật — ack ghi
 * được guard riêng ở baseAckError); data sai schema throw generic.
 */
export function parseBaseEnvelope<T>(json: unknown, dataSchema: z.ZodType<T, z.ZodTypeDef, unknown>): T {
  if (!json || typeof json !== 'object' || Array.isArray(json)) {
    throw new BaseApiError('Dữ liệu trả về không đúng định dạng', 'BAD_SCHEMA');
  }
  const outer = json as Record<string, unknown>;
  const wrappedStatus = (outer['httpStatus'] ?? outer['HttpStatus']) as number | undefined;
  if (typeof wrappedStatus === 'number' && wrappedStatus >= 400) {
    // dot-2110: message trắng/object không chặn Message thật phía sau.
    const wrappedMsg = [outer['message'], outer['Message']].find(
      (v): v is string => typeof v === 'string' && !!v.trim(),
    );
    throw new BaseApiError(
      typeof wrappedMsg === 'string' && wrappedMsg.trim()
        ? mapBaseBackendDisplayMessage(wrappedMsg.trim())
        : `Lỗi máy chủ (mã ${wrappedStatus})`,
      `HTTP_${wrappedStatus}`,
    );
  }
  const envJson: unknown =
    'busData' in outer ? outer['busData'] : 'BusData' in outer ? outer['BusData'] : json;
  if (!envJson || typeof envJson !== 'object' || Array.isArray(envJson)) {
    throw new BaseApiError('Dữ liệu trả về không đúng định dạng', 'BAD_SCHEMA');
  }
  const env = envJson as BaseEnvelope;
  if (typeof env.code !== 'number') {
    throw new BaseApiError('Dữ liệu trả về không đúng định dạng', 'BAD_SCHEMA');
  }
  if (env.code !== 10000) {
    throw new BaseApiError(
      baseEnvelopeErrorMessage(env),
      env.code,
      typeof env.sub_code === 'string' && env.sub_code.trim() ? env.sub_code.trim() : undefined,
    );
  }
  if (env.data == null) return null as T;
  const parsed = dataSchema.safeParse(env.data);
  if (!parsed.success) {
    throw new BaseApiError('Dữ liệu trả về không đúng định dạng', 'BAD_SCHEMA');
  }
  return parsed.data;
}

/**
 * Guard thành công giả cho ack ghi (dot-467): mọi action ghi BaseController
 * trả Ok({message}) kèm code 10000, nên ack false/null/thiếu là hệ thống
 * không xác nhận — không được báo thành công. Riêng ReportManagement_*:
 * domain SysReportDmnService trả "" khi thành công và chuỗi lỗi (trùng mã,
 * "Chỉ được bật một báo cáo!", ex.Message) khi thất bại, backend bọc nguyên
 * vào Ok(isSuccess) kèm code 10000 — message khác rỗng ở nhóm này là LỖI.
 * (SysMedicine_SubmitForm message chứa cảnh báo ủy quyền một phần vẫn là
 * lưu thuốc thành công — không chặn, UI hiện nguyên văn.)
 */
export function baseAckError(action: string, data: unknown): string | null {
  const result = (data as { result?: unknown } | null)?.result;
  if (result === false || result == null) {
    return 'Thao tác không thành công (hệ thống không xác nhận kết quả)';
  }
  if (
    action.startsWith('ReportManagement_') &&
    result &&
    typeof result === 'object' &&
    typeof (result as Record<string, unknown>).message === 'string' &&
    ((result as Record<string, unknown>).message as string).trim() !== ''
  ) {
    return mapBaseBackendDisplayMessage(
      ((result as Record<string, unknown>).message as string).trim(),
    );
  }
  return null;
}

const BASE_TIMEOUT_MS = 30000;

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * POST HOSP.API giữ nguyên ngữ nghĩa transport cũ của ApiClient (timeout
 * 30s, retry đúng 1 lần khi mạng/timeout/HTTP 5xx, không retry lỗi nghiệp
 * vụ) nhưng parse envelope bằng parseBaseEnvelope để không mất sub_msg.
 * dot-2882 (review157 X-04/X-09): body dạng factory được gọi lại
 * mỗi attempt — envelope Base đã ký identitySig phải dựng
 * envelope/nonce mới cho retry, vì attempt đầu có thể đã tới
 * backend tiêu nonce (dedupe replay dot-2866) rồi response mới
 * mất/5xx/JSON hỏng; gửi lại cùng nonce sẽ bị từ chối
 * IDENTITY_SIG_INVALID dù request hợp lệ. dot-2897: GetToken
 * nay cũng ký bffNonce/bffSig nên cũng truyền factory dựng
 * body/nonce mới mỗi attempt như envelope Base.
 */
async function postBase<T>(
  path: string,
  body: unknown | (() => unknown),
  dataSchema: z.ZodType<T, z.ZodTypeDef, unknown>,
): Promise<T> {
  const url = `${hospApiUrl()}${path}`;
  let lastError: unknown = null;
  for (let attempt = 0; attempt <= 1; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), BASE_TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(typeof body === 'function' ? (body as () => unknown)() : body),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (!res.ok) {
        if (res.status >= 500 && attempt < 1) {
          lastError = new BaseApiError(`HTTP ${res.status}`, `HTTP_${res.status}`);
          await sleep(300);
          continue;
        }
        throw new BaseApiError(`HTTP ${res.status}`, `HTTP_${res.status}`);
      }
      let json: unknown;
      try {
        json = await res.json();
      } catch {
        if (attempt < 1) {
          lastError = new BaseApiError('Dữ liệu trả về không đúng định dạng', 'BAD_SCHEMA');
          await sleep(300);
          continue;
        }
        throw new BaseApiError('Dữ liệu trả về không đúng định dạng', 'BAD_SCHEMA');
      }
      return parseBaseEnvelope(json, dataSchema);
    } catch (e) {
      clearTimeout(timer);
      if (e instanceof BaseApiError) throw e;
      lastError =
        e instanceof Error && e.name === 'AbortError'
          ? new BaseApiError('Hết thời gian chờ phản hồi', 'TIMEOUT')
          : new BaseApiError(friendlyErrorMessage(e, 'Lỗi mạng'), 'NETWORK');
      if (attempt < 1) {
        await sleep(300);
        continue;
      }
      throw lastError;
    }
  }
  throw lastError instanceof Error ? lastError : new BaseApiError('Lỗi không xác định', 'UNKNOWN');
}

interface BaseTokenStore {
  cached: { token: string; expiresAtMs: number } | null;
  inFlight: Promise<string> | null;
}
const tokenStore: BaseTokenStore = (() => {
  const g = globalThis as Record<symbol, BaseTokenStore | undefined>;
  const key = Symbol.for('his-next.base-token-store');
  g[key] ??= { cached: null, inFlight: null };
  return g[key];
})();

export function baseTokenCacheValid(nowMs: number, expiresAtMs: number): boolean {
  return expiresAtMs - nowMs > TOKEN_REFRESH_BEFORE_MS;
}

export function isBaseTokenInvalidError(e: unknown): boolean {
  // dot-467: envelope có sub_code thì chỉ TOKEN_IS_EXPIRED mới là token hết
  // hạn (Authorize chặn trước khi action chạy — retry không ghi trùng);
  // lỗi nghiệp vụ khác dù message nhắc token cũng không retry.
  const subCode = (e as { subCode?: unknown } | null)?.subCode;
  if (typeof subCode === 'string' && subCode) return subCode === 'TOKEN_IS_EXPIRED';
  // dot-2058: throw non-Error (mảng ['token invalid']/object
  // toString giả/bool) không qua String(e) khớp giả rồi retry
  // ghi; chỉ Error.message/chuỗi thật mới xét (mẫu dot-2057).
  const msg = e instanceof Error ? e.message : typeof e === 'string' ? e : '';
  return /token/i.test(msg) && /(không hợp lệ|hết hạn|invalid|expired|bắt buộc|required)/i.test(msg);
}

export async function getBaseToken(): Promise<string> {
  // dot-2897: production thiếu secret hợp lệ thì không xin
  // token unsigned (kể cả khi còn token cache) — cùng cổng
  // IDENTITY_CONFIG với callBase dot-2813.
  const identitySecretError = productionIdentitySecretError();
  if (identitySecretError) {
    throw new BaseApiError(identitySecretError, 'IDENTITY_CONFIG');
  }
  if (tokenStore.cached && baseTokenCacheValid(Date.now(), tokenStore.cached.expiresAtMs)) {
    return tokenStore.cached.token;
  }
  tokenStore.inFlight ??= (async () => {
    const passwordMd5 = createHash('md5').update(svcNextjsPassword(), 'utf-8').digest('hex');
    const account = svcNextjsAccount();
    const res = await postBase(
      '/api/Auth/GetToken',
      // dot-2897: factory — retry transport dựng bffNonce/
      // bffSig/Timestamp mới, không gửi lại nonce đã tiêu.
      () => buildGetTokenBody(account, passwordMd5, BASE_TOKEN_TYPE),
      GetTokenDataSchema,
    );
    if (!res?.token) throw new BaseApiError('Không lấy được mã truy cập dịch vụ', 'TOKEN_EMPTY');
    tokenStore.cached = { token: res.token, expiresAtMs: Date.now() + BASE_TOKEN_CACHE_MS };
    return res.token;
  })().finally(() => {
    tokenStore.inFlight = null;
  });
  return tokenStore.inFlight;
}

function invalidateBaseToken(token: string): void {
  if (tokenStore.cached?.token === token) tokenStore.cached = null;
}

export interface BaseCallContext {
  identity: BaseIdentity;
  organizeId: string;
}

export type BaseResultKind = 'paged' | 'rows' | 'row' | 'ack' | 'any';

/** Gọi 1 action BaseController theo contract dot-147; kind quyết schema chuẩn hóa. */
export async function callBase(
  action: string,
  payload: Record<string, unknown>,
  ctx: BaseCallContext,
  kind: BaseResultKind,
): Promise<unknown> {
  // dot-2813 (X-04/X-09): production thiếu BFF_SESSION_SECRET hợp
  // lệ thì chặn tại callBase trước token/fetch — dot-2807 chỉ chặn
  // dispatch /api/base nên caller trực tiếp (doi-mat-khau,
  // visit-num) vẫn gửi envelope unsigned ở production. Dispatch
  // giữ 502 IDENTITY_CONFIG riêng; caller trực tiếp nhận
  // BaseApiError code IDENTITY_CONFIG -> 502 ở route của chúng.
  const identitySecretError = productionIdentitySecretError();
  if (identitySecretError) {
    throw new BaseApiError(identitySecretError, 'IDENTITY_CONFIG');
  }
  // dot-2373: 'row' ngoài bảng typed chặn trước upstream — không gửi
  // token dịch vụ + identity tới action chưa đối chiếu spec (BFF
  // allowlist là cổng đầu, đây là lưới thứ hai cho caller trực tiếp).
  if (kind === 'row' && !Object.hasOwn(BASE_TYPED_ROW_SCHEMAS, action)) {
    throw new BaseApiError('Dữ liệu trả về không đúng định dạng', 'BAD_SCHEMA');
  }
  // dot-2084: schema chọn theo kind, T=unknown là OUTPUT, input unknown (mẫu post dot-2081) — không cast.
  const schema: z.ZodType<unknown, z.ZodTypeDef, unknown> =
    kind === 'paged'
      ? basePagedSchemaForAction(action)
      : kind === 'rows'
        ? baseRowsSchemaForAction(action)
        : kind === 'row'
          ? baseRowSchemaForAction(action).nullable()
          : kind === 'ack'
            ? BaseAckSchema
            : Object.hasOwn(BASE_TYPED_ANY_SCHEMAS, action)
              ? BASE_TYPED_ANY_SCHEMAS[action]
              : z.unknown();
  const token = await getBaseToken();
  const run = async (t: string): Promise<unknown> => {
    const data = await postBase(
      `/api/Base/${action}`,
      // dot-2882: factory — mỗi attempt transport một
      // envelope/nonce mới (xem postBase), kể cả retry sau
      // token-hết-hạn ở dưới vốn đã dựng lại qua run(fresh).
      () => buildBaseEnvelope(payload, t, ctx.identity, ctx.organizeId, new Date(), action),
      schema,
    );
    if (kind === 'ack') {
      const ackErr = baseAckError(action, data);
      if (ackErr) throw new BaseApiError(ackErr, 'ACK_NOT_CONFIRMED', 'ACK_NOT_CONFIRMED');
    }
    return data;
  };
  try {
    return await run(token);
  } catch (e) {
    if (!isBaseTokenInvalidError(e)) throw e;
    invalidateBaseToken(token);
    const fresh = await getBaseToken();
    return run(fresh);
  }
}
