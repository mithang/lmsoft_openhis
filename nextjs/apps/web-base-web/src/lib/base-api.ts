import { friendlyErrorMessage } from '@his-next/i18n';
import { createHash } from 'node:crypto';
import { types } from 'node:util';
import { z } from 'zod';
import type { OperatorModel } from '@his-next/shared-types';
import {
  hospApiUrl,
  productionIdentitySecretError,
  svcNextjsAccount,
  svcNextjsPassword,
} from './env';
import {
  getTokenSigFields,
  identitySigFields,
  stripClientIdentitySignature,
} from './identity-sig';
import { hasUnsafeUpstreamJsonText } from './json-body';

// dot-3382: re-export để caller/test khóa hợp đồng ký tại một
// đầu mối (mẫu web-base-hosp base-api chứa cả hai hàm này).
export { identityPayloadHash, stripClientIdentitySignature } from './identity-sig';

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
 * dot-3382: envelope + Auth/GetToken ký identitySig/bffSig v2
 * (lib/identity-sig.ts) khi BFF_SESSION_SECRET tường minh >=32
 * được đặt — backend 5333 verify khi cùng secret đặt phía đó;
 * chưa đặt thì staged unsigned như cũ (production chặn
 * IDENTITY_CONFIG). Residual staging: .env.local của app còn
 * secret mặc định dev nên chưa ký — parent đặt secret >=32
 * trùng phía backend/hosp (không ghi secret vào repo).
 */

export const BASE_TOKEN_TYPE = 'base.api';
export const BASE_TOKEN_CACHE_MS = 15 * 60 * 1000;
const TOKEN_REFRESH_BEFORE_MS = 60_000;

export interface BaseIdentity {
  userCode: string;
  userName: string;
}

/**
 * dot-3382 (mẫu web-base-hosp dot-2842 X-09): tập ký tự
 * ẩn/control phải gỡ khỏi identity — backend IdentitySigVerifier
 * từ chối identity chứa các ký tự này khi verify bật (hai
 * userCode nhìn giống hệt, khác identity backend). Tập khớp
 * isHiddenIdentityCodePoint phía hosp/backend.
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

function cleanIdentity(identity: BaseIdentity): BaseIdentity {
  const clean = (v: unknown) =>
    typeof v === 'string'
      ? [...v]
          .filter((ch) => !isHiddenIdentityCodePoint(ch.codePointAt(0) ?? 0))
          .join('')
          .trim()
      : '';
  // userCode >128 ký tự là bất thường -> rỗng để guard phía
  // trên fail-closed thay vì gửi danh tính dài tùy ý xuống
  // envelope; userName cắt 256 code point (trần backend verify).
  const userCode = clean(identity.userCode);
  return {
    userCode: [...userCode].length > 128 ? '' : userCode,
    userName: [...clean(identity.userName)].slice(0, 256).join(''),
  };
}

export function identityFromOperator(operator: OperatorModel): BaseIdentity {
  // dot-2050: identity object/bool/không hữu hạn -> '' (guard ghi
  // chặn) thay '[object Object]' gửi xuống backend; số hữu hạn giữ.
  // dot-3382: gỡ ký tự ẩn/control + trim hai đầu như backend
  // UserCode(r).Trim()/IsCleanIdentity — identity đệm trắng ký
  // nguyên văn thì chữ ký khớp nhưng verify từ chối, và hai danh
  // tính ký khác nhau cùng một identity backend.
  const str = (v: unknown) =>
    typeof v === 'string' ? v : typeof v === 'number' && Number.isFinite(v) ? String(v) : '';
  return cleanIdentity({
    userCode: str(operator.userCode),
    userName: str(operator.userName),
  });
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

/** Khóa envelope/identity (thường hóa) client không được khai kèm biến thể
 * hoa-thường: backend .NET bind JSON không phân biệt hoa-thường nên
 * `organizeid`/`TOKEN` cạnh khóa canonical là trùng khóa mơ hồ (dot-523,
 * CARRY dot-517 #4 — defense-in-depth tại builder, sanitize đã bỏ trước). */
const BASE_ENVELOPE_FIELDS = new Set([
  'appid', 'token', 'tokentype', 'timestamp', 'organizeid', 'usercode', 'username',
]);

/**
 * Payload trước, envelope + identity sau: client không ghi đè
 * được. dot-3382: cắt identitySig/identityNonce client mọi
 * hoa-thường/cấp lồng tại nguồn envelope, rồi ký identitySig v2
 * (lib/identity-sig.ts, mẫu web-base-hosp X-04/X-09) ràng action
 * đích + identity đã làm sạch + OrganizeId đã trim + Timestamp
 * + nonce mới + hash payload hiệu lực — callBase truyền action
 * thật (Home_GetVisitNum, Organize_*...); caller trực tiếp
 * không truyền thì ràng chuỗi rỗng. Chưa có secret mạnh thì
 * không sig lẫn nonce (staged unsigned như cũ).
 */
export function buildBaseEnvelope(
  payload: Record<string, unknown>,
  token: string,
  identity: BaseIdentity,
  organizeId: string,
  now = new Date(),
  action = '',
): Record<string, unknown> {
  const filtered: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(payload)) {
    // Vòng 14 S3 (LC-036): lớp cắt envelope này trước đây xóa nốt
    // `appid` mà sanitize vừa giữ cho Organize_GetAuthOrganizeList,
    // nên backend không bao giờ nhận mã ứng dụng và checkstate
    // luôn 0 giả. Chỉ action đó được giữ appid chuỗi (tham số
    // nghiệp vụ gốc Areas, không phải identity); mọi action khác
    // và biến thể hoa-thường của khóa envelope còn lại vẫn bị cắt.
    if (
      action === 'Organize_GetAuthOrganizeList' &&
      k.toLowerCase() === 'appid' &&
      typeof v === 'string'
    ) {
      filtered[k] = v;
      continue;
    }
    // Vòng 70 S4: biến thể gạch dưới/khoảng trắng/dấu chấm của
    // khóa envelope (organize_id, " token ") và khóa prototype
    // (Constructor) còn lọt spread nguyên văn upstream.
    // Vòng 73 S4: chuẩn hóa NFKC/Cf như quét secret dưới đây
    // nên khóa envelope/prototype dạng toàn chiều hoặc chèn
    // ký tự vô hình cũng bị cắt, không spread nguyên văn.
    const normalizedKey = foldSecretKey(normalizeScanKey(k));
    if (
      normalizedKey === 'proto' ||
      normalizedKey === 'constructor' ||
      normalizedKey === 'prototype' ||
      normalizedKey === 'definegetter' ||
      normalizedKey === 'definesetter' ||
      normalizedKey === 'lookupgetter' ||
      normalizedKey === 'lookupsetter' ||
      BASE_ENVELOPE_FIELDS.has(normalizedKey)
    ) {
      continue;
    }
    filtered[k] = v;
  }
  const rest = stripClientIdentitySignature(filtered);
  const clean = cleanIdentity(identity);
  const org = organizeId.trim();
  const timestamp = formatBaseTimestamp(now);
  return {
    ...rest,
    OrganizeId: org,
    Token: token,
    TokenType: BASE_TOKEN_TYPE,
    Timestamp: timestamp,
    userCode: clean.userCode,
    userName: clean.userName,
    ...identitySigFields(clean, org, timestamp, action, rest),
  };
}

export interface GetTokenBody {
  Account: string;
  Password: string;
  TokenType: string;
  Timestamp: string;
  bffNonce?: string;
  bffSig?: string;
}

/**
 * Body Auth/GetToken; ký bffSig khi có secret mạnh (backend
 * VerifyGetToken yêu cầu khi BFF_SESSION_SECRET đặt phía 5333,
 * mẫu web-base-hosp dot-2897), staged đúng 4 khóa khi chưa.
 */
export function buildGetTokenBody(
  account: string,
  passwordMd5: string,
  tokenType: string,
  now: Date = new Date(),
): GetTokenBody {
  const timestamp = formatBaseTimestamp(now);
  return {
    Account: account,
    Password: passwordMd5,
    TokenType: tokenType,
    Timestamp: timestamp,
    ...getTokenSigFields(account, passwordMd5, tokenType, timestamp),
  };
}

// Vòng 67 S4: đóng residual vòng 66 — baseapi.ts/catalog.ts đã
// chốt khóa bí mật vòng 64–66 nhưng file này chưa có chốt nào
// nên mọi schema .passthrough() dưới đây (dòng lỏng dùng chung,
// cây chọn, selector, lưới, form, ack, any) vẫn cho khóa
// secret/token/password/apiKey/authorization/cookie non-null,
// mọi biến thể hoa-thường/gạch dưới/gạch nối kể cả lồng trong
// trường lạ/mảng, lọt nguyên văn vào object BFF. Spec .NET đã
// đối chiếu ở các vòng typed trước: entity/VO/Node/ack các họ
// này không có trường bí mật, riêng form người dùng backend
// Safe cắt password/secretkey/accesskey nên chỉ null/thiếu mới
// là thật. Nay gắn quét fail-closed ngay sau mọi
// .passthrough() cùng tập khóa vòng 64–66 cộng accesskey:
// non-null kể cả chuỗi rỗng/0/false fail tường minh thay giữ
// nguyên văn hay giả rỗng; [] rỗng thật, 0/null thật và trường
// lạ không phải bí mật giữ nguyên. Riêng GetTokenDataSchema:
// token dịch vụ cấp ngoài đúng khóa canonical là hợp lệ duy
// nhất, khóa bí mật khác kèm theo vẫn fail.
const SECRET_KEYS = new Set([
  'token',
  'accesstoken',
  'refreshtoken',
  'userpassword',
  'usersecretkey',
  'password',
  'passwd',
  'secretkey',
  'secret',
  'appsecret',
  'clientsecret',
  'privatekey',
  'accesskey',
  'apikey',
  'xapikey',
  'authorization',
  'cookie',
  'setcookie',
  'sessionid',
]);
// Vòng 68 S4: exact-match còn sót biến thể hậu tố (accessKey
// ở họ chưa có trong tập, authToken/newPassword/passwordHash/
// jwtSecret/userPwd/sessionId/proxyAuthorization/sessionCookie
// và khóa đệm khoảng trắng) — chính sách users.ts vòng 52 đã
// coi các hậu tố này nhạy cảm nên nay so khóa theo chứa/hậu tố
// như users.ts, riêng cờ mustChangePassword bool thật giữ
// nguyên. Cùng quét này chốt khóa __proto__/constructor/
// prototype mọi cấp (zod bỏ lặng __proto__ cấp object khai
// báo nên quét hậu kiểm không thấy, phải quét cả input trước
// parse và prototype bị đổi), lỗ mảng thưa
// lồng trong trường lạ (forEach bỏ qua lỗ, JSON thành null
// giả) và giá trị không phải JSON (hàm/symbol/BigInt/số không
// hữu hạn/object không thuần) — []/0/null thật giữ nguyên.
// Vòng 70 S4: khóa prototype chỉ exact-match nên biến thể
// Constructor/__defineGetter__/đệm khoảng trắng vẫn lọt
// passthrough; chuẩn hóa bỏ gạch dưới/gạch nối/khoảng trắng/
// dấu chấm rồi so tập như envelope-strip vòng 69.
const UNSAFE_KEYS = new Set([
  'proto',
  'constructor',
  'prototype',
  'definegetter',
  'definesetter',
  'lookupgetter',
  'lookupsetter',
]);
// Vòng 73 S4: đồng bộ quét secret NFKC/Cf vòng 72
// (envelope-strip/json-body) sang client này — chuẩn hóa cũ
// chỉ hạ hoa-thường + bỏ dấu phân cách ASCII nên khóa bí mật/
// prototype dạng Unicode tương thích (toàn chiều/ô tròn/chữ
// toán học) hoặc chèn ký tự định dạng vô hình (zero-width/
// word joiner/gạch mềm) vẫn lọt passthrough, và họ bí mật nằm
// giữa tên khóa (awsSecretAccessKey, userCredentials,
// authCookieValue, userSession, userJwt, csrf,
// connectionString, decryptionKey) chưa bị chốt vì chính sách
// cũ mới xét tiền tố/hậu tố. Nay chuẩn hóa NFKC + bỏ ký tự
// định dạng/biến thể, họ bí mật xét chứa trong tên (riêng
// secretary là chức danh thật, phần sau secretary vẫn xét);
// tokenType/mustChangePassword/secretaryName/sortKey/rowKey và
// []/0/null thật giữ nguyên, khóa bí mật chỉ null/thiếu là thật.
function normalizeScanKey(key: string): string {
  return foldConfusables(
    key
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[\p{Cf}\u{fe00}-\u{fe0f}\u{e0100}-\u{e01ef}_\-\s.]+/gu, ''),
  );
}
// Vòng 74 S4: NFKC không gấp ký tự đồng dạng Cyrillic/Hy Lạp
// (tоken với о Cyrillic, pаssword, cоnstructor, nаme trùng
// name) nên chuẩn hóa gấp các ký tự nhìn giống Latin về Latin;
// khóa tiếng Việt (Latin mở rộng) không bị ảnh hưởng.
const CONFUSABLE_TO_LATIN: Record<string, string> = {
  '\u0430': 'a', '\u0435': 'e', '\u043e': 'o', '\u0440': 'p',
  '\u0441': 'c', '\u0445': 'x', '\u0443': 'y', '\u043a': 'k',
  '\u043c': 'm', '\u043d': 'h', '\u0442': 't', '\u0432': 'b',
  '\u0455': 's', '\u0456': 'i', '\u0458': 'j', '\u04bb': 'h',
  '\u0501': 'd', '\u03b1': 'a', '\u03b5': 'e', '\u03b9': 'i',
  '\u03ba': 'k', '\u03bd': 'v', '\u03bf': 'o', '\u03c1': 'p',
  '\u03c4': 't', '\u03c5': 'u', '\u03c7': 'x', '\u03c9': 'w',
  '\u017f': 's', '\u0131': 'i',
};
function foldConfusables(text: string): string {
  return [...text].map((ch) => CONFUSABLE_TO_LATIN[ch] ?? ch).join('');
}
// Vòng 74 S4: dạng gấp riêng cho xét họ bí mật — bỏ dấu tổ
// hợp (tóken, mậtKhẩu -> matkhau) và mọi dấu phân cách còn
// lại (access/token, identity/sig). Không dùng cho trùng
// khóa: khóa map tiếng Việt khác dấu thanh (bàn/bán) là hai
// khóa thật khác nhau.
function foldSecretKey(normalized: string): string {
  // Vòng 76 S4: gấp cả chữ số/@/$ thay chữ (leet t0ken,
  // passw0rd, s3cret, ap1key, c00kie, sess10nId, c0de,
  // organize1d) — dạng gấp cũ giữ nguyên chữ số nên khóa bí
  // mật/điều khiển viết leet lọt mọi chốt vòng 64–75.
  return normalized
    .normalize('NFD')
    .replace(/[\p{Mn}\p{Me}]+/gu, '')
    .replace(/[013457@$]/g, (ch) => LEET_TO_LETTER[ch] ?? ch)
    .replace(/[^\p{L}\p{N}]+/gu, '');
}
const LEET_TO_LETTER: Record<string, string> = {
  '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't',
  '@': 'a', '$': 's',
};
function isAsciiKey(key: string): boolean {
  for (let i = 0; i < key.length; i += 1) {
    if (key.charCodeAt(i) > 0x7f) return false;
  }
  return true;
}

const SECRET_KEY_SUBSTRINGS = [
  'token',
  'secret',
  'apikey',
  'accesskey',
  'privatekey',
  'masterkey',
  'sshkey',
  'gpgkey',
  'pgpkey',
  'authkey',
  'signingkey',
  'encryptionkey',
  'decryptionkey',
  'cipherkey',
  'authorization',
  'cookie',
  'session',
  'credential',
  'bearer',
  'jwt',
  'csrf',
  'xsrf',
  'connectionstring',
  'passwd',
  // Vòng 74 S4: họ bí mật còn thiếu.
  'passphrase',
  'passcode',
  'totp',
  'matkhau',
  'privkey',
  'mnemonic',
  'seedphrase',
  'verificationcode',
  'authcode',
  'resetcode',
  // Vòng 76 S4: họ bí mật còn thiếu — pwd giữa tên (pwdHash),
  // otp giữa tên (userOtpCode), pin/mfa/2fa/authenticator/
  // hmac, mã khôi phục/dự phòng, câu trả lời bảo mật, chữ ký
  // số/mã bảo mật/khóa bí mật/khóa riêng/mã xác nhận tiếng
  // Việt, license/product/activation key-code, magic/reset
  // link, vé Kerberos, assertion SAML/client.
  'pwd',
  'otpcode',
  'otpvalue',
  'pincode',
  'pinvalue',
  'mfa',
  'twofactor',
  '2fa',
  'authenticator',
  'hmac',
  'recoverycode',
  'backupcode',
  'securityanswer',
  'chukyso',
  'mabaomat',
  'khoabimat',
  'khoarieng',
  'maxacnhan',
  'licensekey',
  'productkey',
  'activationkey',
  'activationcode',
  'invitecode',
  'magiclink',
  'resetlink',
  'kerberosticket',
  'samlassertion',
  'clientassertion',
];
function isUnsafeKey(key: string): boolean {
  return UNSAFE_KEYS.has(foldSecretKey(normalizeScanKey(key)));
}
function isSecretKey(key: string): boolean {
  const normalized = normalizeScanKey(key);
  // Miễn trừ chỉ cho dạng Latin gốc: mustChangePаssword/
  // tokenTýpe ngụy trang đồng dạng/dấu tổ hợp không được
  // hưởng miễn trừ của cờ thật.
  const lower = key.toLowerCase();
  if (
    (normalized === 'mustchangepassword' && lower.includes('password')) ||
    (normalized === 'tokentype' &&
      lower.includes('token') &&
      lower.includes('type'))
  ) {
    return false;
  }
  const folded = foldSecretKey(normalized);
  const rest = folded.startsWith('secretary')
    ? folded.slice('secretary'.length)
    : folded;
  return (
    SECRET_KEYS.has(folded) ||
    folded.includes('password') ||
    folded.endsWith('pwd') ||
    // otp chỉ ở biên tên (otp/userOtp/otpCode): footprint/
    // hotpot chứa otp giữa từ thường là trường thật.
    folded === 'otp' ||
    folded.startsWith('otp') ||
    folded.endsWith('otp') ||
    // Vòng 76 S4: pin ở cuối tên (userPin/maPin) là mã PIN;
    // pinyin/shippingCode chứa pin giữa từ thường giữ nguyên.
    /pin\d*$/.test(folded) ||
    SECRET_KEY_SUBSTRINGS.some((word) => rest.includes(word))
  );
}
// Vòng 75 S4: trùng chỉ khác hoa-thường (userId/UserId
// operator) chỉ là thật khi hai giá trị bằng nhau; lệch nhau
// ({message:'', Message:'Trùng mã'}, {total:1, Total:999}) là
// payload mơ hồ, khóa đọc được che khóa còn lại thành giá trị
// giả. So sâu giá trị JSON (quá sâu/vòng tham chiếu coi
// như lệch — fail-closed), []/0/null bằng nhau
// giữ nguyên.
function sameJsonValue(a: unknown, b: unknown, depth = 0): boolean {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') {
    return Number.isNaN(a) && Number.isNaN(b);
  }
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (depth > 64) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) return false;
  if (Array.isArray(a) && Array.isArray(b) && a.length !== b.length) return false;
  const bRec = b as Record<string, unknown>;
  return aKeys.every(
    (key) =>
      Object.prototype.hasOwnProperty.call(b, key) &&
      sameJsonValue((a as Record<string, unknown>)[key], bRec[key], depth + 1),
  );
}
// Vòng 77 S4: cặp alias cây thật ParentId (entity nguyên văn)
// / parentId (TreeRow) lệch nhau đúng spec gốc — nút neo tổ
// chức ParentId='org-top' + parentId=null, gốc nhóm thu phí
// ParentId=0/null + parentId=null, con ParentId=1 +
// parentId='1' — nên luật trùng hoa-thường vòng 75 chặn oan
// (fixture vòng 57). Miễn trừ hẹp đúng hai khóa đó khi
// parentId null (entity chuỗi/số nguyên/null) hoặc bằng dạng
// chuỗi của ParentId; lệch thật/biến thể ngụy trang vẫn fail.
function isTreeParentAlias(
  firstKey: string,
  firstValue: unknown,
  key: string,
  value: unknown,
): boolean {
  const pair =
    (firstKey === 'ParentId' && key === 'parentId') ||
    (firstKey === 'parentId' && key === 'ParentId');
  if (!pair) return false;
  const entity = firstKey === 'ParentId' ? firstValue : value;
  const tree = firstKey === 'parentId' ? firstValue : value;
  if (tree === null) {
    return (
      entity === null ||
      typeof entity === 'string' ||
      (typeof entity === 'number' && Number.isSafeInteger(entity))
    );
  }
  return (
    typeof tree === 'string' &&
    tree.trim().length > 0 &&
    (typeof entity === 'string' ||
      (typeof entity === 'number' && Number.isSafeInteger(entity))) &&
    String(entity) === tree
  );
}
// Vòng 82 S4: surrogate lẻ phía response — envelope-strip
// vòng 71 đã ném cho Data gửi đi và quét văn bản upstream
// json-body vòng 74 chốt ở đường postBase, nhưng quét dùng
// chung này chưa xét chuỗi nên JSON "\ud800" qua ApiClient
// res.json vẫn qua schema typed/passthrough ra trình duyệt
// thành ký tự thay thế giả. Chuỗi/khóa surrogate lẻ mọi cấp
// là issue fail-closed; cặp surrogate thật (emoji), tiếng
// Việt có dấu và []/0/null/false thật giữ nguyên.
// Vòng 83 S4: ký tự điều khiển/bidi/vô hình phía response —
// envelope-strip vòng 71-73 và json-body đã chốt khóa đệm
// trắng/rỗng/điều khiển/Cf phía gửi/body, nhưng quét này mới
// xét surrogate lẻ (vòng 82) nên chuỗi "\u0000"/"\u202e" và
// khóa " name "/""/"na\u200bme" vẫn qua passthrough ra trình
// duyệt thành chữ giả/đảo chiều hiển thị/trường thiếu giả.
// Chuỗi chốt điều khiển C0 (trừ tab/xuống dòng thật), DEL/C1,
// bidi override/isolate, zero-width space/word joiner/BOM;
// khóa chốt rỗng/đệm trắng/điều khiển/Cf như envelope-strip.
// Tab/xuống dòng ghi chú, ZWJ emoji ghép, khóa map khoảng
// trắng trong và []/0/null/false thật giữ nguyên.
// Vòng 84 S4: tập vô hình vòng 83 còn sót phần lớn Cf
// (gạch mềm, dấu bidi, toán tử vô hình, định dạng bỏ dùng,
// chú thích liên dòng, ký tự thẻ) cùng vô hình Mn/Lo
// (U+034F, đệm Hangul/Khmer) và noncharacter mà khóa đã
// chốt toàn bộ Cf, tập ẩn danh tính đã gồm — hai tên/mã
// nhìn giống hệt khác chuỗi thật vẫn qua passthrough. Nay
// giá trị chuỗi chốt mọi Cf trừ ZWNJ/ZWJ thật, vô hình
// Mn/Lo trên và noncharacter; tab/xuống dòng, ZWNJ tên Ba
// Tư, biến thể trình bày emoji và []/0/null/false giữ.
// Vòng 90 S4: dãy grapheme hỏng — VS15/VS16 giữ cho trình
// bày emoji nhưng không xét ký tự gốc nên "Kinh\ufe0f" nhìn
// như "Kinh" mà khác chuỗi thật; dấu tổ hợp mồ côi đầu
// chuỗi/sau khoảng trắng không có gốc; modifier màu da và
// keycap U+20E3 sau chữ thường, chỉ báo vùng lẻ/thừa không
// thành cờ, ZWNJ/ZWJ ở biên/sau khoảng trắng/chồng nhau đều
// là dãy hỏng hiển thị/so khớp giả. Tiếng Việt NFD (dấu có
// gốc), emoji thật (VS sau gốc pictographic, keycap số,
// modifier sau gốc emoji, cờ cặp RI, ZWJ/ZWNJ giữa ký tự)
// giữ nguyên.
// Vòng 91 S4: khối Specials còn sót U+FFFC (giữ chỗ đối
// tượng nhúng) và U+FFFD (ký tự thay thế giải mã hỏng) —
// tên/mã chứa chúng là dữ liệu hỏng mã hóa hiển thị �/
// trống hình như chữ thật; dấu tổ hợp mới chốt mồ côi đầu
// chuỗi/sau khoảng trắng nên đặt sau dấu câu/ký hiệu/
// emoji/chỉ báo vùng/modifier/keycap vẫn trôi nổi chấm
// vòng, so khớp lệch lặng. Nay cả hai là dãy hỏng; dấu
// sau gốc chữ/số/dấu chồng (tiếng Việt NFD) giữ nguyên.
// Vòng 92 S4: dấu tổ hợp sau VS15/16 vẫn qua vì VS là Mn
// nên được tính là gốc dấu chồng, và sau dấu bao Me cũng
// trôi nổi không gốc chữ; ZWJ/ZWNJ mới xét biên/khoảng
// trắng nên kề dấu câu/chữ số/ký hiệu, trộn chữ với emoji,
// ZWNJ giữa emoji, ZWJ trước cờ RI/keycap đều vô hình
// thừa; thành phần tóc emoji U+1F9B0–U+1F9B3 đứng một
// mình/không sau ZWJ của gốc người hay VS sau tóc là dãy
// emoji hỏng. Nay các dạng trên là dãy hỏng; tiếng Việt
// NFD chồng dấu, emoji thật (gia đình, cờ cầu vồng/cướp
// biển, người+tóc kể cả modifier, keycap, cờ cặp RI),
// ZWNJ Ba Tư, ZWJ giữa chữ/virama Indic giữ nguyên.
// Vòng 93 S4: tóc sau ZWJ của gốc Modifier_Base không
// phải người (tay/chân/tai/trẻ em/em bé/người già),
// keycap thiếu VS16, dấu tổ hợp Latin trùng trong cùng
// cụm và ZWJ trước đầu lâu/cầu vồng/dấu chuyển giới ngoài
// cờ cướp biển/cầu vồng/chuyển giới đều là dãy hỏng; tóc
// người/đàn ông/đàn bà kể cả modifier, keycap đủ VS16,
// dấu chồng khác nhau (tiếng Việt NFD) và ba cờ trên giữ.
function hasBrokenGrapheme(text: string): boolean {
  const chars = [...text];
  // Vòng 93 S4: dấu đã thấy trong cụm grapheme hiện tại để
  // chốt dấu Latin trùng; ký tự không phải dấu mở cụm mới.
  let clusterMarks = new Set<number>();
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    const code = ch.codePointAt(0) ?? 0;
    if (!/\p{M}/u.test(ch)) clusterMarks = new Set<number>();
    const prev = i > 0 ? chars[i - 1] : undefined;
    const prevCode = prev?.codePointAt(0) ?? -1;
    const next = i + 1 < chars.length ? chars[i + 1] : undefined;
    const nextCode = next?.codePointAt(0) ?? -1;
    if (code === 0xfffc || code === 0xfffd) return true;
    // Vòng 92 S4: tóc emoji chỉ hợp lệ ngay sau ZWJ của
    // gốc người (Emoji_Modifier_Base, có thể kèm modifier
    // màu da trước ZWJ); còn lại là thành phần mồ côi.
    if (code >= 0x1f9b0 && code <= 0x1f9b3) {
      // Vòng 93 S4: gốc tóc chỉ là người/đàn ông/đàn bà
      // (modifier màu da tùy chọn trước ZWJ); tay/chân/tai/
      // trẻ em/em bé/người già cũng là Modifier_Base nhưng
      // không có dãy tóc thật.
      let rootCode = i >= 2 ? (chars[i - 2].codePointAt(0) ?? -1) : -1;
      if (rootCode >= 0x1f3fb && rootCode <= 0x1f3ff) {
        rootCode = i >= 3 ? (chars[i - 3].codePointAt(0) ?? -1) : -1;
      }
      if (
        prevCode !== 0x200d ||
        (rootCode !== 0x1f9d1 && rootCode !== 0x1f468 && rootCode !== 0x1f469)
      ) {
        return true;
      }
      continue;
    }
    if (code >= 0x1f1e6 && code <= 0x1f1ff) {
      // Cờ là cặp RI: dãy RI độ dài lẻ để lại một ô chữ giả.
      if (!(prevCode >= 0x1f1e6 && prevCode <= 0x1f1ff)) {
        let run = 0;
        while (
          i + run < chars.length &&
          (chars[i + run].codePointAt(0) ?? 0) >= 0x1f1e6 &&
          (chars[i + run].codePointAt(0) ?? 0) <= 0x1f1ff
        ) {
          run += 1;
        }
        if (run % 2 === 1) return true;
      }
      continue;
    }
    if (code === 0xfe0e || code === 0xfe0f) {
      const keycap =
        code === 0xfe0f &&
        prev !== undefined &&
        /[0-9#*]/.test(prev) &&
        nextCode === 0x20e3;
      if (
        !keycap &&
        // Vòng 98 S4: VS chỉ hợp lệ sau gốc Emoji trình
        // bày chữ (Emoji_Presentation=false: ❤ ☀ © 🏳);
        // gốc đã trình bày emoji (🔥 😀 🏴 🦽, kể cả tóc
        // vòng 92) thêm VS16 là vô hình thừa, VS15 đòi
        // glyph chữ không tồn tại — dãy hỏng nhìn như gốc.
        !(
          prev !== undefined &&
          // Gốc keycap số/#/* cũng là Emoji trình bày chữ
          // nhưng chỉ hợp lệ trong dãy keycap đủ U+20E3.
          !/[0-9#*]/.test(prev) &&
          /\p{Emoji}/u.test(prev) &&
          !/\p{Emoji_Presentation}/u.test(prev)
        )
      ) {
        return true;
      }
      continue;
    }
    if (code >= 0x1f3fb && code <= 0x1f3ff) {
      if (
        !(prev !== undefined && /\p{Emoji_Modifier_Base}/u.test(prev))
      ) {
        return true;
      }
      continue;
    }
    if (code === 0x200c || code === 0x200d) {
      // Vòng 92 S4: ZWNJ chỉ nối chữ/dấu thật (Ba Tư,
      // Indic); ZWJ hoặc nối chữ/dấu thật hoặc nối dãy
      // emoji (gốc pictographic/modifier/VS15/16 trước,
      // pictographic sau — cờ RI/modifier/keycap/VS sau
      // ZWJ không phải dãy thật). Kề dấu câu/chữ số/ký
      // hiệu/khoảng trắng/biên hay trộn chữ với emoji là
      // vô hình thừa.
      const textNeighbor = (c: string | undefined): boolean => {
        if (c === undefined) return false;
        const cCode = c.codePointAt(0) ?? 0;
        return (
          cCode !== 0xfe0e &&
          cCode !== 0xfe0f &&
          !/\p{Me}/u.test(c) &&
          /[\p{L}\p{M}]/u.test(c)
        );
      };
      const emojiPrev =
        prev !== undefined &&
        (/\p{Extended_Pictographic}/u.test(prev) ||
          (prevCode >= 0x1f3fb && prevCode <= 0x1f3ff) ||
          prevCode === 0xfe0e ||
          prevCode === 0xfe0f) &&
        !(prevCode >= 0x1f9b0 && prevCode <= 0x1f9b3);
      const emojiNext =
        next !== undefined && /\p{Extended_Pictographic}/u.test(next);
      // Vòng 93 S4: đầu lâu sau ZWJ chỉ thuộc cờ cướp biển
      // (cờ đen), cầu vồng/dấu chuyển giới sau ZWJ chỉ
      // thuộc cờ cầu vồng/chuyển giới (cờ trắng + VS16);
      // gốc khác là vô hình thừa giữa hai glyph.
      const flagJoined =
        nextCode === 0x2620
          ? prevCode === 0x1f3f4
          : nextCode === 0x1f308 || nextCode === 0x26a7
            ? prevCode === 0xfe0f &&
              i >= 2 &&
              (chars[i - 2].codePointAt(0) ?? -1) === 0x1f3f3
            : true;
      if (!flagJoined) return true;
      // Vòng 97 S4: xe lăn tay/điện và gậy trắng sau ZWJ
      // chỉ thuộc dãy người/đàn ông/đàn bà (modifier màu da
      // tùy chọn trước ZWJ), áo an toàn chỉ thuộc chó
      // nghiệp vụ, ô đen chỉ thuộc mèo/chim đen; gốc khác
      // là vô hình thừa giữa hai glyph như tóc/cờ vòng
      // 92–93. Thành phần đứng một mình và dãy chuẩn giữ.
      let specializedRoot = prevCode;
      if (specializedRoot >= 0x1f3fb && specializedRoot <= 0x1f3ff) {
        specializedRoot =
          i >= 2 ? (chars[i - 2].codePointAt(0) ?? -1) : -1;
      }
      const specializedJoined =
        nextCode === 0x1f9bd ||
        nextCode === 0x1f9bc ||
        nextCode === 0x1f9af
          ? specializedRoot === 0x1f9d1 ||
            specializedRoot === 0x1f468 ||
            specializedRoot === 0x1f469
          : nextCode === 0x1f9ba
            ? prevCode === 0x1f415
            : nextCode === 0x2b1b
              ? prevCode === 0x1f408 || prevCode === 0x1f426
              : true;
      if (!specializedJoined) return true;
      // Vòng 99 S4: lửa/băng dán/tuyết/bong bóng thoại/
      // nổ/xoáy/ô xanh lá/ô nâu sau ZWJ chỉ thuộc dãy
      // chuẩn của chúng (tim cháy/tim băng dán và phượng
      // hoàng, gấu trắng, mắt trong bong bóng, xích vỡ,
      // mặt xoáy, chanh xanh, nấm nâu; gốc tim/mắt/xích
      // kèm VS16 trước ZWJ, vòng 95 chốt thiếu VS16);
      // gốc khác là vô hình thừa giữa hai glyph như tóc/
      // cờ/xe lăn vòng 92–97. Đứng một mình giữ nguyên.
      const componentRoot =
        prevCode === 0xfe0f
          ? i >= 2
            ? (chars[i - 2].codePointAt(0) ?? -1)
            : -1
          : prevCode;
      const componentJoined =
        nextCode === 0x1f525
          ? componentRoot === 0x2764 || componentRoot === 0x1f426
          : nextCode === 0x1fa79
            ? componentRoot === 0x2764
            : nextCode === 0x2744
              ? componentRoot === 0x1f43b
              : nextCode === 0x1f5e8
                ? componentRoot === 0x1f441
                : nextCode === 0x1f4a5
                  ? componentRoot === 0x26d3
                  : nextCode === 0x1f4ab
                    ? componentRoot === 0x1f635
                    : nextCode === 0x1f7e9
                      ? componentRoot === 0x1f34b
                      : nextCode === 0x1f7eb
                        ? componentRoot === 0x1f344
                        : true;
      if (!componentJoined) return true;
      // Vòng 100 S4: thành phần nghề nghiệp sau ZWJ (mũ tốt
      // nghiệp/trường học/lúa/nấu ăn/cờ lê/nhà máy/cặp táp/
      // kính hiển vi/máy tính/mic/bảng màu/tên lửa/xe cứu
      // hỏa, dấu y tế/cân/máy bay) chỉ thuộc dãy người/đàn
      // ông/đàn bà (modifier màu da tùy chọn trước ZWJ, gốc
      // specializedRoot vòng 97); gốc khác là vô hình thừa
      // giữa hai glyph như tóc/cờ/xe lăn vòng 92–99. Đứng
      // một mình giữ nguyên.
      const professionJoined =
        nextCode === 0x1f393 ||
        nextCode === 0x1f3eb ||
        nextCode === 0x1f33e ||
        nextCode === 0x1f373 ||
        nextCode === 0x1f527 ||
        nextCode === 0x1f3ed ||
        nextCode === 0x1f4bc ||
        nextCode === 0x1f52c ||
        nextCode === 0x1f4bb ||
        nextCode === 0x1f3a4 ||
        nextCode === 0x1f3a8 ||
        nextCode === 0x1f680 ||
        nextCode === 0x1f692 ||
        nextCode === 0x2695 ||
        nextCode === 0x2696 ||
        nextCode === 0x2708
          ? specializedRoot === 0x1f9d1 ||
            specializedRoot === 0x1f468 ||
            specializedRoot === 0x1f469
          : true;
      if (!professionJoined) return true;
      // Vòng 95 S4: thành phần emoji trình bày chữ
      // (Emoji_Presentation=false: tim/đầu lâu/dấu chuyển
      // giới/tuyết/sương/xích/mũi tên/mắt/bong bóng/y tế/
      // cân/máy bay/giới tính/cử tạ/bóng/golf/thám tử)
      // kề ZWJ bắt buộc VS16 (modifier màu da thay được)
      // mới thành dãy emoji chuẩn; thiếu VS16 hay VS15
      // trình bày chữ kề ZWJ là dãy hỏng hai glyph như
      // keycap thiếu VS16 vòng 93. Ký hiệu chữ đứng một
      // mình và dãy đủ VS16/modifier giữ nguyên.
      if (code === 0x200d) {
        const textPresentation = (c: string | undefined): boolean =>
          c !== undefined &&
          /\p{Emoji}/u.test(c) &&
          !/\p{Emoji_Presentation}/u.test(c);
        if (textPresentation(prev) || prevCode === 0xfe0e) return true;
        const suffixCode =
          i + 2 < chars.length ? (chars[i + 2].codePointAt(0) ?? -1) : -1;
        if (
          suffixCode === 0xfe0e &&
          next !== undefined &&
          /\p{Extended_Pictographic}/u.test(next)
        ) {
          return true;
        }
        if (
          textPresentation(next) &&
          suffixCode !== 0xfe0f &&
          !(suffixCode >= 0x1f3fb && suffixCode <= 0x1f3ff)
        ) {
          return true;
        }
      }
      const joined =
        code === 0x200c
          ? textNeighbor(prev) && textNeighbor(next)
          : (textNeighbor(prev) && textNeighbor(next)) ||
            (emojiPrev && emojiNext);
      if (!joined) return true;
      continue;
    }
    if (/\p{M}/u.test(ch)) {
      if (code === 0x20e3) {
        // Vòng 93 S4: keycap chuẩn bắt buộc VS16 giữa gốc
        // số/#/* và U+20E3; thiếu VS16 không phải dãy
        // keycap emoji.
        const keycapBase =
          prevCode === 0xfe0f &&
          i >= 2 &&
          /[0-9#*]/.test(chars[i - 2]);
        if (!keycapBase) return true;
      } else if (
        // Vòng 91 S4: gốc dấu phải là chữ/số/dấu chồng thật;
        // sau khoảng trắng/ZWJ/ZWNJ/VS (vòng 90) hay dấu
        // câu/ký hiệu/emoji/RI/modifier/keycap đều mồ côi.
        prev === undefined ||
        prevCode === 0x20e3 ||
        // Vòng 92 S4: VS15/16 là Mn và dấu bao Me không
        // phải gốc chữ/số nên dấu đặt sau chúng vẫn mồ
        // côi; dấu chồng Mn/Mc thật (tiếng Việt NFD,
        // Devanagari) giữ nguyên.
        prevCode === 0xfe0e ||
        prevCode === 0xfe0f ||
        (prev !== undefined && /\p{Me}/u.test(prev)) ||
        !/[\p{L}\p{M}\p{N}]/u.test(prev)
      ) {
        return true;
      } else {
        // Vòng 93 S4: cùng một dấu tổ hợp Latin hai lần
        // trong một cụm chồng hai lớp một dấu, nhìn như
        // một dấu mà khác chuỗi thật; dấu chồng khác nhau
        // (tiếng Việt NFD) và dấu ngoài khối Latin giữ.
        const latinMark =
          (code >= 0x0300 && code <= 0x036f) ||
          (code >= 0x1ab0 && code <= 0x1aff) ||
          (code >= 0x1dc0 && code <= 0x1dff) ||
          (code >= 0x20d0 && code <= 0x20ff) ||
          (code >= 0xfe20 && code <= 0xfe2f);
        if (latinMark && clusterMarks.has(code)) return true;
        clusterMarks.add(code);
      }
    }
  }
  return false;
}
function hasUnsafeResponseText(text: string): boolean {
  if (hasBrokenGrapheme(text)) return true;
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (
      (code <= 0x1f && code !== 0x09 && code !== 0x0a && code !== 0x0d) ||
      (code >= 0x7f && code <= 0x9f) ||
      code === 0x034f ||
      code === 0x115f ||
      code === 0x1160 ||
      code === 0x17b4 ||
      code === 0x17b5 ||
      // Vòng 87 S4: giá trị còn sót Mongolian FVS
      // U+180B–U+180D/U+180F, dấu phân dòng/đoạn
      // U+2028/U+2029 và braille blank U+2800 mà khóa đã
      // chốt vòng 85–86 (U+180E là Cf nên đã nằm trong
      // chốt Cf dưới) — tên/mã trống hình/giả dòng.
      (code >= 0x180b && code <= 0x180d) ||
      code === 0x180f ||
      code === 0x2028 ||
      code === 0x2029 ||
      code === 0x2800 ||
      code === 0x3164 ||
      code === 0xffa0 ||
      (code >= 0xfdd0 && code <= 0xfdef) ||
      code === 0xfffe ||
      code === 0xffff ||
      (code > 0xffff && (code & 0xfffe) === 0xfffe) ||
      // Vòng 88 S4: VS1–VS14 U+FE00–U+FE0D và VS17–VS256
      // U+E0100–U+E01EF vô hình trong giá trị (khóa đã
      // chốt vòng 72–73) — tên/mã nhìn giống hệt mà khác
      // chuỗi thật; VS15/VS16 trình bày thật giữ nguyên.
      (code >= 0xfe00 && code <= 0xfe0d) ||
      (code >= 0xe0100 && code <= 0xe01ef) ||
      // Vòng 89 S4: mã chưa gán (Cn, gồm default-ignorable
      // chưa gán U+E0002–U+E001F/U+E0080–U+E00FF/
      // U+E01F0–U+E0FFF) và private-use (Co) trong giá trị
      // không có glyph chuẩn, trống/ô vuông tùy font — tên/
      // mã nhìn giống hệt mà khác chuỗi thật.
      /[\p{Cn}\p{Co}]/u.test(ch) ||
      (code !== 0x200c && code !== 0x200d && /\p{Cf}/u.test(ch))
    ) {
      return true;
    }
  }
  return false;
}
function hasUnsafeResponseKey(key: string): boolean {
  if (key.length === 0 || key !== key.trim()) return true;
  if (hasBrokenGrapheme(key)) return true;
  for (const ch of key) {
    const code = ch.codePointAt(0) ?? 0;
    if (
      code <= 0x1f ||
      (code >= 0x7f && code <= 0x9f) ||
      // Vòng 85 S4: khóa còn sót vô hình Mn/Lo (U+034F,
      // đệm Hangul/Khmer/Mongolian), dấu phân dòng/đoạn
      // U+2028/U+2029 và noncharacter mà giá trị chuỗi đã
      // chốt vòng 84 — khóa nhìn như trường thật mà
      // caller/.NET bind không khớp thành trường thiếu giả.
      code === 0x034f ||
      code === 0x115f ||
      code === 0x1160 ||
      code === 0x17b4 ||
      code === 0x17b5 ||
      (code >= 0x180b && code <= 0x180d) ||
      code === 0x180f ||
      code === 0x2028 ||
      code === 0x2029 ||
      code === 0x3164 ||
      code === 0xffa0 ||
      (code >= 0xfdd0 && code <= 0xfdef) ||
      code === 0xfffe ||
      code === 0xffff ||
      (code > 0xffff && (code & 0xfffe) === 0xfffe) ||
      // Vòng 86 S4: khóa còn sót khoảng trắng Unicode lạ
      // ở giữa (NBSP/em/ideographic space, Zs khác space
      // thường) và braille blank U+2800 trống hình mà trim
      // hai đầu không bắt — nhìn như khóa map space thường
      // mà caller/.NET bind không khớp thành trường thiếu
      // giả; space thường ở giữa vẫn là khóa map thật.
      (code !== 0x20 && /\p{Zs}/u.test(ch)) ||
      code === 0x2800 ||
      (code >= 0xfe00 && code <= 0xfe0f) ||
      (code >= 0xe0100 && code <= 0xe01ef) ||
      // Vòng 89 S4: khóa chứa mã chưa gán (Cn) hoặc
      // private-use (Co) nhìn như trường thật mà caller/
      // .NET bind không khớp thành trường thiếu giả.
      /[\p{Cn}\p{Co}]/u.test(ch) ||
      /\p{Cf}/u.test(ch)
    ) {
      return true;
    }
  }
  return false;
}
function hasLoneSurrogate(text: string): boolean {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = text.charCodeAt(i + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return true;
      i += 1;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return true;
    }
  }
  return false;
}
function scanUnsafeData(
  data: unknown,
  ctx: z.RefinementCtx,
  allowedTopKey?: string,
): void {
  const seen = new Set<object>();
  const ancestors = new Set<object>();
  const scanEntry = (
    key: string,
    val: unknown,
    path: Array<string | number>,
  ): void => {
    if (hasLoneSurrogate(key)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [...path, key],
        message: 'Dữ liệu trả về chứa khóa surrogate lẻ không hợp lệ',
      });
      scan(val, [...path, key]);
    } else if (hasUnsafeResponseKey(key)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [...path, key],
        message: 'Dữ liệu trả về chứa khóa đệm trắng/rỗng/điều khiển không hợp lệ',
      });
      scan(val, [...path, key]);
    } else if (isUnsafeKey(key)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [...path, key],
        message: 'Dữ liệu trả về chứa khóa không an toàn',
      });
    } else if (
      isSecretKey(key) &&
      val !== null &&
      val !== undefined &&
      !(path.length === 0 && key === allowedTopKey)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [...path, key],
        message: 'Dữ liệu trả về chứa trường bí mật không hợp lệ',
      });
    } else {
      scan(val, [...path, key]);
    }
  };
  const scanNode = (value: unknown, path: Array<string | number>): void => {
    if (
      typeof value === 'function' ||
      typeof value === 'symbol' ||
      typeof value === 'bigint' ||
      (typeof value === 'number' &&
        (!Number.isFinite(value) ||
          (Number.isInteger(value) && !Number.isSafeInteger(value))))
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path,
        message: 'Dữ liệu trả về chứa giá trị không phải JSON',
      });
      return;
    }
    if (typeof value === 'string' && hasLoneSurrogate(value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path,
        message: 'Dữ liệu trả về chứa chuỗi surrogate lẻ không hợp lệ',
      });
      return;
    }
    if (typeof value === 'string' && hasUnsafeResponseText(value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path,
        message: 'Dữ liệu trả về chứa chuỗi điều khiển/bidi/vô hình không hợp lệ',
      });
      return;
    }
    if (!value || typeof value !== 'object') return;
    // Vòng 79 S4: Proxy qua được chốt descriptor vòng 78 —
    // trap getOwnPropertyDescriptor khai descriptor dữ liệu
    // (token=null, total=0) trong khi trap get trả bí mật/
    // tổng khác ở lần đọc của zod, ownKeys giấu khóa bí mật,
    // getPrototypeOf giả đối tượng thuần, revoked/trap ném
    // lỗi thoát safeParse. JSON thật (JSON.parse/Newtonsoft)
    // không bao giờ là Proxy và client BFF chạy Node nên
    // chốt types.isProxy trước descriptor/entries/trap dữ liệu;
    // plain/frozen và []/0/null/false thật giữ nguyên.
    if (types.isProxy(value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path,
        message: 'Dữ liệu trả về chứa Proxy không hợp lệ',
      });
      return;
    }
    // Vòng 78 S4: thuộc tính accessor (get/set) không bao giờ
    // có trong JSON thật; đọc giá trị qua entries/phần tử gọi
    // getter lúc quét rồi zod/caller đọc lại lần nữa nên giá
    // trị đổi giữa hai lần đọc (bí mật null lúc quét, chuỗi
    // thật lúc parse) hoặc getter ném lỗi thoát safeParse.
    // Chốt theo descriptor trước khi đọc bất kỳ giá trị nào;
    // thuộc tính dữ liệu thường/frozen và []/0/null giữ nguyên.
    if (
      Object.values(Object.getOwnPropertyDescriptors(value)).some(
        (descriptor) =>
          descriptor.get !== undefined || descriptor.set !== undefined,
      )
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path,
        message: 'Dữ liệu trả về chứa thuộc tính accessor không hợp lệ',
      });
      return;
    }
    if (Array.isArray(value)) {
      // Vòng 70 S4: khóa symbol/không liệt kê bị bỏ lặng thành
      // dữ liệu thiếu giả (mẫu envelope-strip vòng 69).
      if (
        Object.getOwnPropertySymbols(value).length > 0 ||
        Object.getOwnPropertyNames(value).some(
          (name) =>
            name !== 'length' &&
            !Object.prototype.propertyIsEnumerable.call(value, name),
        )
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path,
          message: 'Dữ liệu trả về chứa khóa không liệt kê',
        });
      }
      // Vòng 74 S4: mảng thưa khổng lồ chốt theo đếm chỉ số
      // thật, không lặp theo length sinh issue cho từng lỗ.
      const indexNames = Object.getOwnPropertyNames(value).filter(
        (name) =>
          /^(0|[1-9]\d*)$/.test(name) && Number(name) < value.length,
      );
      if (indexNames.length !== value.length) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path,
          message: 'Dữ liệu trả về chứa mảng thưa không hợp lệ',
        });
        for (const name of indexNames) {
          scan(value[Number(name)], [...path, Number(name)]);
        }
      } else {
        for (let i = 0; i < value.length; i += 1) {
          if (!(i in value)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: [...path, i],
              message: 'Dữ liệu trả về chứa mảng thưa không hợp lệ',
            });
          } else {
            scan(value[i], [...path, i]);
          }
        }
      }
      for (const key of Object.keys(value)) {
        if (!/^(0|[1-9]\d*)$/.test(key) || Number(key) >= value.length) {
          scanEntry(key, (value as unknown as Record<string, unknown>)[key], path);
        }
      }
      return;
    }
    const proto: unknown = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path,
        message: 'Dữ liệu trả về chứa đối tượng không thuần',
      });
      return;
    }
    const entries = Object.entries(value as Record<string, unknown>);
    if (
      Object.getOwnPropertySymbols(value).length > 0 ||
      Object.getOwnPropertyNames(value).length !== entries.length
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path,
        message: 'Dữ liệu trả về chứa khóa không liệt kê',
      });
    }
    // Vòng 74 S4: khóa trùng sau chuẩn hóa ({user_name,
    // userName}, dạng tương thích/đồng dạng) mơ hồ như trùng
    // exact; trùng chỉ khác hoa-thường (userId/UserId của
    // operator) chỉ giữ khi giá trị bằng nhau (vòng 75 S4).
    const seenKeys = new Map<string, { key: string; value: unknown }>();
    // Vòng 76 S4: trùng gấp dấu/leet ({total:1, tótal:999},
    // {total:1, t0tal:999}, cafe/café) là hai tổng/trường mơ
    // hồ như trùng chuẩn hóa vòng 74; chỉ chốt khi một phía
    // ASCII gốc vì bàn/bán là hai khóa map tiếng Việt thật.
    const seenFolded = new Map<string, string>();
    for (const [key, value] of entries) {
      const foldedKey = normalizeScanKey(key);
      const first = seenKeys.get(foldedKey);
      if (first === undefined) {
        seenKeys.set(foldedKey, { key, value });
      } else if (
        (first.key.toLowerCase() !== key.toLowerCase() ||
          !sameJsonValue(first.value, value)) &&
        !isTreeParentAlias(first.key, first.value, key, value)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [...path, key],
          message: 'Dữ liệu trả về chứa khóa trùng chuẩn hóa',
        });
      }
      const secretFolded = foldSecretKey(foldedKey);
      const firstFolded = seenFolded.get(secretFolded);
      if (firstFolded === undefined) {
        seenFolded.set(secretFolded, key);
      } else if (
        normalizeScanKey(firstFolded) !== foldedKey &&
        (isAsciiKey(firstFolded) || isAsciiKey(key))
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [...path, key],
          message: 'Dữ liệu trả về chứa khóa trùng gấp dấu/leet',
        });
      }
    }
    for (const [key, val] of entries) {
      scanEntry(key, val, path);
    }
  };
  // Vòng 80 S4: seen toàn cục nuốt chu trình tham chiếu
  // thành dữ liệu sạch (schema qua, JSON.stringify của
  // caller mới ném) và đệ quy quét không trần sâu nên
  // payload lồng vài nghìn cấp tràn ngăn xếp RangeError
  // thoát safeParse thay vì issue/BAD_SCHEMA. Nay chu
  // trình tổ tiên và lồng quá 512 cấp (khớp trần quét văn
  // bản upstream json-body) fail-closed; tham chiếu dùng
  // chung kiểu DAG đã quét xong vẫn bỏ qua như cũ nên
  // []/0/null/false và object anh em dùng chung giữ nguyên.
  const scan = (value: unknown, path: Array<string | number>): void => {
    if (!value || typeof value !== 'object') {
      scanNode(value, path);
      return;
    }
    if (ancestors.has(value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path,
        message: 'Dữ liệu trả về chứa chu trình tham chiếu không hợp lệ',
      });
      return;
    }
    if (seen.has(value)) return;
    if (path.length > 512) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path,
        message: 'Dữ liệu trả về lồng quá sâu không hợp lệ',
      });
      return;
    }
    seen.add(value);
    ancestors.add(value);
    try {
      scanNode(value, path);
    } finally {
      ancestors.delete(value);
    }
  };
  scan(data, []);
}
function makeSecretKeyRefine(allowedTopKey?: string) {
  return (data: unknown, ctx: z.RefinementCtx): void =>
    scanUnsafeData(data, ctx, allowedTopKey);
}
// Vòng 68 S4: quét input trước parse (zod bỏ lặng khóa
// __proto__ cấp object khai báo) rồi quét lại output.
function checkedSchema<T>(
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  allowedTopKey?: string,
) {
  // Vòng 79 S4: transform thay superRefine — superRefine
  // chỉ đánh dấu dirty nên pipe vẫn parse tiếp input Proxy
  // (trap get/ownKeys chạy, revoked ở trường khai báo ném
  // khỏi safeParse); transform có issue thì pipe không chạy,
  // schema thật chỉ chạm dữ liệu đã quét sạch Proxy/accessor.
  return z
    .unknown()
    .transform((data, ctx) => {
      scanUnsafeData(data, ctx, allowedTopKey);
      return data;
    })
    .pipe(schema);
}
const rejectSecretKeys = makeSecretKeyRefine();
const rejectSecretKeysExceptToken = makeSecretKeyRefine('token');

// dot-2382 (partial-fix334, verify379): export record lỏng
// BaseRowSchema + type BaseRow đã gỡ hẳn — sau vòng này 25/25
// action 'row' typed qua baseRowSchemaForAction và action ngoài
// bảng fail-closed z.never() (mẫu web-base-hosp dot-2373/2379),
// export không còn caller production nào. Giữ lại là đường lùi
// lặng cho caller mới import record lỏng.

// dot-2375 (partial-fix327, verify367 residual 2; port web-base-hosp
// dot-2182): bỏ lọc lặng/fallback/Math.max của dot-2076/2112/2114,
// fail-closed theo spec trực tiếp HOSP.API BaseController (mọi
// action base-web là tập con hosp, cùng backend; BFF base-bff
// dispatch đã catch -> 502 lỗi tường minh, parseBaseEnvelope ném
// BAD_SCHEMA):
// - Nhánh object chỉ từ Paged()/EmptyPaged() (BaseController.cs:
//   422/433): luôn đủ {rows,total,page,records}; pagination từ
//   Page() (page nguyên >= 1, rows/trang 1..500), records = tổng
//   bản ghi do query phân trang gán, total = Pagination.total
//   (Lib.Base Pagination.cs: records = 0 <=> total = 0),
//   records >= rows.length của trang.
// - Nhánh mảng trần: action 'paged' còn lại trả IList<entity>/
//   List<TreeRow object> nguyên danh sách nên records = total =
//   rows.length, page = 1 là suy ra thật, giữ nguyên.
// - kind 'rows' (BaseRowsSchema dùng chung pagedRows): List<VO/
//   entity/Node> object (dot-2125).
// Trước đây dòng null/số/chuỗi/mảng lồng bị lọc lặng thành thiếu/
// rỗng giả, total/page/records thiếu/hỏng (null/chuỗi/lẻ/âm/1e21/
// Infinity) lùi fallback và records < rows.length, total 0 cạnh
// dòng thật được Math.max nâng thành tổng/trang giả. Lệch spec ->
// schema fail; [] thật, rỗng 0/0 và trang vượt cuối (rows rỗng,
// records > 0) giữ nguyên.
// Vòng 47 S3: page/records/total gốc đều int? (Pagination
// Lib.Base) nên metadata vượt 2147483647 là lệch spec; trước
// đây chỉ chặn số nguyên an toàn nên 2147483648 vẫn qua thành
// tổng/trang giả. pagedRows trước đây dùng Array.every nên bỏ
// qua lỗ mảng thưa — [dòng, <lỗ>] qua thành danh sách length
// đếm cả lỗ (tổng giả ở cả kind 'rows', nhánh object và mảng
// trần của kind 'paged', cùng các action 'any' dùng chung
// BaseRowsSchema); nay kiểm từng chỉ số như các schema typed
// vòng 40-45, [] thật giữ nguyên.
const pageCount = z
  .number()
  .refine(
    (v) => Number.isSafeInteger(v) && v >= 0 && v <= 2147483647,
    'tổng số bản ghi không hợp lệ',
  );
const pageNumber = z
  .number()
  .refine(
    (v) => Number.isSafeInteger(v) && v >= 1 && v <= 2147483647,
    'số trang không hợp lệ',
  );

const pagedRows = z.array(z.unknown()).transform((rows, ctx) => {
  for (let i = 0; i < rows.length; i += 1) {
    const r: unknown = rows[i];
    if (!(i in rows) || !r || typeof r !== 'object' || Array.isArray(r)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'máy chủ trả dòng dữ liệu không hợp lệ',
      });
      return z.NEVER;
    }
  }
  return rows as Record<string, unknown>[];
}).superRefine(rejectSecretKeys);

// Vòng 40 S2: factory paged dùng chung để action đã đối chiếu
// spec (lưới cách dùng thuốc ở dưới) thay rows record lỏng bằng
// schema typed từng trường mà giữ nguyên luật total/page/records
// dot-2375; allowBareArray=false cho action gốc luôn trả Paged()
// object, mảng trần là lệch spec chứ không phải trang suy ra.
export function makeBasePagedSchema<T extends Record<string, unknown>>(
  rowsSchema: z.ZodType<T[], z.ZodTypeDef, unknown>,
  allowBareArray = true,
) {
  const pagedObject = z
    .object({
      rows: rowsSchema,
      total: pageCount,
      page: pageNumber,
      records: pageCount,
    })
    .passthrough().superRefine(rejectSecretKeys);
  const schema = allowBareArray
    ? z.union([pagedObject, rowsSchema])
    : pagedObject;
  return schema.transform((v, ctx) => {
    if (Array.isArray(v)) {
      return { rows: v, total: v.length, page: 1, records: v.length };
    }
    // Vòng 47 S3: total gốc = ceil(records / rows-trang) với
    // rows-trang bị Page() kẹp 1..500 nên records > 0 luôn có
    // ceil(records/500) <= total <= records, và một trang
    // object không quá 500 dòng (vòng 40 S2 mới chặn hai luật
    // total <= records/quá 500 dòng riêng cho lưới cách dùng
    // thuốc, chưa chặn total dưới ceil(records/500) ở đâu).
    // Trước đây total vượt records, total quá nhỏ so với
    // records và trang object 501 dòng vẫn qua guard dùng
    // chung thành phân trang giả; nhánh mảng trần là toàn bộ
    // danh sách nên không áp trần 500 ở trên.
    // Vòng 68 S4: rows là đúng một trang cắt nên số dòng mỗi
    // trang >= rows.length, do đó total = ceil(records /
    // rows-trang) <= ceil(records / rows.length) khi trang có
    // dòng, và trang <= total không bao giờ rỗng khi
    // records > 0 (trang vượt cuối rỗng vẫn thật). Trước đây
    // trang đầu rỗng cạnh records > 0 và total vượt trần trên
    // (10 dòng/trang, 50 bản ghi, total 10) vẫn qua thành
    // phân trang/tổng giả.
    if (
      v.records < v.rows.length ||
      (v.records === 0) !== (v.total === 0) ||
      v.rows.length > 500 ||
      v.total > v.records ||
      v.total < Math.ceil(v.records / 500) ||
      (v.rows.length === 0 && v.records > 0 && v.page <= v.total) ||
      // Vòng 76 S4: trang vượt total mà vẫn có dòng là
      // tổng/trang giả (trang vượt cuối thật luôn rỗng).
      (v.rows.length > 0 && v.page > v.total) ||
      (v.rows.length > 0 && v.total > Math.ceil(v.records / v.rows.length))
    ) {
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

// dot-2114/dot-2375: kind 'rows' tái dùng pagedRows — dòng gốc là
// entity object (List<VO> Base.API); dòng rác/data không phải mảng
// đều fail-closed, [] thật giữ nguyên.
export const BaseRowsSchema = pagedRows;

// dot-2375: SysDiagnosis_SurgeryUpGetGridJson (BaseController.
// Catalog.cs:332) trả FindEntity(KeyInt) SurgeryEntity hoặc null
// (không khóa/không thấy -> data null giữ nguyên), KHÔNG phải
// Paged — khai 'paged' cũ khiến entity thật luôn BAD_SCHEMA. Nay
// kind 'row' typed như web-base-hosp dot-2365: id/ssjb int
// non-nullable, zt bool non-nullable (cột DB nullable -> default
// 0/false), string còn lại null/trắng thật (nullability cột chưa
// chứng minh, mẫu dot-2235), Newtonsoft không bỏ null nên mọi
// property luôn có mặt; passthrough field lạ. 24 'row' còn lại
// giữ BaseRowSchema record lỏng — residual riêng từng nhóm.
const nullableStr = z.string().nullable();
const entityInt = z.number().int().min(-2147483648).max(2147483647);
// Vòng 77 S4: thời gian audit là DateTime/DateTime? gốc .NET
// nhưng trước đây chỉ kiểm không trắng/null nên 'x',
// '2026-02-30T99:99:99' và LastModifyTime '' vẫn qua thành
// bản ghi thật. Nay phải là ngày giờ lịch thật dạng serialize
// .NET/SQL (T hoặc khoảng trắng, phần lẻ 1–7 chữ số,
// Z/offset tùy chọn); 0001-01-01 mặc định DateTime giữ,
// nullable chỉ null/thiếu là thật, đệm trắng là lệch spec.
function isAuditDateTime(v: string): boolean {
  const m =
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2}):(\d{2})(?:\.\d{1,7})?(Z|[+-]\d{2}:\d{2})?$/.exec(
      v,
    );
  if (!m) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hour = Number(m[4]);
  const minute = Number(m[5]);
  const second = Number(m[6]);
  if (year < 1 || month < 1 || month > 12) return false;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [
    31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31,
  ][month - 1];
  if (day < 1 || day > daysInMonth) return false;
  if (hour > 23 || minute > 59 || second > 59) return false;
  const offset = m[7];
  if (offset && offset !== 'Z') {
    const offHour = Number(offset.slice(1, 3));
    const offMinute = Number(offset.slice(4, 6));
    if (offHour > 14 || offMinute > 59 || (offHour === 14 && offMinute !== 0)) {
      return false;
    }
  }
  return true;
}
const auditDateTime = z
  .string()
  .refine(isAuditDateTime, 'thời gian không phải ngày giờ hợp lệ');
const nullableAuditDateTime = auditDateTime.nullable();

// Vòng 16 S2 (LC-039, số đếm ủy quyền): Organize_GetAuthOrganizeList
// nhánh Areas trả List<Node> đúng hình BaseController.Node() với
// parentId=null, showcheck=true, checkstate là số nguyên đếm cơ sở
// đã ủy quyền cho ứng dụng. Schema rows dùng chung trước đây chỉ
// kiểm dòng là đối tượng nên checkstate chuỗi/lẻ/âm, trùng mã cơ
// sở hay lệch hình Node vẫn qua BFF, số đếm hiện ở giao diện có
// thể lệch dữ liệu thật mà không lỗi tường minh. Nay action này
// typed fail-closed tại BFF: mã cơ sở không trắng/trùng (kể cả
// khác khoảng trắng bao)/khác dấu "*", checkstate nguyên không âm
// trong trần int32 của gốc; [] thật giữ nguyên. Action rows khác
// giữ BaseRowsSchema như cũ.
export const AuthOrgNodeSchema = z
  .object({
    id: z.string(),
    text: nullableStr,
    value: nullableStr,
    parentId: z.null(),
    isexpand: z.literal(true),
    complete: z.literal(true),
    showcheck: z.literal(true),
    checkstate: entityInt.min(0),
    hasChildren: z.literal(false),
    img: nullableStr,
    Ex1: nullableStr,
    Code: nullableStr,
    Ex3: nullableStr,
  })
  .passthrough().superRefine(rejectSecretKeys);
export type AuthOrgNodeRow = z.infer<typeof AuthOrgNodeSchema>;

export const AuthOrgNodesSchema = z
  .array(AuthOrgNodeSchema)
  .transform((nodes, ctx) => {
    const seen = new Set<string>();
    for (const node of nodes) {
      const id = node.id.trim();
      // Vòng 19 S1: mã cơ sở chữ Infinity/NaN cũng là lệch spec như
      // mã trống/dấu '*', đồng bộ parseAuthOrgNodes phía giao diện.
      // Vòng 61 S1 (residual vòng 58): khóa so trùng hạ thường như
      // parseAuthOrgNodes phía giao diện và lưới ứng dụng phía BFF
      // (catalogGridRowsSchema) — phía gốc so Id không phân biệt
      // hoa-thường (SQL Server theo collation, domain
      // UpdateAuthOrganizeList đếm Distinct OrdinalIgnoreCase) nên
      // hai dòng chỉ khác hoa-thường là cùng một cơ sở, phải
      // fail-closed chứ không gộp/làm mất dòng; mã trình kèm và
      // dữ liệu thật []/0/null giữ nguyên văn.
      const key = id.toLowerCase();
      if (!id || id === '*' || /^[+-]?(Infinity|NaN)$/.test(id) || seen.has(key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'máy chủ trả danh sách cơ sở ủy quyền không hợp lệ',
        });
        return z.NEVER;
      }
      seen.add(key);
    }
    return nodes;
  });

// Vòng 41 S5: họ nút cây chọn (Node() ở BaseController.cs) còn
// qua BaseRowsSchema record lỏng — chỉ kiểm dòng là đối tượng nên
// id trắng/trùng, checkstate chuỗi, showcheck sai kiểu hay thiếu
// trường Node vẫn qua BFF, phía giao diện lọc lặng thành cây
// thiếu/rỗng giả. Đối chiếu spec trực tiếp HOSP.API: 6 action
// dưới đều trả List<Node> với mọi trường luôn có mặt (kiểu vô
// danh, Newtonsoft không bỏ null); không action nào truyền
// checkstate/img/ex1/code/ex3/isexpand nên các trường đó cố định
// 0/null/true, complete luôn true. Năm action chọn cây dùng mặc
// định showcheck=true, hasChildren=false và value=id không
// trắng; riêng ItemsType_GetTreeJson truyền showcheck=false,
// hasChildren tính theo cây và value=Code (null thật giữ). Tên
// text/parentId null thật giữ nguyên (giao diện dự phòng nhãn/gốc
// như cũ). Id là khóa cây: trắng, dấu '*', chữ Infinity/NaN hoặc
// trùng (kể cả khác khoảng trắng bao) là lệch spec -> fail để
// caller hiện lỗi tường minh; [] thật giữ nguyên.
const treeNodeId = z
  .string()
  .refine((v) => v.trim().length > 0, 'mã nút cây không được để trống');

function treeNodeSchema(showcheck: boolean, value: z.ZodTypeAny, hasChildren: z.ZodTypeAny) {
  return z
    .object({
      id: treeNodeId,
      text: nullableStr,
      value,
      parentId: nullableStr,
      isexpand: z.literal(true),
      complete: z.literal(true),
      showcheck: z.literal(showcheck),
      checkstate: z.literal(0),
      hasChildren,
      img: z.null(),
      Ex1: z.null(),
      Code: z.null(),
      Ex3: z.null(),
    })
    .passthrough().superRefine(rejectSecretKeys);
}

export const TreeSelectNodeSchema = treeNodeSchema(true, treeNodeId, z.literal(false));
export type TreeSelectNodeRow = z.infer<typeof TreeSelectNodeSchema>;

export const ItemsTypeTreeNodeSchema = treeNodeSchema(false, nullableStr, z.boolean());
export type ItemsTypeTreeNodeRow = z.infer<typeof ItemsTypeTreeNodeSchema>;

function treeNodesSchema<T extends { id: string; value?: unknown }>(
  nodeSchema: z.ZodType<T, z.ZodTypeDef, unknown>,
  valueEqualsId = false,
) {
  return z.array(nodeSchema).transform((nodes, ctx) => {
    const seen = new Set<string>();
    for (const node of nodes) {
      const id = node.id.trim();
      // Vòng 68 S4: so trùng hạ thường như AuthOrgNodes vòng
      // 61 — SQL Server so Id không phân biệt hoa-thường nên
      // hai nút chỉ khác hoa-thường là cùng danh tính, nội
      // dung khác nhau là payload mơ hồ, không gộp lặng.
      const key = id.toLowerCase();
      if (
        id === '*' ||
        /^[+-]?(Infinity|NaN)$/.test(id) ||
        seen.has(key) ||
        // Năm action chọn cây truyền value chính là id; lệch là
        // payload không còn đúng Node() gốc.
        (valueEqualsId && node.value !== node.id)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'máy chủ trả cây chọn không hợp lệ',
        });
        return z.NEVER;
      }
      seen.add(key);
    }
    return nodes;
  });
}

export const TreeSelectNodesSchema = treeNodesSchema(TreeSelectNodeSchema, true);
export const ItemsTypeTreeNodesSchema = treeNodesSchema(ItemsTypeTreeNodeSchema);

// Vòng 42 S1: rà tiếp selector dạng cây trong allowlist — năm
// action Node() còn lại vẫn qua BaseRowsSchema record lỏng nên
// payload lệch (checkstate chuỗi/âm, thiếu trường Node, trùng id)
// lọt tới giao diện rồi bị lọc lặng thành cây thiếu/rỗng giả,
// riêng cây checkbox cách dùng/vai trò còn có thể lưu/gán sai tập
// đã chọn. Đối chiếu spec trực tiếp HOSP.API BaseController:
// - RehabChargeItem_GetsfflBindSelect: Node(Code, Name, Code, "0")
//   mặc định còn lại -> như TreeSelect nhưng parentId đúng "0".
// - SysMedicineFormulation_GetDosageTree: Node(yfId.ToString(),
//   yfmc, yfCode, null, checkstate=Count mã đã liên hệ);
//   Role_GetRoleList: Node(Id, Name, Code, null,
//   checkstate=Count vai trò đang giữ). Cả hai showcheck=true,
//   hasChildren=false, isexpand=true, img/Ex1/Code/Ex3=null;
//   value/text null thật giữ (cột DB nullable), checkstate là
//   int Count không âm trong trần int32.
// - User_GetSysUserSelectorTree: TreeNode.ToNode() hỗn hợp nút
//   cơ sở/khoa (showcheck=false, checkstate mặc định 0,
//   hasChildren tính theo cây/khoa luôn true) và nút người dùng
//   (showcheck=true, hasChildren=false, checkstate 0/1,
//   Code=UserCode, Ex3=Id cơ sở); img/Ex1 luôn null, isexpand
//   theo tham số nên chỉ khóa kiểu bool.
// - User_GetPharmacyTree: nút dược phòng Node(Id cơ sở +
//   "a88123jkjfwe13120j" + yfbmCode, yfbmmc, null, Id cơ sở,
//   checkstate 0/1, isexpand=false) lẫn nút cơ sở Node(Id, Name,
//   Code, ParentId|null, hasChildren tính theo cây,
//   showcheck=false); Code/Ex1/Ex3/img luôn null.
// Id trắng/'*'/Infinity/NaN/trùng (kể cả khác khoảng trắng bao)
// và mọi lệch hình trên đều fail tại BFF (BAD_SCHEMA -> lỗi rõ
// phía caller), không còn cây thiếu lặng; [] thật giữ nguyên.
const treeCheckstateCount = entityInt.min(0);
const treeCheckstateFlag = entityInt.min(0).max(1);

export const RehabSfflTreeNodeSchema = z
  .object({
    id: treeNodeId,
    text: nullableStr,
    value: treeNodeId,
    parentId: z.literal('0'),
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
  .passthrough().superRefine(rejectSecretKeys);
export type RehabSfflTreeNodeRow = z.infer<typeof RehabSfflTreeNodeSchema>;
export const RehabSfflTreeNodesSchema = treeNodesSchema(RehabSfflTreeNodeSchema, true);

function checkedTreeNodeSchema<T extends z.ZodTypeAny>(id: T) {
  return z
    .object({
      id,
      text: nullableStr,
      value: nullableStr,
      parentId: z.null(),
      isexpand: z.literal(true),
      complete: z.literal(true),
      showcheck: z.literal(true),
      checkstate: treeCheckstateCount,
      hasChildren: z.literal(false),
      img: z.null(),
      Ex1: z.null(),
      Code: z.null(),
      Ex3: z.null(),
    })
    .passthrough().superRefine(rejectSecretKeys);
}

// yfId là int nên id gốc là chuỗi nguyên thập phân (ToString()),
// không phải GUID/mã chữ; trần int32 như cột gốc.
const dosageTreeNodeId = z
  .string()
  .refine(
    (v) => /^-?\d+$/.test(v) && Number(v) >= -2147483648 && Number(v) <= 2147483647,
    'mã nút cây cách dùng không hợp lệ',
  );

export const DosageTreeNodeSchema = checkedTreeNodeSchema(dosageTreeNodeId);
export type DosageTreeNodeRow = z.infer<typeof DosageTreeNodeSchema>;
export const DosageTreeNodesSchema = treeNodesSchema(DosageTreeNodeSchema);

export const RoleListTreeNodeSchema = checkedTreeNodeSchema(treeNodeId);
export type RoleListTreeNodeRow = z.infer<typeof RoleListTreeNodeSchema>;
export const RoleListTreeNodesSchema = treeNodesSchema(RoleListTreeNodeSchema);

export const SysUserSelectorTreeNodeSchema = z
  .object({
    id: treeNodeId,
    text: nullableStr,
    value: nullableStr,
    parentId: nullableStr,
    isexpand: z.boolean(),
    complete: z.literal(true),
    showcheck: z.boolean(),
    checkstate: treeCheckstateFlag,
    hasChildren: z.boolean(),
    img: z.null(),
    Ex1: z.null(),
    Code: nullableStr,
    Ex3: nullableStr,
  })
  .passthrough().superRefine(rejectSecretKeys)
  .superRefine((node, ctx) => {
    // Nút người dùng (showcheck) là lá có cha khoa + Ex3 cơ sở;
    // nút cơ sở/khoa không bao giờ được đánh dấu đã chọn.
    const invalid = node.showcheck
      ? node.hasChildren ||
        !node.parentId?.trim() ||
        !node.Ex3?.trim()
      : node.checkstate !== 0;
    if (invalid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'máy chủ trả cây chọn người dùng không hợp lệ',
      });
    }
  });
export type SysUserSelectorTreeNodeRow = z.infer<typeof SysUserSelectorTreeNodeSchema>;
export const SysUserSelectorTreeNodesSchema = treeNodesSchema(SysUserSelectorTreeNodeSchema);

export const PharmacyTreeNodeSchema = z
  .object({
    id: treeNodeId,
    text: nullableStr,
    value: nullableStr,
    parentId: nullableStr,
    isexpand: z.boolean(),
    complete: z.literal(true),
    showcheck: z.boolean(),
    checkstate: treeCheckstateFlag,
    hasChildren: z.boolean(),
    img: z.null(),
    Ex1: z.null(),
    Code: z.null(),
    Ex3: z.null(),
  })
  .passthrough().superRefine(rejectSecretKeys)
  .superRefine((node, ctx) => {
    // Nút dược phòng (showcheck): value null, lá, không mở sẵn,
    // cha là cơ sở và id mang dấu nối gốc; nút cơ sở: không
    // checkstate, mở sẵn như Node() mặc định.
    const invalid = node.showcheck
      ? node.value !== null ||
        node.isexpand ||
        node.hasChildren ||
        !node.parentId?.trim() ||
        !node.id.includes('a88123jkjfwe13120j')
      : node.checkstate !== 0 || !node.isexpand;
    if (invalid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'máy chủ trả cây chọn dược phòng không hợp lệ',
      });
    }
  });
export type PharmacyTreeNodeRow = z.infer<typeof PharmacyTreeNodeSchema>;
export const PharmacyTreeNodesSchema = treeNodesSchema(PharmacyTreeNodeSchema);

// Vòng 59 S4b: bốn selector còn qua BaseRowsSchema record lỏng
// nên dòng {}/sai kiểu/thiếu trường, checkstate chuỗi/âm/lẻ,
// trùng khóa chọn và mảng thưa có lỗ đều qua BFF thành danh
// sách chọn thiếu/rỗng giả (lưu trên trạng thái thiếu = xóa
// liên kết thật ở hai selector checkbox). Spec gốc đối chiếu
// trực tiếp HOSP.API BaseController (Sys.cs/Sys2.cs/Pharmacy.cs):
// - Duty_GetDutyList: Node(Id, Name, Code, null, checkstate =
//   Count Sys_StaffDuty của nhân viên) trên GetValidList zt='1'
//   — như RoleList vòng 42 (id khóa chính không trắng, text/
//   value null thật, checkstate int Count không âm trần int32,
//   trường Node còn lại cố định), trùng id (bỏ khoảng trắng
//   bao, không phân biệt hoa-thường theo SQL Server) là lệch
//   spec. Không chốt trùng value/Code: khóa chọn là id.
// - Department_GetWardInfo: Node(bqCode, bqmc, bqCode, null,
//   checkstate = Count quan hệ khoa-khu) trên SelectWardList
//   (OrganizeId khoa + zt='1'); khoa không thấy/tổ chức trống
//   trả [] thật. id và value cùng một bqCode nên phải bằng
//   nhau nguyên văn, không trắng và không dấu phẩy (wardList
//   gửi lên dạng csv ở Department_UpdateDeptWard), trùng mã
//   khu trong tổ chức là mơ hồ checkbox -> fail; text bqmc
//   null/trắng thật giữ nguyên như cột gốc.
// - ItemsData_GetSelectJson: {id: Code, text: Name} từ
//   GetValidListByItemCode (zt='1', OrganizeId '*' hoặc tổ
//   chức phiên) — id/text chuỗi null thật giữ nguyên, kể cả
//   mã '0'; riêng code='tsypbz' trả EnumYpsx {id: int,
//   text: Description} đúng bốn cặp 9/4/5/6 nên id số ngoài
//   bốn giá trị đó hoặc lệch mô tả là lệch spec. Không chốt
//   trùng id: bản dùng chung '*' và bản tổ chức cùng Code có
//   thể cùng về một danh sách thật, parser phía giao diện đã
//   fail-closed khi trùng khác tên.
// - SysMedicine_GetPcSelectJson: {id: yzpcCode, text: yzpcmc}
//   từ GetOrderFrequencyList(OrganizeId phiên, không lọc zt)
//   — id/text chuỗi null/trắng thật giữ nguyên; repo ghi chặn
//   trùng yzpcCode trong tổ chức nên trùng mã không trắng
//   (bỏ khoảng trắng bao + hoa-thường) là lệch spec.
// [] thật, checkstate 0 thật và trường lạ passthrough giữ
// nguyên ở cả bốn; mảng thưa có lỗ fail tường minh như các
// schema typed vòng 40-58. Action rows khác giữ schema dùng
// chung như cũ.
function selectorRowsSchema<T extends Record<string, unknown>>(
  rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>,
  label: string,
  // Vòng 60 S4: một dòng có thể có nhiều khóa duy nhất cùng lúc
  // (khóa chính + mã nghiệp vụ) nên keyOf trả một hoặc nhiều khóa.
  keyOf?: (row: T) => string | string[] | null,
) {
  return z
    .unknown()
    .superRefine((value, ctx) => {
      if (!Array.isArray(value)) return;
      for (let i = 0; i < value.length; i += 1) {
        if (!(i in value)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `máy chủ trả danh sách ${label} không hợp lệ`,
          });
          return;
        }
      }
    })
    .pipe(z.array(rowSchema))
    .transform((rows, ctx) => {
      if (!keyOf) return rows;
      const seen = new Set<string>();
      for (const row of rows) {
        const keys = keyOf(row);
        if (keys === null) continue;
        for (const key of Array.isArray(keys) ? keys : [keys]) {
          if (seen.has(key)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: `máy chủ trả danh sách ${label} không hợp lệ`,
            });
            return z.NEVER;
          }
          seen.add(key);
        }
      }
      return rows;
    });
}

const selectorNodeId = treeNodeId.refine(
  (v) => {
    const id = v.trim();
    return id !== '*' && !/^[+-]?(Infinity|NaN)$/.test(id);
  },
  'mã nút chọn không hợp lệ',
);

export const DutyListNodeSchema = z
  .object({
    id: selectorNodeId,
    text: nullableStr,
    value: nullableStr,
    parentId: z.null(),
    isexpand: z.literal(true),
    complete: z.literal(true),
    showcheck: z.literal(true),
    checkstate: treeCheckstateCount,
    hasChildren: z.literal(false),
    img: z.null(),
    Ex1: z.null(),
    Code: z.null(),
    Ex3: z.null(),
  })
  .passthrough().superRefine(rejectSecretKeys);
export type DutyListNodeRow = z.infer<typeof DutyListNodeSchema>;
export const DutyListNodesSchema = selectorRowsSchema(
  DutyListNodeSchema,
  'chức vụ',
  (row) => row.id.trim().toLowerCase(),
);

export const DepartmentWardNodeSchema = z
  .object({
    id: selectorNodeId.refine(
      (v) => !v.trim().includes(','),
      'mã khu bệnh không hợp lệ',
    ),
    text: nullableStr,
    value: z.string(),
    parentId: z.null(),
    isexpand: z.literal(true),
    complete: z.literal(true),
    showcheck: z.literal(true),
    checkstate: treeCheckstateCount,
    hasChildren: z.literal(false),
    img: z.null(),
    Ex1: z.null(),
    Code: z.null(),
    Ex3: z.null(),
  })
  .passthrough().superRefine(rejectSecretKeys)
  .refine((row) => row.value === row.id, {
    message: 'mã khu bệnh không nhất quán',
  });
export type DepartmentWardNodeRow = z.infer<typeof DepartmentWardNodeSchema>;
export const DepartmentWardNodesSchema = selectorRowsSchema(
  DepartmentWardNodeSchema,
  'khu bệnh của khoa',
  (row) => row.id.trim().toLowerCase(),
);

const ITEMS_DATA_ENUM_YPSX: Readonly<Record<number, string>> = Object.freeze({
  9: 'Thuốc gây mê',
  4: 'Thuốc độc',
  5: 'Thuốc hướng thần loại 1',
  6: 'Thuốc hướng thần loại 2',
});

export const ItemsDataSelectRowSchema = z
  .object({
    id: z.union([nullableStr, entityInt]),
    text: nullableStr,
  })
  .passthrough().superRefine(rejectSecretKeys)
  .refine(
    (row) =>
      typeof row.id !== 'number' ||
      ITEMS_DATA_ENUM_YPSX[row.id] === row.text,
    { message: 'mục từ điển đặc biệt không hợp lệ' },
  );
export type ItemsDataSelectRow = z.infer<typeof ItemsDataSelectRowSchema>;
export const ItemsDataSelectRowsSchema = selectorRowsSchema(
  ItemsDataSelectRowSchema,
  'mục từ điển',
);

export const SysMedicinePcSelectRowSchema = z
  .object({
    id: nullableStr,
    text: nullableStr,
  })
  .passthrough().superRefine(rejectSecretKeys);
export type SysMedicinePcSelectRow = z.infer<
  typeof SysMedicinePcSelectRowSchema
>;
export const SysMedicinePcSelectRowsSchema = selectorRowsSchema(
  SysMedicinePcSelectRowSchema,
  'tần suất y lệnh',
  (row) => {
    const code = typeof row.id === 'string' ? row.id.trim().toLowerCase() : '';
    return code === '' ? null : code;
  },
);

// Vòng 60 S4: ba action 'rows' cuối cùng còn qua BaseRowsSchema
// record lỏng (20/23 đã typed vòng 40-59) nên dòng {}/sai kiểu/
// thiếu trường/trùng khóa chọn/mảng thưa đều qua BFF thành danh
// sách chọn thiếu hoặc rỗng giả. Spec gốc đối chiếu trực tiếp
// HOSP.API BaseController + repo/entity:
// - Ward_Selectzccx (Settlement.cs -> SysWardRepo.Selectzccx):
//   IList<Getcz> {gh, Name, zc} từ Sys_Staff cùng tổ chức,
//   zt='1', zc gốc zrys/hsz/zlsz theo xz=1/2/khác và cột zc trả
//   về là nhãn CASE đúng ba giá trị 'Trưởng khoa'/'Y tá trưởng'/
//   'Trưởng kỹ thuật viên phục hồi chức năng' (không bao giờ
//   null vì WHERE khớp đúng nhánh CASE). gh là giá trị chọn ghi
//   vào kzr_gh/hsz_gh/kfzlsz_gh nên không trắng, không '*'/chữ
//   Infinity/NaN và không trùng (bỏ khoảng trắng bao + hoa-
//   thường theo SQL Server); Name null/trắng thật giữ nguyên.
// - SysMedicine_GetAllYfbm (Pharmacy.cs ->
//   SysPharmacyDepartmentRepo.GetEffectiveList): IList<
//   SysPharmacyDepartmentEntity> select * xt_yfbm cùng tổ chức
//   phiên, zt='1' — đủ 17 property entity luôn có mặt
//   (Newtonsoft không bỏ null): yfbmId PK int, yjbmjb byte
//   0..255, CreateTime DateTime non-nullable chuỗi không trắng,
//   LastModifyTime/px nullable, chuỗi còn lại null/trắng thật
//   giữ nguyên, OrganizeId là tổ chức phiên không trắng. Repo
//   submitForm chặn trùng yfbmCode trong tổ chức nên trùng khóa
//   chính hoặc trùng mã không trắng là lệch spec.
// - SysMedicine_GetEmpowermentPharmacyDepartment (Pharmacy.cs
//   -> SysPharmacyDepartmentApp -> PharmacyDmnService.
//   SelectEmpowermentYfbmByYp): List<SysPharmacyDepartmentVEntity>
//   SELECT DISTINCT yfbm.* từ V_S_xt_yfbm, zt='1' — đúng 8
//   property view (yfbmId int, yjbmjb byte, OrganizeId không
//   trắng, chuỗi còn lại null/trắng thật); trùng khóa chính/mã
//   khoa không trắng là lệch spec như trên.
// [] thật, px/yjbmjb 0 thật, null thật và trường lạ passthrough
// giữ nguyên ở cả ba; mảng thưa có lỗ fail tường minh. Sau vòng
// này 23/23 action 'rows' của allowlist đều typed nên action
// 'rows' ngoài bảng fail-closed z.never() như 'row'/'any'
// (dot-2382/dot-3366), không còn fallback record lỏng.
const pharmacyDeptByte = z
  .number()
  .refine(
    (v) => Number.isSafeInteger(v) && v >= 0 && v <= 255,
    'cấp khoa dược không hợp lệ',
  );
const pharmacyDeptOrgId = z
  .string()
  .refine((v) => v.trim().length > 0, 'mã tổ chức không được để trống');
const pharmacyDeptCreateTime = auditDateTime;

function pharmacyDeptKeys(row: {
  yfbmId: number;
  yfbmCode: string | null;
}): string[] {
  const keys = [`id:${row.yfbmId}`];
  const code =
    typeof row.yfbmCode === 'string' ? row.yfbmCode.trim().toLowerCase() : '';
  if (code !== '') keys.push(`code:${code}`);
  return keys;
}

export const WardStaffSelectRowSchema = z
  .object({
    gh: selectorNodeId,
    Name: nullableStr,
    zc: z.enum([
      'Trưởng khoa',
      'Y tá trưởng',
      'Trưởng kỹ thuật viên phục hồi chức năng',
    ]),
  })
  .passthrough().superRefine(rejectSecretKeys);
export type WardStaffSelectRow = z.infer<typeof WardStaffSelectRowSchema>;
export const WardStaffSelectRowsSchema = selectorRowsSchema(
  WardStaffSelectRowSchema,
  'nhân viên phụ trách khu bệnh',
  (row) => row.gh.trim().toLowerCase(),
);

export const SysPharmacyDepartmentRowSchema = z
  .object({
    yfbmId: entityInt,
    yfbmCode: nullableStr,
    yfbmmc: nullableStr,
    OrganizeId: pharmacyDeptOrgId,
    ksCode: nullableStr,
    ynwbz: nullableStr,
    yjbmjb: pharmacyDeptByte,
    fybz: nullableStr,
    mzzybz: nullableStr,
    jsfs: nullableStr,
    py: nullableStr,
    CreatorCode: nullableStr,
    CreateTime: pharmacyDeptCreateTime,
    LastModifyTime: nullableAuditDateTime,
    LastModifierCode: nullableStr,
    zt: z.literal('1'),
    px: entityInt.nullable(),
  })
  .passthrough().superRefine(rejectSecretKeys);
export type SysPharmacyDepartmentRow = z.infer<
  typeof SysPharmacyDepartmentRowSchema
>;
export const SysPharmacyDepartmentRowsSchema = selectorRowsSchema(
  SysPharmacyDepartmentRowSchema,
  'khoa dược',
  pharmacyDeptKeys,
);

export const EmpowermentPharmacyDepartmentRowSchema = z
  .object({
    yfbmId: entityInt,
    yfbmmc: nullableStr,
    yfbmCode: nullableStr,
    OrganizeId: pharmacyDeptOrgId,
    mzzybz: nullableStr,
    yjbmjb: pharmacyDeptByte,
    ksCode: nullableStr,
    zt: z.literal('1'),
  })
  .passthrough().superRefine(rejectSecretKeys);
export type EmpowermentPharmacyDepartmentRow = z.infer<
  typeof EmpowermentPharmacyDepartmentRowSchema
>;
export const EmpowermentPharmacyDepartmentRowsSchema = selectorRowsSchema(
  EmpowermentPharmacyDepartmentRowSchema,
  'khoa dược được ủy quyền',
  pharmacyDeptKeys,
);

/** Action kind 'rows' trả Node() mặc định (value=id, showcheck=true). */
export const BASE_TREE_SELECT_ACTIONS: readonly string[] = Object.freeze([
  'ItemsType_GetTreeSelectJson',
  'Organize_GetTreeSelectJson',
  'Organize_GetChildTreeSelectJson',
  'Department_GetTreeSelectJson',
  'ChargeCategory_GetTreeSelectJson',
]);

/**
 * Schema kind 'rows' theo action: danh sách ủy quyền, cây chọn
 * Node() (vòng 41 S5 + vòng 42 S1 năm action cây còn lại,
 * khôi phục vòng 45 S1 sau khi bị rơi lúc gộp vòng 42 S3),
 * selector cách dùng thuốc (vòng 40 S2),
 * selector đơn vị/phân loại/dạng bào chế thuốc GetListSelectJson
 * (vòng 42 S3, schema khai sau form tương ứng ở dưới), bốn
 * selector chức vụ/khu bệnh/mục từ điển/tần suất y lệnh
 * (vòng 59 S4b) và ba selector nhân viên khu bệnh/khoa dược/
 * khoa dược ủy quyền (vòng 60 S4) typed — đủ 23/23 action
 * 'rows' của allowlist, action ngoài bảng fail-closed.
 */
export function baseRowsSchemaForAction(
  action: string,
): z.ZodType<unknown, z.ZodTypeDef, unknown> {
  if (action === 'Organize_GetAuthOrganizeList') return AuthOrgNodesSchema;
  if (action === 'ItemsType_GetTreeJson') return ItemsTypeTreeNodesSchema;
  if (BASE_TREE_SELECT_ACTIONS.includes(action)) return TreeSelectNodesSchema;
  if (action === 'RehabChargeItem_GetsfflBindSelect') return RehabSfflTreeNodesSchema;
  if (action === 'SysMedicineFormulation_GetDosageTree') return DosageTreeNodesSchema;
  if (action === 'Role_GetRoleList') return RoleListTreeNodesSchema;
  if (action === 'User_GetSysUserSelectorTree') return SysUserSelectorTreeNodesSchema;
  if (action === 'User_GetPharmacyTree') return PharmacyTreeNodesSchema;
  if (action === 'SysMedicine_GetUsageFloat') {
    return SysMedicineUsageFloatRowsSchema;
  }
  if (action === 'SysMedicineUnit_GetListSelectJson') {
    return SysMedicineUnitSelectRowsSchema;
  }
  if (action === 'SysMedicineClassification_GetListSelectJson') {
    return SysMedicineClassificationSelectRowsSchema;
  }
  if (action === 'SysMedicineFormulation_GetListSelectJson') {
    return SysMedicineFormulationSelectRowsSchema;
  }
  if (action === 'Duty_GetDutyList') return DutyListNodesSchema;
  if (action === 'Department_GetWardInfo') return DepartmentWardNodesSchema;
  if (action === 'ItemsData_GetSelectJson') return ItemsDataSelectRowsSchema;
  if (action === 'SysMedicine_GetPcSelectJson') {
    return SysMedicinePcSelectRowsSchema;
  }
  if (action === 'Ward_Selectzccx') return WardStaffSelectRowsSchema;
  if (action === 'SysMedicine_GetAllYfbm') {
    return SysPharmacyDepartmentRowsSchema;
  }
  if (action === 'SysMedicine_GetEmpowermentPharmacyDepartment') {
    return EmpowermentPharmacyDepartmentRowsSchema;
  }
  // Vòng 60 S4: 23/23 action 'rows' đã typed nên action mới
  // thêm vào allowlist mà chưa khai schema theo spec .NET bị
  // chặn fail-closed thay vì lặng lẽ qua record lỏng như bản
  // ghi thật (mẫu 'row' dot-2382, 'any' dot-3366).
  return z.never();
}

/** Danh sách action 'rows' đã typed (23/23 allowlist, vòng 60 S4 đóng họ). */
export const BASE_TYPED_ROWS_ACTIONS: readonly string[] = Object.freeze([
  'Duty_GetDutyList',
  'ItemsData_GetSelectJson',
  'ItemsType_GetTreeSelectJson',
  'ItemsType_GetTreeJson',
  'Organize_GetAuthOrganizeList',
  'Organize_GetTreeSelectJson',
  'Organize_GetChildTreeSelectJson',
  'RehabChargeItem_GetsfflBindSelect',
  'SysMedicineClassification_GetListSelectJson',
  'SysMedicineFormulation_GetDosageTree',
  'SysMedicineFormulation_GetListSelectJson',
  'SysMedicineUnit_GetListSelectJson',
  'Department_GetTreeSelectJson',
  'Department_GetWardInfo',
  'Ward_Selectzccx',
  'ChargeCategory_GetTreeSelectJson',
  'User_GetSysUserSelectorTree',
  'User_GetPharmacyTree',
  'Role_GetRoleList',
  'SysMedicine_GetPcSelectJson',
  'SysMedicine_GetAllYfbm',
  'SysMedicine_GetEmpowermentPharmacyDepartment',
  'SysMedicine_GetUsageFloat',
]);

export const SurgeryFormSchema = z
  .object({
    id: entityInt,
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
  .passthrough().superRefine(rejectSecretKeys);

// dot-2376 (partial-fix328, verify368): nhóm đồng nhất tiếp theo
// trong 24 'row' còn lỏng — 7 GetFormJson từ điển PK int, port
// schema web-base-hosp dot-2363 sau đối chiếu spec trực tiếp
// (BaseController.Catalog.cs: SysNation/SysNationality GetForm ->
// FindEntity, SysMedicineUsage GetMedicineUsageEntity ->
// FindEntity, còn lại FindEntity(KeyInt); không khóa/không thấy ->
// data null giữ nguyên). Entity Domain/Entity: PK int, code+name
// string, field phụ string (py; Usage thêm yplx, Classification
// thêm bz, StorageIOMode crkbz thay py, Unit không py),
// CreatorCode/LastModifierCode/zt string, CreateTime DateTime
// non-nullable chuỗi không trắng (Newtonsoft không bỏ null nên mọi
// property luôn có mặt), LastModifyTime DateTime?, px int?. Các
// entity này không có OrganizeId (EntityBase không có property)
// nên không đặt điều kiện tổ chức. String C# nhận null/trắng thật
// (nullability cột chưa chứng minh, mẫu dot-2235) nên chỉ chặn sai
// kiểu/thiếu field; passthrough field lạ. Record lỏng cũ cho
// {}/{mzId:"1"}/{zt:1} qua như bản ghi thật. 17 'row' còn lại giữ
// BaseRowSchema record lỏng — residual riêng từng nhóm.
const nonBlankStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'chuỗi không được để trống');
// Vòng 19 S1: Id biểu mẫu ứng dụng/cơ sở chữ Infinity/NaN là mã
// danh tính lệch spec (đồng bộ pickId dot-2067), không qua thành
// bản ghi thật; tên Infinity vẫn giữ nguyên văn qua nullableStr.
const identityIdStr = nonBlankStr.refine(
  (v) => !/^[+-]?(Infinity|NaN)$/.test(v.trim()),
  'mã danh tính không hợp lệ',
);

const auditShape = {
  CreatorCode: nullableStr,
  CreateTime: auditDateTime,
  LastModifyTime: nullableAuditDateTime,
  LastModifierCode: nullableStr,
  zt: nullableStr,
  px: entityInt.nullable(),
};

function intPkDictSchema(pk: string, code: string, name: string, extra: string[]) {
  const shape: Record<string, z.ZodTypeAny> = {
    [pk]: entityInt,
    [code]: nullableStr,
    [name]: nullableStr,
    ...auditShape,
  };
  for (const field of extra) shape[field] = nullableStr;
  return z.object(shape).passthrough().superRefine(rejectSecretKeys);
}

export const SysNationFormSchema = intPkDictSchema('mzId', 'mzCode', 'mzmc', ['py']);
export const SysNationalityFormSchema = intPkDictSchema('gjId', 'gjCode', 'gjmc', ['py']);
export const SysMedicineUsageFormSchema = intPkDictSchema('yfId', 'yfCode', 'yfmc', [
  'py',
  'yplx',
]);

// Vòng 40 S2 (DrugUsage): lưới SysMedicineUsage_GetGridJson
// (kind 'paged') và selector SysMedicine_GetUsageFloat (kind
// 'rows') còn qua record lỏng BasePagedSchema/BaseRowsSchema —
// dòng {}/sai kiểu/thiếu trường/trùng khóa vẫn thành lưới/map
// tên cách dùng giả. Spec gốc đối chiếu trực tiếp:
// BaseController.Catalog SysMedicineUsage_GetGridJson trả
// Paged(GetPagintionList(pagination, keyword), pagination),
// repo QueryWithPage select * xt_ypyf (không lọc zt nên zt
// '0'/null thật giữ); SysMedicine_GetUsageFloat trả
// IList<SysMedicineUsageEntity> từ GetUsageFloat select *
// xt_ypyf where zt = '1' order by py. SysMedicineUsageEntity:
// yfId int identity khóa chính (dương), yfCode/yfmc/py/yplx/
// CreatorCode/LastModifierCode/zt string, CreateTime DateTime
// non-nullable, LastModifyTime DateTime?, px int?; Newtonsoft
// không bỏ null nên mọi trường luôn có mặt (cùng spec form
// 'row' dot-2376, siết thêm yfId dương cho dòng danh sách).
// Nay hai action typed từng trường tại BFF: trùng yfId hoặc
// yfCode không trắng (repo gốc chặn trùng mã khi ghi; so bỏ
// khoảng trắng bao + không phân biệt hoa-thường theo SQL
// Server) và mảng thưa có lỗ fail-closed; selector thêm zt
// phải '1' đúng lọc gốc. Lưới gốc luôn Paged() object nên mảng
// trần fail, total là số trang ceil(records/số dòng mỗi trang
// 1..500 do Page() kẹp) nên total <= records và trang tối đa
// 500 dòng. []/records 0/total 0, px 0/null, trường chuỗi
// null/trắng thật và trường lạ passthrough giữ nguyên; lệch
// spec ném BAD_SCHEMA để BFF hiện lỗi 502 tiếng Việt có dấu
// thay danh sách rỗng/thiếu giả. Action paged/rows khác giữ
// schema dùng chung như cũ.
const SysMedicineUsageRowObjectSchema = z
  .object({
    yfId: entityInt.positive(),
    yfCode: nullableStr,
    yfmc: nullableStr,
    py: nullableStr,
    yplx: nullableStr,
    CreatorCode: nullableStr,
    CreateTime: auditDateTime,
    LastModifyTime: nullableAuditDateTime,
    LastModifierCode: nullableStr,
    zt: nullableStr,
    px: entityInt.nullable(),
  })
  .passthrough();
export const SysMedicineUsageRowSchema =
  SysMedicineUsageRowObjectSchema.superRefine(rejectSecretKeys);
export type SysMedicineUsageRow = z.infer<typeof SysMedicineUsageRowSchema>;

const SysMedicineUsageFloatRowSchema = SysMedicineUsageRowObjectSchema.extend({
  zt: z
    .string()
    .refine((v) => v.trim() === '1', 'Trạng thái cách dùng thuốc không hợp lệ'),
}).superRefine(rejectSecretKeys);

function sysMedicineUsageRowsSchema<
  T extends { yfId: number; yfCode: string | null },
>(rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>) {
  return z
    .unknown()
    .superRefine((value, ctx) => {
      if (!Array.isArray(value)) return;
      for (let i = 0; i < value.length; i += 1) {
        if (!(i in value)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'máy chủ trả danh sách cách dùng thuốc không hợp lệ',
          });
          return;
        }
      }
    })
    .pipe(z.array(rowSchema))
    .transform((rows, ctx) => {
      const seenIds = new Set<number>();
      const seenCodes = new Set<string>();
      for (const row of rows) {
        const yfCode =
          typeof row.yfCode === 'string' ? row.yfCode.trim().toLowerCase() : '';
        if (seenIds.has(row.yfId) || (yfCode !== '' && seenCodes.has(yfCode))) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'máy chủ trả danh sách cách dùng thuốc không hợp lệ',
          });
          return z.NEVER;
        }
        seenIds.add(row.yfId);
        if (yfCode !== '') seenCodes.add(yfCode);
      }
      return rows;
    });
}

export const SysMedicineUsageGridRowsSchema = sysMedicineUsageRowsSchema(
  SysMedicineUsageRowSchema,
);
export const SysMedicineUsageFloatRowsSchema = sysMedicineUsageRowsSchema(
  SysMedicineUsageFloatRowSchema,
);

// Vòng 47 S3: luật total <= records + trang tối đa 500 dòng
// vòng 40 S2 nay nằm trong makeBasePagedSchema dùng chung
// (kèm cận dưới ceil(records/500)) nên gỡ superRefine trùng ở
// đây — giữ lại còn làm superRefine chạy trên output undefined
// khi transform của factory đã fail (z.NEVER), ném TypeError
// thay vì BAD_SCHEMA fail-closed.
export const SysMedicineUsageGridPagedSchema = makeBasePagedSchema(
  SysMedicineUsageGridRowsSchema,
  false,
);

export const SysMedicineFormulationFormSchema = intPkDictSchema('jxId', 'jxCode', 'jxmc', [
  'py',
]);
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

// Vòng 42 S3: họ selector GetListSelectJson của đơn vị thuốc
// (SysMedicineUnit), phân loại thuốc (SysMedicineClassification)
// và dạng bào chế (SysMedicineFormulation) còn qua BaseRowsSchema
// record lỏng — chỉ kiểm dòng là đối tượng nên dòng {}/sai kiểu/
// thiếu trường, khóa chính 0/âm/chuỗi, zt '0'/null (dòng vô hiệu
// lọt vào selector) hay trùng mã chọn vẫn qua BFF, phía giao diện
// lọc lặng thành danh sách chọn thiếu/rỗng giả hoặc chọn nhầm mã
// trùng. Họ này chưa làm ở vòng 38-41 (vòng 39: trang hạng mục
// thu phí GetChargeItemPage; vòng 40: cách dùng thuốc DrugUsage;
// vòng 41: nút cây Node()). Spec gốc đối chiếu trực tiếp
// HOSP.API BaseController.Catalog: ba action đều trả
// IList<entity> từ repo GetValidList(keyword) — select * với
// lọc zt = '1' (xt_ypdw/xt_ypfl/xt_ypjx) — nên mọi dòng phải
// zt '1' đúng lọc gốc (khoảng trắng bao do cột char đệm vẫn
// giữ như selector cách dùng thuốc vòng 40). Entity: khóa chính
// int identity (dương), mã/tên và trường phụ string (py; phân
// loại thêm bz; đơn vị không py), CreatorCode/LastModifierCode
// string, CreateTime DateTime non-nullable chuỗi không trắng,
// LastModifyTime DateTime?, px int?; Newtonsoft không bỏ null
// nên mọi trường luôn có mặt (cùng spec form 'row' dot-2376,
// siết thêm khóa chính dương + zt '1' cho dòng selector). Repo
// ghi chặn trùng mã nên trùng mã không trắng (so bỏ khoảng
// trắng bao + không phân biệt hoa-thường theo SQL Server) và
// trùng khóa chính/mảng thưa có lỗ là lệch spec -> fail để BFF
// hiện lỗi 502 tiếng Việt có dấu thay selector giả. Không chốt
// trùng tên: tên trùng khác mã vẫn chọn đúng bằng mã, khóa
// cứng có thể chặn dữ liệu cũ hợp lệ ở tầng chọn. [] thật,
// px 0/null, mã/tên/trường chuỗi null/trắng thật và trường lạ
// passthrough giữ nguyên. Action rows khác giữ schema dùng
// chung như cũ.
// Vòng 53 S5: factory dùng chung cho cả selector vòng 42 và
// lưới từ điển khóa chính int ở dưới — chỉ khác điều kiện zt
// theo lọc gốc của từng repo (ztValidOnly).
function medicineSelectRowsSchema(
  pk: string,
  code: string,
  name: string,
  extra: string[],
  label: string,
  ztValidOnly = true,
) {
  const shape: Record<string, z.ZodTypeAny> = {
    [pk]: entityInt.positive(),
    [code]: nullableStr,
    [name]: nullableStr,
    ...auditShape,
    zt: ztValidOnly
      ? z
          .string()
          .refine((v) => v.trim() === '1', `Trạng thái ${label} không hợp lệ`)
      : nullableStr,
  };
  for (const field of extra) shape[field] = nullableStr;
  const rowSchema = z.object(shape).passthrough().superRefine(rejectSecretKeys);
  return z
    .unknown()
    .superRefine((value, ctx) => {
      if (!Array.isArray(value)) return;
      for (let i = 0; i < value.length; i += 1) {
        if (!(i in value)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `máy chủ trả danh sách ${label} không hợp lệ`,
          });
          return;
        }
      }
    })
    .pipe(z.array(rowSchema))
    .transform((rows, ctx) => {
      const seenIds = new Set<number>();
      const seenCodes = new Set<string>();
      for (const row of rows) {
        const id = row[pk] as number;
        const rawCode = row[code];
        const normalizedCode =
          typeof rawCode === 'string' ? rawCode.trim().toLowerCase() : '';
        if (
          seenIds.has(id) ||
          (normalizedCode !== '' && seenCodes.has(normalizedCode))
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `máy chủ trả danh sách ${label} không hợp lệ`,
          });
          return z.NEVER;
        }
        seenIds.add(id);
        if (normalizedCode !== '') seenCodes.add(normalizedCode);
      }
      return rows;
    });
}

export const SysMedicineUnitSelectRowsSchema = medicineSelectRowsSchema(
  'ypdwId',
  'ypdwCode',
  'ypdwmc',
  [],
  'đơn vị thuốc',
);
export const SysMedicineClassificationSelectRowsSchema =
  medicineSelectRowsSchema(
    'ypflId',
    'ypflCode',
    'ypflmc',
    ['py', 'bz'],
    'phân loại thuốc',
  );
export const SysMedicineFormulationSelectRowsSchema = medicineSelectRowsSchema(
  'jxId',
  'jxCode',
  'jxmc',
  ['py'],
  'dạng bào chế',
);

// Vòng 53 S5: rà grep họ còn lỏng nhất — sáu lưới từ điển khóa
// chính int (dân tộc, quốc tịch, đơn vị thuốc, phương thức
// nhập/xuất thuốc, phân loại thuốc, dạng bào chế) vẫn qua
// BasePagedSchema record lỏng trong khi form 'row' của chính
// chúng (dot-2376), selector GetListSelectJson (vòng 42 S3) và
// lưới cách dùng thuốc cùng họ (vòng 40 S2) đã typed: dòng
// {}/sai kiểu/thiếu trường, khóa chính 0/âm/chuỗi, trùng khóa
// chính/mã và mảng thưa có lỗ đều qua thành lưới giả. Spec gốc
// đối chiếu trực tiếp HOSP.API BaseController.Catalog + repo:
// - Dân tộc/quốc tịch/đơn vị thuốc/phương thức nhập/xuất:
//   GetList(keyword) trả IList<entity> mảng trần, không lọc zt
//   nên zt '0'/null thật giữ nguyên; đối tượng phân trang là
//   lệch spec, không nhận thay mảng trần. Tổng/trang suy ra
//   từ toàn bộ danh sách như nhánh mảng trần cũ.
// - Phân loại thuốc/dạng bào chế: Paged(GetPagintionList(...))
//   với repo lọc zt = '1' nên luôn đối tượng phân trang và mọi
//   dòng zt '1' (khoảng trắng bao do cột char đệm vẫn giữ);
//   mảng trần là lệch spec như lưới cách dùng thuốc.
// Entity cùng spec form dot-2376 (khóa chính int identity
// dương, mã/tên/trường phụ string, CreateTime không trắng,
// LastModifyTime/px nullable, mọi trường luôn có mặt), repo
// ghi cả sáu họ đều chặn trùng mã nên trùng mã không trắng
// (bỏ khoảng trắng bao + không phân biệt hoa-thường theo SQL
// Server) fail-closed. [] thật, mã/tên null/trắng thật, px
// 0/null và trường lạ passthrough giữ nguyên; action 'paged'
// khác giữ BasePagedSchema dùng chung như cũ.
export const SysNationGridRowsSchema = medicineSelectRowsSchema(
  'mzId',
  'mzCode',
  'mzmc',
  ['py'],
  'dân tộc',
  false,
);
export const SysNationalityGridRowsSchema = medicineSelectRowsSchema(
  'gjId',
  'gjCode',
  'gjmc',
  ['py'],
  'quốc tịch',
  false,
);
export const SysMedicineUnitGridRowsSchema = medicineSelectRowsSchema(
  'ypdwId',
  'ypdwCode',
  'ypdwmc',
  [],
  'đơn vị thuốc',
  false,
);
export const SysMedicineStorageIOModeGridRowsSchema =
  medicineSelectRowsSchema(
    'crkfsId',
    'crkfsCode',
    'crkfsmc',
    ['crkbz'],
    'phương thức nhập/xuất thuốc',
    false,
  );
export const SysMedicineClassificationGridRowsSchema =
  medicineSelectRowsSchema(
    'ypflId',
    'ypflCode',
    'ypflmc',
    ['py', 'bz'],
    'phân loại thuốc',
  );
export const SysMedicineFormulationGridRowsSchema =
  medicineSelectRowsSchema('jxId', 'jxCode', 'jxmc', ['py'], 'dạng bào chế');

/** Lưới gốc trả mảng trần toàn bộ danh sách: suy tổng/trang thật, chặn đối tượng phân trang lệch spec. */
function bareListPagedSchema(
  rowsSchema: z.ZodType<Record<string, unknown>[], z.ZodTypeDef, unknown>,
) {
  return rowsSchema.transform((rows) => ({
    rows,
    total: rows.length,
    page: 1,
    records: rows.length,
  }));
}

export const SysNationGridPagedSchema = bareListPagedSchema(
  SysNationGridRowsSchema,
);
export const SysNationalityGridPagedSchema = bareListPagedSchema(
  SysNationalityGridRowsSchema,
);
export const SysMedicineUnitGridPagedSchema = bareListPagedSchema(
  SysMedicineUnitGridRowsSchema,
);
export const SysMedicineStorageIOModeGridPagedSchema = bareListPagedSchema(
  SysMedicineStorageIOModeGridRowsSchema,
);
export const SysMedicineClassificationGridPagedSchema = makeBasePagedSchema(
  SysMedicineClassificationGridRowsSchema,
  false,
);
export const SysMedicineFormulationGridPagedSchema = makeBasePagedSchema(
  SysMedicineFormulationGridRowsSchema,
  false,
);

// Vòng 54 S4: bốn lưới danh mục còn lại trong vùng Catalog của
// BaseController (chứng hậu Đông y, chẩn đoán, phẫu thuật, cấu
// hình toàn cục) vẫn qua BasePagedSchema record lỏng trong khi
// form 'row' của chính chúng đã typed (dot-2375 Surgery,
// dot-2377 ba họ còn lại) và sáu lưới từ điển cùng vùng vừa
// typed vòng 53 S5: dòng {}/sai kiểu/thiếu trường, khóa chính
// 0/âm/chuỗi, trùng khóa chính/mã và mảng thưa có lỗ đều qua
// thành lưới giả. Spec gốc đối chiếu trực tiếp
// BaseController.Catalog.cs + repo:
// - Chứng hậu Đông y/chẩn đoán: luôn Paged(...) hoặc
//   EmptyPaged(...) (đối tượng phân trang; mảng trần là lệch
//   spec), repo QueryWithPage select * với OrganizeId = '*'
//   hoặc OrganizeId = @orgId nên OrganizeId mỗi dòng không
//   trắng (null/trắng không bao giờ khớp điều kiện gốc),
//   không lọc zt nên zt '0'/null thật giữ nguyên. Khóa chính
//   zhId/zdId int identity dương; repo ghi chặn trùng mã
//   trong phạm vi cơ sở/'*' nên trùng mã không trắng trong
//   một lưới ('*' + một cơ sở) là lệch spec.
// - Phẫu thuật: luôn Paged(SurgeryGetGridJson(...)), select *
//   xt_ssm không lọc zt; id khóa chính int không identity
//   (0 giữ như form), ssjb int non-nullable (0 giữ), zt bool
//   non-nullable; repo ghi chặn trùng ssm toàn cục.
// - Cấu hình toàn cục: GetList trả IList<entity> mảng trần
//   không lọc zt (đối tượng phân trang là lệch spec, zt
//   '0'/null giữ); Id khóa chính chuỗi không trắng, repo ghi
//   chặn trùng Code toàn cục.
// Trường còn lại cùng spec form: chuỗi null/trắng thật,
// CreateTime không trắng, LastModifyTime/px nullable (px 0
// giữ), mọi trường luôn có mặt, trường lạ passthrough; []
// thật và trang vượt cuối (rows rỗng, records > 0) giữ
// nguyên. Trùng khóa chính/mã so bỏ khoảng trắng bao +
// không phân biệt hoa-thường theo SQL Server như vòng 53.
// Action 'paged' khác giữ BasePagedSchema dùng chung như cũ.
function catalogGridRowsSchema<T extends Record<string, unknown>>(
  rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>,
  pk: string,
  // Vòng 55 S4: code=null cho họ không có trường mã bị repo
  // chặn trùng (ứng dụng hệ thống chỉ có Id/Name/Host);
  // orgField cho họ lọc OrganizeId = @orgId đẳng thức — mọi
  // dòng cùng một cơ sở, lẫn cơ sở khác là lệch spec.
  code: string | null,
  label: string,
  orgField?: string,
  // Vòng 56 S4: codeScopeField cho họ mã chỉ duy nhất trong một
  // phạm vi (ItemsData: trùng Code chỉ lệch khi cùng ItemId —
  // lưới không truyền itemId chứa nhiều loại); joinDupPk cho họ
  // SQL nhiều LEFT JOIN có thể nhân dòng cùng khóa chính + cùng
  // mã thật (User) — chỉ chặn trùng mã giữa hai khóa khác nhau.
  options?: { codeScopeField?: string; joinDupPk?: boolean },
) {
  return z
    .unknown()
    .superRefine((value, ctx) => {
      if (!Array.isArray(value)) return;
      for (let i = 0; i < value.length; i += 1) {
        if (!(i in value)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `máy chủ trả danh sách ${label} không hợp lệ`,
          });
          return;
        }
      }
    })
    .pipe(z.array(rowSchema))
    .transform((rows, ctx) => {
      const seenIds = new Map<string, string>();
      const seenCodes = new Map<string, string>();
      let orgKey: string | null = null;
      for (const row of rows) {
        const rawId = row[pk];
        const idKey =
          typeof rawId === 'string'
            ? `s:${rawId.trim().toLowerCase()}`
            : `n:${String(rawId)}`;
        const rawCode = code === null ? null : row[code];
        const normalizedCode =
          typeof rawCode === 'string' ? rawCode.trim().toLowerCase() : '';
        const rawScope =
          options?.codeScopeField === undefined
            ? null
            : row[options.codeScopeField];
        const scopeKey =
          typeof rawScope === 'string' ? rawScope.trim().toLowerCase() : '';
        // Mã trong phạm vi: phạm vi trắng/null không chứng minh
        // được trùng (SQL equality null không khớp) nên bỏ qua.
        const codeKey =
          normalizedCode === '' ||
          (options?.codeScopeField !== undefined && scopeKey === '')
            ? ''
            : options?.codeScopeField === undefined
              ? normalizedCode
              : `${scopeKey}\u0000${normalizedCode}`;
        const rawOrg = orgField === undefined ? null : row[orgField];
        const rowOrgKey =
          typeof rawOrg === 'string' ? rawOrg.trim().toLowerCase() : '';
        if (orgField !== undefined && orgKey === null) orgKey = rowOrgKey;
        const dupId =
          seenIds.has(idKey) &&
          !(options?.joinDupPk === true && seenIds.get(idKey) === codeKey);
        const dupCode =
          codeKey !== '' &&
          seenCodes.has(codeKey) &&
          !(options?.joinDupPk === true && seenCodes.get(codeKey) === idKey);
        if (
          dupId ||
          dupCode ||
          (orgField !== undefined && rowOrgKey !== orgKey)
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `máy chủ trả danh sách ${label} không hợp lệ`,
          });
          return z.NEVER;
        }
        seenIds.set(idKey, codeKey);
        if (codeKey !== '') seenCodes.set(codeKey, idKey);
      }
      return rows;
    });
}

export const SysTCMSyndromeGridRowsSchema = catalogGridRowsSchema(
  z
    .object({
      zhId: entityInt.positive(),
      OrganizeId: nonBlankStr,
      zhCode: nullableStr,
      zhmc: nullableStr,
      py: nullableStr,
      wb: nullableStr,
      ...auditShape,
    })
    .passthrough().superRefine(rejectSecretKeys),
  'zhId',
  'zhCode',
  'chứng hậu Đông y',
);

export const SysDiagnosisGridRowsSchema = catalogGridRowsSchema(
  z
    .object({
      zdId: entityInt.positive(),
      OrganizeId: nonBlankStr,
      zdCode: nullableStr,
      zdmc: nullableStr,
      icd10: nullableStr,
      icd10fjm: nullableStr,
      py: nullableStr,
      wb: nullableStr,
      ...auditShape,
      zdlx: nullableStr,
      ybnhlx: nullableStr,
      gjybdm: nullableStr,
      zdCode_yb: nullableStr,
      zdmc_yb: nullableStr,
      mxb: nullableStr,
    })
    .passthrough().superRefine(rejectSecretKeys),
  'zdId',
  'zdCode',
  'chẩn đoán',
);

export const SurgeryGridRowsSchema = catalogGridRowsSchema(
  z
    .object({
      id: entityInt,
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
    .passthrough().superRefine(rejectSecretKeys),
  'id',
  'ssm',
  'phẫu thuật',
);

export const SysGlobalConfigGridRowsSchema = catalogGridRowsSchema(
  z
    .object({
      Id: nonBlankStr,
      Name: nullableStr,
      Code: nullableStr,
      Value: nullableStr,
      Memo: nullableStr,
      ...auditShape,
    })
    .passthrough().superRefine(rejectSecretKeys),
  'Id',
  'Code',
  'cấu hình toàn cục',
);

export const SysTCMSyndromeGridPagedSchema = makeBasePagedSchema(
  SysTCMSyndromeGridRowsSchema,
  false,
);
export const SysDiagnosisGridPagedSchema = makeBasePagedSchema(
  SysDiagnosisGridRowsSchema,
  false,
);
export const SurgeryGridPagedSchema = makeBasePagedSchema(
  SurgeryGridRowsSchema,
  false,
);
export const SysGlobalConfigGridPagedSchema = bareListPagedSchema(
  SysGlobalConfigGridRowsSchema,
);

// Vòng 55 S4: bốn lưới mảng trần còn lại qua BasePagedSchema
// record lỏng trong khi form 'row' của chính chúng đã typed
// (ứng dụng/chức vụ dot-2380/2381, hai lưới phục hồi chức năng
// dot-2378): dòng {}/sai kiểu/thiếu trường, trùng khóa chính/
// mã và mảng thưa có lỗ đều qua thành lưới giả, đối tượng phân
// trang cũng qua dù gốc không bao giờ trả. Spec gốc đối chiếu
// trực tiếp HOSP.API + repo:
// - Application_GetGridJson: SysApplicationRepo.GetList()
//   IQueryable().ToList() không lọc zt ("bao gồm cả vô hiệu")
//   nên zt '0'/null giữ; entity 8 property KHÔNG có px,
//   Id identityIdStr như form, không trường mã nên chỉ chặn
//   trùng Id (không chốt trùng Name — repo không chặn).
// - Duty_GetGridJson: SysDutyRepo.GetList select * Sys_Duty
//   không lọc zt; repo ghi chặn trùng Code toàn cục.
// - RehabChargeClassification_GetRehabChargeClassificationList:
//   repo lọc OrganizeId == @orgId đẳng thức (mọi dòng cùng
//   một cơ sở, OrganizeId không trắng), không lọc zt; repo
//   ghi chặn trùng Code.
// - RehabChargeItem_GetRehabChargeItemList: SQL kf_sfxm.* +
//   sfflName LEFT JOIN kf_sffl WHERE sfxm.OrganizeId=@orgId
//   (cùng cơ sở, sfflName null khi join miss giữ), không lọc
//   zt; CollectionMethod int non-nullable (0 giữ), duration
//   int? (0/null giữ); repo ghi chặn trùng Code.
// Cả bốn đều List/IList mảng trần nên đối tượng phân trang là
// lệch spec (bareListPagedSchema, tổng/trang suy ra thật).
// Trường còn lại cùng spec form: chuỗi null/trắng thật,
// CreateTime không trắng, LastModifyTime/px nullable (px 0
// giữ), mọi trường luôn có mặt, trường lạ passthrough; []
// thật giữ nguyên. Trùng khóa chính/mã/cơ sở so bỏ khoảng
// trắng bao + không phân biệt hoa-thường theo SQL Server như
// vòng 53/54; mã null/trắng lặp lại vẫn qua. Action 'paged'
// khác giữ BasePagedSchema dùng chung như cũ.
export const ApplicationGridRowsSchema = catalogGridRowsSchema(
  z
    .object({
      Id: identityIdStr,
      Name: nullableStr,
      Host: nullableStr,
      CreatorCode: nullableStr,
      CreateTime: auditDateTime,
      LastModifyTime: nullableAuditDateTime,
      LastModifierCode: nullableStr,
      zt: nullableStr,
    })
    .passthrough().superRefine(rejectSecretKeys),
  'Id',
  null,
  'ứng dụng hệ thống',
);

export const DutyGridRowsSchema = catalogGridRowsSchema(
  z
    .object({
      Id: nonBlankStr,
      Name: nullableStr,
      Code: nullableStr,
      Description: nullableStr,
      ...auditShape,
    })
    .passthrough().superRefine(rejectSecretKeys),
  'Id',
  'Code',
  'chức vụ',
);

export const RehabChargeClassificationGridRowsSchema =
  catalogGridRowsSchema(
    z
      .object({
        sfflId: nonBlankStr,
        OrganizeId: nonBlankStr,
        Code: nullableStr,
        Name: nullableStr,
        py: nullableStr,
        ...auditShape,
      })
      .passthrough().superRefine(rejectSecretKeys),
    'sfflId',
    'Code',
    'phân loại phí phục hồi chức năng',
    'OrganizeId',
  );

export const RehabChargeItemGridRowsSchema = catalogGridRowsSchema(
  z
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
      sfflName: nullableStr,
    })
    .passthrough().superRefine(rejectSecretKeys),
  'sfxmId',
  'Code',
  'hạng mục phí phục hồi chức năng',
  'OrganizeId',
);

export const ApplicationGridPagedSchema = bareListPagedSchema(
  ApplicationGridRowsSchema,
);
export const DutyGridPagedSchema = bareListPagedSchema(DutyGridRowsSchema);
export const RehabChargeClassificationGridPagedSchema =
  bareListPagedSchema(RehabChargeClassificationGridRowsSchema);
export const RehabChargeItemGridPagedSchema = bareListPagedSchema(
  RehabChargeItemGridRowsSchema,
);

// Vòng 56 S4: bốn lưới tiếp theo còn qua BasePagedSchema record
// lỏng trong khi form 'row' của chính chúng đã typed
// (ItemsData/Organize dot-2380/2381, Ward/User dot-2382): dòng
// {}/sai kiểu/thiếu trường, trùng khóa chính/mã và mảng thưa có
// lỗ đều qua thành lưới giả. Spec gốc đối chiếu trực tiếp
// HOSP.API + repo:
// - ItemsData_GetGridJson: mảng trần hai nhánh — ScopeOrg='*'
//   GetCommonList trả entity OrganizeId='*' không lọc zt (zt
//   '0'/null giữ, KHÔNG có AllowEdit); còn lại GetListByOrgId
//   trả VO zt='1', OrganizeId=@orgId hoặc '*', controller gán
//   AllowEdit = (OrganizeId != '*') so chuỗi gốc. OrganizeId
//   không trắng cả hai nhánh; đối tượng phân trang là lệch
//   spec. Repo ghi chặn trùng Code trong cùng ItemId (phạm vi
//   cơ sở/'*') nên trùng (ItemId, Code) không trắng mới lệch —
//   cùng Code khác ItemId vẫn qua, ItemId trắng/null bỏ qua.
// - Organize_GetGridJson: luôn Paged(...), repo
//   GetPagintionListByTopOrg select * Sys_Organize WHERE
//   ParentId IS NULL không lọc zt nên ParentId đúng null (không
//   phải chuỗi trắng), zt '0'/null giữ, mảng trần là lệch spec;
//   repo ghi chặn trùng Code trong tổ chức cấp cao nhất.
// - Ward_GetGridJson: luôn Paged(...), SQL xt_bq WHERE
//   OrganizeId=@organizeId (mọi dòng cùng một cơ sở không
//   trắng) LEFT JOIN Sys_Staff lấy tên hsz_gh/kzr_gh/kfzlsz_gh
//   (join miss null giữ), không lọc zt; repo ghi chặn trùng
//   bqCode trong cơ sở. bqId int như form (không identity).
// - User_GetGridJson: luôn Paged(Safe(rows), ...), SQL
//   Sys_User LEFT JOIN staff/organize/department/logon nên
//   gh/Name/DepartmentName/OrganizeId/OrganizeName/Description/
//   Locked null khi join miss giữ, TopOrganizeId/LanguageType/
//   DepartmentCode không select nên null thật, không lọc zt
//   (zt '0'/null giữ); repo ghi chặn trùng Account trong
//   TopOrganizeId. Nhiều LEFT JOIN có thể nhân dòng cùng Id +
//   Account thật nên chỉ chặn trùng Account giữa hai Id khác
//   nhau, không chặn dòng nhân do join. Id không trắng.
// Trường còn lại cùng spec form: chuỗi null/trắng thật,
// CreateTime không trắng, LastModifyTime/px nullable (px 0
// giữ), mọi trường luôn có mặt, trường lạ passthrough; []
// thật và trang vượt cuối giữ nguyên. Trùng khóa chính/mã so
// bỏ khoảng trắng bao + không phân biệt hoa-thường theo SQL
// Server như vòng 53-55; mã null/trắng lặp lại vẫn qua. Action
// 'paged' khác giữ BasePagedSchema dùng chung như cũ.
export const ItemsDataGridRowsSchema = catalogGridRowsSchema(
  z
    .object({
      Id: nonBlankStr,
      TopOrganizeId: nullableStr,
      OrganizeId: nonBlankStr,
      ItemId: nullableStr,
      ParentId: nullableStr,
      Name: nullableStr,
      Code: nullableStr,
      Description: nullableStr,
      ...auditShape,
      AllowEdit: z.boolean().optional(),
    })
    .passthrough().superRefine(rejectSecretKeys)
    .superRefine((row, ctx) => {
      const invalid =
        row.AllowEdit === undefined
          ? row.OrganizeId.trim() !== '*'
          : (typeof row.zt !== 'string' || row.zt.trim() !== '1') ||
            row.AllowEdit !== (row.OrganizeId !== '*');
      if (invalid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'máy chủ trả danh sách chi tiết mục từ điển không hợp lệ',
        });
      }
    }),
  'Id',
  'Code',
  'chi tiết mục từ điển',
  undefined,
  { codeScopeField: 'ItemId' },
);

export const OrganizeGridRowsSchema = catalogGridRowsSchema(
  z
    .object({
      Id: identityIdStr,
      ParentId: z.null(),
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
      gjjgdm: nullableStr,
      ybxzqhCode: nullableStr,
      ybxzqhName: nullableStr,
      ...auditShape,
    })
    .passthrough().superRefine(rejectSecretKeys),
  'Id',
  'Code',
  'tổ chức cấp cao nhất',
);

export const WardGridRowsSchema = catalogGridRowsSchema(
  z
    .object({
      bqId: entityInt,
      bqCode: nullableStr,
      bqmc: nullableStr,
      OrganizeId: nonBlankStr,
      py: nullableStr,
      ...auditShape,
      kzr_gh: nullableStr,
      hsz_gh: nullableStr,
      kfzlsz_gh: nullableStr,
    })
    .passthrough().superRefine(rejectSecretKeys),
  'bqId',
  'bqCode',
  'khu bệnh',
  'OrganizeId',
);

export const UserGridRowsSchema = catalogGridRowsSchema(
  z
    .object({
      Id: nonBlankStr,
      TopOrganizeId: nullableStr,
      Account: nullableStr,
      LanguageType: nullableStr,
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
    .passthrough().superRefine(rejectSecretKeys),
  'Id',
  'Account',
  'người dùng hệ thống',
  undefined,
  { joinDupPk: true },
);

export const ItemsDataGridPagedSchema = bareListPagedSchema(
  ItemsDataGridRowsSchema,
);
export const OrganizeGridPagedSchema = makeBasePagedSchema(
  OrganizeGridRowsSchema,
  false,
);
export const WardGridPagedSchema = makeBasePagedSchema(
  WardGridRowsSchema,
  false,
);
export const UserGridPagedSchema = makeBasePagedSchema(
  UserGridRowsSchema,
  false,
);

// Vòng 57 S4: bốn lưới cây (tree-grid) còn qua BasePagedSchema
// record lỏng trong khi form 'row' của chính chúng đã typed
// (ChargeCategory dot-2379, ItemsType dot-2380, Organize/
// Department dot-2381): dòng {}/sai kiểu/thiếu trường, trùng
// khóa chính/mã, lẫn cơ sở và mảng thưa có lỗ đều qua thành
// lưới giả. Spec gốc đối chiếu trực tiếp HOSP.API + repo: cả
// bốn action trả List<TreeRow> mảng trần (đối tượng phân trang
// là lệch spec, [] thật giữ nguyên) — TreeRow (BaseController.cs)
// là entity gốc + id/parentId/isLeaf/expanded/hasChildren, trong
// đó isLeaf = !hasChildren, expanded = hasChildren và
// hasChildren tính trên chính danh sách đã lọc từ khóa
// (TreeFilter giữ nút khớp + tổ tiên) nên phải khớp quan hệ
// cha-con trong payload, so khớp chuỗi gốc C# (không trim/
// không hạ hoa-thường như khóa trùng mã SQL).
// - ItemsType_GetTreeGridJson: SysItemsRepo.GetList() toàn bộ,
//   không lọc zt (zt '0'/null giữ); id = Id, parentId = ParentId
//   nguyên văn (null/trắng/'0' legacy giữ, cha lạ vẫn qua vì
//   không lọc keyword thì không có gì bảo đảm cha tồn tại);
//   repo ghi chặn trùng Code toàn cục.
// - Organize_GetTreeGridJson: SysOrganizeRepo.GetListByParentOrg
//   CTE neo tại tổ chức phiên + hậu duệ, không lọc zt; nút neo
//   duy nhất có parentId = null + AllowEdit = false (ParentId
//   entity của nút neo giữ nguyên văn), nút còn lại parentId =
//   ParentId trỏ tới nút trong cây + AllowEdit = true, chuỗi cha
//   phải về nút neo (chu trình/cha ngoài cây không thể qua CTE);
//   repo ghi chặn trùng Code trong tổ chức cấp cao nhất.
// - Department_GetTreeGridJson: SysOrganizeDmnService.GetListByOrg
//   SQL dept.OrganizeId = @org (mọi dòng cùng một cơ sở không
//   trắng) LEFT JOIN Sys_Organize/Sys_ItemsDetail lấy
//   OrganizeName/gjksmc (join miss null giữ, join nhân dòng
//   cùng Id + Code thật vẫn qua như User vòng 56), không lọc
//   zt; id = Id, parentId = ParentId nguyên văn; repo ghi chặn
//   trùng Code trong cơ sở.
// - ChargeCategory_GetTreeGridJson: hai nhánh ScopeOrg='*'/
//   cơ sở đều GetList(org, zt) lọc OrganizeId = @org (mọi dòng
//   cùng một cơ sở không trắng, '*' là giá trị thật), zt chỉ
//   lọc khi tham số không rỗng nên zt '0'/null vẫn qua; id =
//   dlId dạng chuỗi, parentId = ParentId (int) dạng chuỗi khi
//   khác 0/null, còn lại null; hasChildren đếm ParentId int
//   bằng dlId nguyên văn (kể cả ParentId = 0); repo ghi chặn
//   trùng dlCode trong cơ sở.
// Trường còn lại cùng spec form: chuỗi null/trắng thật,
// CreateTime không trắng, LastModifyTime/px nullable (px 0
// giữ), mọi trường luôn có mặt, trường lạ passthrough. Hai
// lưới 'paged' còn lại (SysMedicine/SysChargeItem
// GetGridJson) typed ở vòng 58 S4 ngay dưới.
const treeGridFields = {
  id: nonBlankStr,
  parentId: nullableStr,
  isLeaf: z.boolean(),
  expanded: z.boolean(),
  hasChildren: z.boolean(),
};

function treeFieldsInvalid(
  row: {
    id: string;
    parentId: string | null;
    isLeaf: boolean;
    expanded: boolean;
    hasChildren: boolean;
  },
  expectedId: string,
  expectedParentId: string | null,
): boolean {
  return (
    row.id !== expectedId ||
    row.parentId !== expectedParentId ||
    row.isLeaf === row.hasChildren ||
    row.expanded !== row.hasChildren
  );
}

function treeGridRowsSchema<T extends Record<string, unknown>>(
  rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>,
  pk: string,
  code: string,
  label: string,
  orgField: string | undefined,
  options: {
    joinDupPk?: boolean;
    idKey: (row: T) => string;
    parentKey: (row: T) => string | null;
    singleRoot?: boolean;
  },
) {
  return catalogGridRowsSchema(rowSchema, pk, code, label, orgField, {
    joinDupPk: options.joinDupPk,
  }).transform((rows, ctx) => {
    const parentKeys = new Set<string>();
    for (const row of rows) {
      const parentKey = options.parentKey(row);
      if (parentKey !== null) parentKeys.add(parentKey);
    }
    let invalid = rows.some(
      (row) => row.hasChildren !== parentKeys.has(options.idKey(row)),
    );
    if (!invalid && options.singleRoot === true && rows.length > 0) {
      const roots = rows.filter((row) => row.parentId === null);
      const byId = new Map(rows.map((row) => [options.idKey(row), row]));
      invalid = roots.length !== 1;
      for (const row of rows) {
        if (invalid) break;
        // Chuỗi cha của mọi nút phải về nút neo duy nhất trong
        // tối đa số nút bước: cha ngoài cây hoặc chu trình đều
        // không thể qua CTE gốc.
        let cur: T | undefined = row;
        let steps = 0;
        while (cur !== undefined && cur.parentId !== null) {
          const parentKey = options.parentKey(cur);
          cur = parentKey === null ? undefined : byId.get(parentKey);
          steps += 1;
          if (steps > rows.length) break;
        }
        if (cur === undefined || steps > rows.length) invalid = true;
      }
    }
    if (invalid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `máy chủ trả danh sách ${label} không hợp lệ`,
      });
      return z.NEVER;
    }
    return rows;
  });
}

export const ItemsTypeTreeGridRowsSchema = treeGridRowsSchema(
  z
    .object({
      Id: nonBlankStr,
      ParentId: nullableStr,
      Name: nullableStr,
      Code: nullableStr,
      Description: nullableStr,
      ...auditShape,
      ...treeGridFields,
    })
    .passthrough().superRefine(rejectSecretKeys)
    .superRefine((row, ctx) => {
      if (treeFieldsInvalid(row, row.Id, row.ParentId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'máy chủ trả danh sách loại từ điển không hợp lệ',
        });
      }
    }),
  'Id',
  'Code',
  'loại từ điển',
  undefined,
  {
    idKey: (row) => row.Id as string,
    parentKey: (row) => row.ParentId as string | null,
  },
);

export const OrganizeTreeGridRowsSchema = treeGridRowsSchema(
  z
    .object({
      Id: identityIdStr,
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
      gjjgdm: nullableStr,
      ybxzqhCode: nullableStr,
      ybxzqhName: nullableStr,
      ...auditShape,
      AllowEdit: z.boolean(),
      ...treeGridFields,
    })
    .passthrough().superRefine(rejectSecretKeys)
    .superRefine((row, ctx) => {
      // Nút neo: parentId null + AllowEdit false, ParentId entity
      // nguyên văn; nút còn lại parentId = ParentId không trắng
      // + AllowEdit true.
      const invalid =
        row.parentId === null
          ? row.AllowEdit ||
            treeFieldsInvalid(row, row.Id, null)
          : !row.AllowEdit ||
            row.parentId.trim() === '' ||
            treeFieldsInvalid(row, row.Id, row.ParentId);
      if (invalid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'máy chủ trả danh sách cây tổ chức không hợp lệ',
        });
      }
    }),
  'Id',
  'Code',
  'cây tổ chức',
  undefined,
  {
    idKey: (row) => row.Id as string,
    parentKey: (row) => row.ParentId as string | null,
    singleRoot: true,
  },
);

export const DepartmentTreeGridRowsSchema = treeGridRowsSchema(
  z
    .object({
      Id: nonBlankStr,
      OrganizeId: nonBlankStr,
      TopOrganizeId: nullableStr,
      ParentId: nullableStr,
      Name: nullableStr,
      Code: nullableStr,
      py: nullableStr,
      mzzybz: z.number().int().min(0).max(255),
      yjbz: z.boolean(),
      zxks: nullableStr,
      ybksbm: nullableStr,
      zlks: nullableStr,
      UploadYB: entityInt.nullable(),
      RevokeYB: entityInt.nullable(),
      ...auditShape,
      OrganizeName: nullableStr,
      gjksmc: nullableStr,
      ...treeGridFields,
    })
    .passthrough().superRefine(rejectSecretKeys)
    .superRefine((row, ctx) => {
      if (treeFieldsInvalid(row, row.Id, row.ParentId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'máy chủ trả danh sách cây khoa không hợp lệ',
        });
      }
    }),
  'Id',
  'Code',
  'cây khoa',
  'OrganizeId',
  {
    joinDupPk: true,
    idKey: (row) => row.Id as string,
    parentKey: (row) => row.ParentId as string | null,
  },
);

export const ChargeCategoryTreeGridRowsSchema = treeGridRowsSchema(
  z
    .object({
      dlId: entityInt,
      dlCode: nullableStr,
      dlmc: nullableStr,
      OrganizeId: nonBlankStr,
      mzzybz: nullableStr,
      mzprintreportcode: nullableStr,
      mzprintbillcode: nullableStr,
      py: nullableStr,
      ...auditShape,
      ParentId: entityInt.nullable(),
      reportdlcode: nullableStr,
      dllb: entityInt.nullable(),
      fjCode: nullableStr,
      fjmc: nullableStr,
      sn: z.number().finite().nullable(),
      ...treeGridFields,
    })
    .passthrough().superRefine(rejectSecretKeys)
    .superRefine((row, ctx) => {
      const expectedParentId =
        row.ParentId === null || row.ParentId === 0
          ? null
          : String(row.ParentId);
      if (treeFieldsInvalid(row, String(row.dlId), expectedParentId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'máy chủ trả danh sách cây nhóm thu phí không hợp lệ',
        });
      }
    }),
  'dlId',
  'dlCode',
  'cây nhóm thu phí',
  'OrganizeId',
  {
    idKey: (row) => String(row.dlId),
    parentKey: (row) =>
      row.ParentId === null ? null : String(row.ParentId),
  },
);

export const ItemsTypeTreeGridPagedSchema = bareListPagedSchema(
  ItemsTypeTreeGridRowsSchema,
);
export const OrganizeTreeGridPagedSchema = bareListPagedSchema(
  OrganizeTreeGridRowsSchema,
);
export const DepartmentTreeGridPagedSchema = bareListPagedSchema(
  DepartmentTreeGridRowsSchema,
);
export const ChargeCategoryTreeGridPagedSchema = bareListPagedSchema(
  ChargeCategoryTreeGridRowsSchema,
);

// Vòng 58 S4: hai lưới 'paged' cuối cùng còn qua
// BasePagedSchema record lỏng (danh mục thuốc, hạng mục phí)
// trong khi form 'row' của chính chúng đã typed (dot-2378/
// 2382) — đóng 25/25 action 'paged' của allowlist. Dòng {}/sai
// kiểu/thiếu trường, trùng khóa chính, lẫn cơ sở (phí), lệch
// isSynch và mảng thưa có lỗ đều qua thành lưới giả; mảng trần
// cũng qua dù gốc luôn trả đối tượng phân trang. Spec gốc đối
// chiếu trực tiếp HOSP.API + service:
// - SysMedicine_GetGridJson: luôn Paged(GetPaginationList(
//   ScopeOrg, ...)) — SQL xt_yp JOIN xt_ypsx (where cả hai
//   OrganizeId = @organizeId, '*' là phạm vi dùng chung thật)
//   LEFT JOIN xt_sfdl/xt_ypjx/xt_ypfl lấy sfdlMc/jxmc/ypflMc
//   (join miss null giữ), zt/ypflCode chỉ lọc khi tham số
//   không rỗng nên zt '0'/null vẫn qua. Dòng là SysMedicineVO
//   đủ property như form (cột không select giữ default
//   null/0, OrganizeId không select nên null thật — giữ
//   nullable bảo thủ như User vòng 56, không khóa cứng null);
//   CreateTime VO DateTime? nullable, decimal non-nullable
//   hữu hạn (0 giữ), int? nullable. isSynch là case SQL:
//   ybdm null -> '2', còn lại '1'/'0' theo thời gian đồng bộ
//   của xt_ypsx (không select vào VO) nên chỉ khóa enum
//   '0'/'1'/'2' + quan hệ với ybdm đã select. Repo ghi không
//   chặn trùng ypCode nên KHÔNG khóa trùng mã thuốc (cùng mã
//   khác ypId vẫn qua); chỉ chặn trùng ypId khóa chính.
// - SysChargeItem_GetGridJson: luôn Paged(...) hoặc
//   EmptyPaged(...) khi cơ sở không phải cơ sở y tế (rỗng
//   0/0 thật giữ), mảng trần là lệch spec. SQL a.* từ
//   xt_sfxm/xt_sfxm_base (ScopeOrg='*') WHERE a.OrganizeId =
//   @orgId nên mọi dòng cùng một cơ sở không trắng ('*' thật
//   giữ), LEFT JOIN xt_sfdl lấy sfdlmc (join miss null giữ),
//   sfdl/zt chỉ lọc khi tham số không rỗng nên zt '0'/null
//   vẫn qua. Dòng là SysChargeItemVO = entity như form +
//   sfdlmc/isSynch; sfxmId cột IDENTITY dương, CreateTime
//   không trắng, dj/zfbl decimal hữu hạn (0 giữ). isSynch
//   case SQL trên chính a.*: ybdm null -> '2'; ybdm có mà
//   LastYBUploadTime hoặc LastModifyTime null -> '0' (so
//   sánh với null không đúng); còn lại '1'/'0'. Repo ghi cả
//   hai bảng đều chặn trùng sfxmCode trong cơ sở nên trùng
//   mã không trắng trong một lưới là lệch spec.
// Trường còn lại cùng spec form: chuỗi null/trắng thật,
// LastModifyTime/px nullable (px 0 giữ), mọi trường luôn có
// mặt, trường lạ passthrough; [] thật trong đối tượng phân
// trang và trang vượt cuối giữ nguyên. Trùng khóa chính/mã/
// cơ sở so bỏ khoảng trắng bao + không phân biệt hoa-thường
// theo SQL Server như vòng 53-57; mã null/trắng lặp lại vẫn
// qua. Action 'paged' ngoài allowlist vẫn dùng chung
// BasePagedSchema như cũ (allowlist là biên gọi BFF).
const gridDecimal = z.number().finite();
const gridIsSynch = z.enum(['0', '1', '2']);

export const SysMedicineGridRowsSchema = catalogGridRowsSchema(
  z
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
      cfl: gridDecimal,
      cfdw: nullableStr,
      jl: gridDecimal,
      jldw: nullableStr,
      bzs: gridDecimal,
      bzdw: nullableStr,
      mzcls: gridDecimal,
      mzcldw: nullableStr,
      zxdw: nullableStr,
      zycls: gridDecimal,
      zycldw: nullableStr,
      cls: gridDecimal,
      cldw: nullableStr,
      djdw: nullableStr,
      lsj: gridDecimal,
      pfj: gridDecimal,
      zfbl: gridDecimal,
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
      CreateTime: nullableAuditDateTime,
      LastModifyTime: nullableAuditDateTime,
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
      yl: gridDecimal.nullable(),
      yldw: nullableStr,
      ypgg: nullableStr,
      ybdm: nullableStr,
      syts: entityInt.nullable(),
      dczdjl: gridDecimal.nullable(),
      dczdsl: gridDecimal.nullable(),
      ljzdjl: gridDecimal.nullable(),
      ljzdsl: gridDecimal.nullable(),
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
      LastYBUploadTime: nullableAuditDateTime,
      isSynch: gridIsSynch,
      mrjl: gridDecimal.nullable(),
      mrpc: nullableStr,
      isKss: nullableStr,
      kssId: nullableStr,
      jybz: nullableStr,
      ybbz: nullableStr,
      xnhybdm: nullableStr,
      bz: nullableStr,
      gjybdm: nullableStr,
      gjybmc: nullableStr,
      cxjje: gridDecimal.nullable(),
      tsypbz: nullableStr,
      dcxl: gridDecimal.nullable(),
      mbxl: gridDecimal.nullable(),
      mryf: nullableStr,
      mryfmc: nullableStr,
      ybgg: nullableStr,
      ypzsm: nullableStr,
      kcyjz: entityInt.nullable(),
    })
    .passthrough().superRefine(rejectSecretKeys)
    .superRefine((row, ctx) => {
      if ((row.ybdm === null) !== (row.isSynch === '2')) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'máy chủ trả danh sách danh mục thuốc không hợp lệ',
        });
      }
    }),
  'ypId',
  null,
  'danh mục thuốc',
);

export const SysChargeItemGridRowsSchema = catalogGridRowsSchema(
  z
    .object({
      sfxmId: entityInt.positive(),
      sfxmCode: nullableStr,
      sfxmmc: nullableStr,
      sfdlCode: nullableStr,
      badlCode: nullableStr,
      nbdlCode: nullableStr,
      OrganizeId: nonBlankStr,
      py: nullableStr,
      dw: nullableStr,
      dj: gridDecimal,
      flCode: nullableStr,
      zfbl: gridDecimal,
      zfxz: nullableStr,
      mzzybz: nullableStr,
      ssbz: nullableStr,
      tsbz: nullableStr,
      sfbz: nullableStr,
      ybdm: nullableStr,
      wjdm: nullableStr,
      ...auditShape,
      duration: entityInt.nullable(),
      bz: nullableStr,
      dwjls: entityInt.nullable(),
      jjcl: entityInt.nullable(),
      zxks: nullableStr,
      gg: nullableStr,
      LastYBUploadTime: nullableAuditDateTime,
      ssdj: nullableStr,
      sqlx: nullableStr,
      ybbz: nullableStr,
      xnhybdm: nullableStr,
      gjybdm: nullableStr,
      cxjje: gridDecimal.nullable(),
      pzwh: nullableStr,
      sccj: nullableStr,
      gjybmc: nullableStr,
      iswzsame: nullableStr,
      sfdlmc: nullableStr,
      isSynch: gridIsSynch,
    })
    .passthrough().superRefine(rejectSecretKeys)
    .superRefine((row, ctx) => {
      const invalid =
        (row.ybdm === null) !== (row.isSynch === '2') ||
        (row.ybdm !== null &&
          (row.LastYBUploadTime === null || row.LastModifyTime === null) &&
          row.isSynch !== '0');
      if (invalid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'máy chủ trả danh sách hạng mục phí không hợp lệ',
        });
      }
    }),
  'sfxmId',
  'sfxmCode',
  'hạng mục phí',
  'OrganizeId',
);

export const SysMedicineGridPagedSchema = makeBasePagedSchema(
  SysMedicineGridRowsSchema,
  false,
);
export const SysChargeItemGridPagedSchema = makeBasePagedSchema(
  SysChargeItemGridRowsSchema,
  false,
);

const TYPED_PAGED_SCHEMAS: Record<
  string,
  z.ZodType<unknown, z.ZodTypeDef, unknown>
> = {
  SysMedicineUsage_GetGridJson: SysMedicineUsageGridPagedSchema,
  SysNation_GetGridJson: SysNationGridPagedSchema,
  SysNationality_GetGridJson: SysNationalityGridPagedSchema,
  SysMedicineUnit_GetGridJson: SysMedicineUnitGridPagedSchema,
  SysMedicineStorageIOMode_GetGridJson:
    SysMedicineStorageIOModeGridPagedSchema,
  SysMedicineClassification_GetGridJson:
    SysMedicineClassificationGridPagedSchema,
  SysMedicineFormulation_GetGridJson: SysMedicineFormulationGridPagedSchema,
  SysTCMSyndrome_GetGridJson: SysTCMSyndromeGridPagedSchema,
  SysDiagnosis_GetGridJson: SysDiagnosisGridPagedSchema,
  SysDiagnosis_SurgeryGetGridJson: SurgeryGridPagedSchema,
  SysGlobalConfig_GetGridJson: SysGlobalConfigGridPagedSchema,
  Application_GetGridJson: ApplicationGridPagedSchema,
  Duty_GetGridJson: DutyGridPagedSchema,
  RehabChargeClassification_GetRehabChargeClassificationList:
    RehabChargeClassificationGridPagedSchema,
  RehabChargeItem_GetRehabChargeItemList: RehabChargeItemGridPagedSchema,
  ItemsData_GetGridJson: ItemsDataGridPagedSchema,
  Organize_GetGridJson: OrganizeGridPagedSchema,
  Ward_GetGridJson: WardGridPagedSchema,
  User_GetGridJson: UserGridPagedSchema,
  ItemsType_GetTreeGridJson: ItemsTypeTreeGridPagedSchema,
  Organize_GetTreeGridJson: OrganizeTreeGridPagedSchema,
  Department_GetTreeGridJson: DepartmentTreeGridPagedSchema,
  ChargeCategory_GetTreeGridJson: ChargeCategoryTreeGridPagedSchema,
  SysMedicine_GetGridJson: SysMedicineGridPagedSchema,
  SysChargeItem_GetGridJson: SysChargeItemGridPagedSchema,
};

/** Danh sách action 'paged' đã typed (cách dùng thuốc vòng 40 + sáu lưới từ điển vòng 53 + bốn lưới danh mục vòng 54 + bốn lưới mảng trần vòng 55 + bốn lưới vòng 56 + bốn lưới cây vòng 57 + hai lưới thuốc/hạng mục phí vòng 58 = 25/25 allowlist). */
export const BASE_TYPED_PAGED_ACTIONS: readonly string[] = Object.freeze(
  Object.keys(TYPED_PAGED_SCHEMAS),
);

/** Schema kind 'paged' theo action: lưới đã đối chiếu spec typed, còn lại dùng chung. */
export function basePagedSchemaForAction(
  action: string,
): z.ZodType<unknown, z.ZodTypeDef, unknown> {
  return Object.hasOwn(TYPED_PAGED_SCHEMAS, action)
    ? TYPED_PAGED_SCHEMAS[action]
    : BasePagedSchema;
}

// dot-2377 (partial-fix329, verify369/370): nhóm đồng nhất tiếp
// theo trong 17 'row' còn lỏng — SysDiagnosis/SysGlobalConfig/
// SysTCMSyndrome GetFormJson, port schema web-base-hosp dot-2365
// sau đối chiếu spec trực tiếp (BaseController.Catalog.cs:
// SysTCMSyndrome/SysDiagnosis FindEntity(KeyInt(r)),
// SysGlobalConfig GetForm(Key(r)) = FindEntity(Id); không khóa/
// không thấy -> data null giữ nguyên). RepositoryBase.FindEntity
// chỉ query PK, không lọc OrganizeId nên OrganizeId TCM/Diagnosis
// giữ nullable bảo thủ ('*'/legacy). Entity Domain: PK int
// (zhId/zdId), Id GlobalConfig string không trắng (P(r) trim, bỏ
// khóa trắng, query equality), string còn lại null/trắng thật
// (nullability cột chưa chứng minh, mẫu dot-2235),
// CreatorCode/LastModifierCode/zt string (zt '0'/null giữ),
// CreateTime DateTime non-nullable chuỗi không trắng (Newtonsoft
// không bỏ null nên mọi property luôn có mặt), LastModifyTime
// DateTime?, px int?. Record lỏng cũ cho {}/{zhId:"7"}/{zt:1} qua
// như bản ghi thật. 14 'row' còn lại giữ BaseRowSchema record
// lỏng — residual riêng từng nhóm.
export const SysTCMSyndromeFormSchema = z
  .object({
    zhId: entityInt,
    OrganizeId: nullableStr,
    zhCode: nullableStr,
    zhmc: nullableStr,
    py: nullableStr,
    wb: nullableStr,
    ...auditShape,
  })
  .passthrough().superRefine(rejectSecretKeys);

export const SysGlobalConfigFormSchema = z
  .object({
    Id: nonBlankStr,
    Name: nullableStr,
    Code: nullableStr,
    Value: nullableStr,
    Memo: nullableStr,
    ...auditShape,
  })
  .passthrough().superRefine(rejectSecretKeys);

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
    zdlx: nullableStr,
    ybnhlx: nullableStr,
    gjybdm: nullableStr,
    zdCode_yb: nullableStr,
    zdmc_yb: nullableStr,
    mxb: nullableStr,
  })
  .passthrough().superRefine(rejectSecretKeys);

// dot-2378 (partial-fix330, verify371/375): nhóm đồng nhất tiếp
// theo trong 14 'row' còn lỏng — RehabChargeClassification/
// RehabChargeItem/ChargeCategory/SysChargeItem GetFormJson, port
// schema web-base-hosp dot-2364/2368 sau đối chiếu spec trực tiếp
// (BaseController.RehabProduct.cs: RehabChargeClassification repo
// FirstOrDefault(OrganizeId==Org && sfflId==key), RehabChargeItem
// RehabilitationDmnService SQL kf_sfxm.* + sfflName LEFT JOIN
// kf_sffl WHERE OrganizeId=@Org AND sfxmId=@key ->
// RehabChargeItemVO; BaseController.Settlement.cs:
// ChargeCategory/SysChargeItem KeyInt(r) (không khóa -> data
// null), ScopeOrg="*" đọc entity Base (xt_sfdl_base/
// xt_sfxm_Base), còn lại entity thường (xt_sfdl/xt_sfxm) — hai
// cặp trùng hệt field, GetForm = FindEntity(PK) chỉ query PK).
// Rehab PK string + OrganizeId không trắng (query equality,
// Org(r) throw khi trắng), CollectionMethod int non-nullable,
// duration int?, sfflName nullable (join miss); ChargeCategory/
// SysChargeItem PK int, OrganizeId nullable bảo thủ (FindEntity
// không lọc org), ParentId/dllb/duration/dwjls/jjcl int?,
// dj/zfbl decimal non-nullable hữu hạn (cột DB nullable -> null
// map 0), sn/cxjje decimal?, LastYBUploadTime DateTime?. String
// còn lại null/trắng thật (nullability cột chưa chứng minh, mẫu
// dot-2235), CreatorCode/LastModifierCode/zt string (zt '0'/null
// giữ), CreateTime DateTime non-nullable chuỗi không trắng
// (Newtonsoft không bỏ null nên mọi property luôn có mặt),
// LastModifyTime DateTime?, px int? (auditShape web đã gồm px).
// Record lỏng cũ cho {}/{sfflId:1}/{dlId:"1"}/{zt:1} qua như bản
// ghi thật; nay typed fail-closed theo action, passthrough field
// lạ. 10 'row' còn lại giữ BaseRowSchema record lỏng — residual
// riêng từng nhóm.
const entityDecimal = z.number().finite();

export const RehabChargeClassificationFormSchema = z
  .object({
    sfflId: nonBlankStr,
    OrganizeId: nonBlankStr,
    Code: nullableStr,
    Name: nullableStr,
    py: nullableStr,
    ...auditShape,
  })
  .passthrough().superRefine(rejectSecretKeys);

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
    sfflName: nullableStr,
  })
  .passthrough().superRefine(rejectSecretKeys);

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
    ParentId: entityInt.nullable(),
    reportdlcode: nullableStr,
    dllb: entityInt.nullable(),
    fjCode: nullableStr,
    fjmc: nullableStr,
    sn: entityDecimal.nullable(),
  })
  .passthrough().superRefine(rejectSecretKeys);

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
    ...auditShape,
    duration: entityInt.nullable(),
    bz: nullableStr,
    dwjls: entityInt.nullable(),
    jjcl: entityInt.nullable(),
    zxks: nullableStr,
    gg: nullableStr,
    LastYBUploadTime: nullableAuditDateTime,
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
  .passthrough().superRefine(rejectSecretKeys);

// dot-2380 (partial-fix332, verify377): nhóm đồng nhất tiếp theo
// trong 10 'row' còn lỏng — Application/ItemsData/ItemsType
// GetFormJson, port schema web-base-hosp dot-2372 sau đối chiếu spec
// trực tiếp (BaseController.Sys.cs:612 Application FindEntity(Key(r)),
// BaseController.Sys2.cs:66/133 ItemsData/ItemsType FindEntity(Key(r));
// Key=P trim bỏ khóa trắng, không khóa/không thấy -> data null giữ
// nguyên). FindEntity chỉ query PK, không lọc OrganizeId nên
// TopOrganizeId/OrganizeId giữ nullable bảo thủ (ItemsData OrganizeId
// '*' dùng chung thật), Id không trắng (query equality theo khóa).
// Entity Domain/Entity/SystemManage: SysApplicationEntity 8 property
// (Id/Name/Host + audit, KHÔNG có px — auditShape web dot-2376 có px
// nên nhóm này dùng auditShapeNoPx, không spread nguyên),
// SysItemsDetailEntity 14 property (TopOrganizeId/OrganizeId/ItemId/
// ParentId/Name/Code/Description, px int?), SysItemsEntity 11
// property (ParentId/Name/Code/Description, px int?). String còn lại
// null/trắng thật (nullability cột chưa chứng minh, mẫu dot-2235;
// ParentId null, zt '0' thật), CreatorCode/LastModifierCode/zt string,
// CreateTime DateTime non-nullable chuỗi không trắng (Newtonsoft
// không bỏ null nên mọi property luôn có mặt), LastModifyTime
// DateTime?. Record lỏng cũ cho {}/{Id:5}/{zt:1} qua như bản ghi
// thật; nay typed fail-closed theo action, passthrough field lạ.
// 7 'row' còn lại giữ BaseRowSchema record lỏng — residual riêng
// từng nhóm.
const auditShapeNoPx = {
  CreatorCode: nullableStr,
  CreateTime: auditDateTime,
  LastModifyTime: nullableAuditDateTime,
  LastModifierCode: nullableStr,
  zt: nullableStr,
};

export const ApplicationFormSchema = z
  .object({
    Id: identityIdStr,
    Name: nullableStr,
    Host: nullableStr,
    ...auditShapeNoPx,
  })
  .passthrough().superRefine(rejectSecretKeys);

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
    ...auditShapeNoPx,
  })
  .passthrough().superRefine(rejectSecretKeys);

export const ItemsTypeFormSchema = z
  .object({
    Id: nonBlankStr,
    ParentId: nullableStr,
    Name: nullableStr,
    Code: nullableStr,
    Description: nullableStr,
    px: entityInt.nullable(),
    ...auditShapeNoPx,
  })
  .passthrough().superRefine(rejectSecretKeys);

// dot-2381 (partial-fix333, verify378): nhóm đồng nhất tiếp theo
// trong 7 'row' còn lỏng — Organize/Department/Duty GetFormJson,
// port schema web-base-hosp dot-2370 sau đối chiếu spec trực tiếp
// (BaseController.Sys.cs:86/207 Organize/Department FindEntity(Key(r)),
// :296 Duty GetForm(Key(r)) = FindEntity (SysDutyRepo); Key=P trim bỏ
// khóa trắng, không khóa/không thấy -> data null giữ nguyên).
// RepositoryBase.FindEntity:61 chỉ query PK Id=@pk, không lọc
// OrganizeId nên OrganizeId/TopOrganizeId giữ nullable bảo thủ, Id
// không trắng (query equality theo khóa). Entity
// Domain/Entity/SystemManage: SysOrganizeEntity 24 property,
// SysDepartmentEntity 20 (mzzybz byte non-nullable 0..255, yjbz bool
// non-nullable, UploadYB/RevokeYB int?), SysDutyEntity 10; px int?
// (auditShape web dot-2376 đã gồm px), LastModifyTime DateTime?,
// string còn lại null/trắng thật (nullability cột chưa chứng minh,
// mẫu dot-2235; ParentId/Email/Description null, zt '0' thật),
// CreatorCode/LastModifierCode/zt string, CreateTime DateTime
// non-nullable chuỗi không trắng (Newtonsoft không bỏ null nên mọi
// property luôn có mặt). Record lỏng cũ cho {}/{Id:5}/{zt:1} qua như
// bản ghi thật; nay typed fail-closed theo action, passthrough field
// lạ. 4 'row' còn lại (Ward/User/SysMedicine_GetFormJson/
// SysMedicine_GetKssById) giữ BaseRowSchema record lỏng — residual
// riêng từng nhóm.
export const OrganizeFormSchema = z
  .object({
    Id: identityIdStr,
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
    gjjgdm: nullableStr,
    ybxzqhCode: nullableStr,
    ybxzqhName: nullableStr,
    ...auditShape,
  })
  .passthrough().superRefine(rejectSecretKeys);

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
    zxks: nullableStr,
    ybksbm: nullableStr,
    zlks: nullableStr,
    UploadYB: entityInt.nullable(),
    RevokeYB: entityInt.nullable(),
    ...auditShape,
  })
  .passthrough().superRefine(rejectSecretKeys);

export const DutyFormSchema = z
  .object({
    Id: nonBlankStr,
    Name: nullableStr,
    Code: nullableStr,
    Description: nullableStr,
    ...auditShape,
  })
  .passthrough().superRefine(rejectSecretKeys);

// dot-2382 (partial-fix334, verify379): đóng 4/25 'row' còn lỏng
// cuối cùng — Ward/User/SysMedicine_GetFormJson/
// SysMedicine_GetKssById, port schema web-base-hosp
// dot-2366/2369/2371 sau đối chiếu spec trực tiếp
// (BaseController.Settlement.cs:751 Ward FindEntity(KeyInt(r)),
// RepositoryBase:61 chỉ query PK không lọc OrganizeId nên
// OrganizeId nullable bảo thủ; BaseController.UserStaff.cs:48
// User Safe(GetSysUserByUserId(Key(r))) SQL select a.* from
// Sys_User where a.Id=@userId -> SysUserVO, Safe cắt
// password/secretkey/accesskey, Id không trắng;
// BaseController.Pharmacy.cs:62 SysMedicine_GetFormJson KeyInt
// -> SysMedicineDmnService.GetFormJson SQL xt_yp LEFT JOIN
// xt_ypsx/xt_sfdl/xt_ypjx/xt_ypfl/xt_ypyf WHERE ypId=@ypId
// không lọc OrganizeId -> SysMedicineVO 94 property, cột không
// select giữ default null/0, CreateTime VO DateTime? nên
// nullable khác auditShape entity; :129 SysMedicine_GetKssById
// GetKssInfo(Key(r,"Id","id","keyValue"), Org(r)) =
// FindEntity(Id==Key && OrganizeId==Org) ->
// SysMedicineAntibioticInfoEntity 19 property KHÔNG có px nên
// dùng auditShapeNoPx, Id/OrganizeId không trắng; không khóa/
// không thấy -> data null giữ nguyên). PK int (bqId/ypId),
// ypsxId/mrbzq/ypcd int non-nullable (LEFT JOIN null map 0),
// cfl/jl/bzs/mzcls/zycls/cls/lsj/pfj/zfbl decimal non-nullable
// hữu hạn (cột DB nullable -> null map 0), medid/medextid/px/
// syts/kcyjz int?, yl/dczdjl/dczdsl/ljzdjl/ljzdsl/mrjl/cxjje/
// dcxl/mbxl + Kss jlfwBegin/jlfwEnd/pcfwBegin/pcfwEnd/DDDnum/xj
// decimal?, Locked bool?, LastModifyTime/zjtzsj/
// LastYBUploadTime DateTime?, string còn lại null/trắng thật
// (nullability cột chưa chứng minh, mẫu dot-2235; field VO User
// không có cột Sys_User nên null thật, zt '0' thật),
// CreatorCode/LastModifierCode/zt string, CreateTime entity
// DateTime non-nullable chuỗi không trắng (Newtonsoft không bỏ
// null nên mọi property luôn có mặt). Record lỏng cũ cho
// {}/{bqId:"1"}/{zt:1} qua như bản ghi thật; nay typed
// fail-closed theo action, passthrough field lạ, 25/25 'row'
// đã typed.
export const WardFormSchema = z
  .object({
    bqId: entityInt,
    bqCode: nullableStr,
    bqmc: nullableStr,
    OrganizeId: nullableStr,
    py: nullableStr,
    ...auditShape,
    kzr_gh: nullableStr,
    hsz_gh: nullableStr,
    kfzlsz_gh: nullableStr,
  })
  .passthrough().superRefine(rejectSecretKeys);

export const UserFormSchema = z
  .object({
    Id: nonBlankStr,
    TopOrganizeId: nullableStr,
    Account: nullableStr,
    LanguageType: nullableStr,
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
  .passthrough().superRefine(rejectSecretKeys);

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
    CreateTime: nullableAuditDateTime,
    LastModifyTime: nullableAuditDateTime,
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
    LastYBUploadTime: nullableAuditDateTime,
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
  .passthrough().superRefine(rejectSecretKeys);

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
    ...auditShapeNoPx,
    kssjldw: nullableStr,
  })
  .passthrough().superRefine(rejectSecretKeys);

const TYPED_ROW_SCHEMAS: Record<
  string,
  z.ZodType<unknown, z.ZodTypeDef, unknown>
> = {
  SysDiagnosis_SurgeryUpGetGridJson: SurgeryFormSchema,
  SysNation_GetFormJson: SysNationFormSchema,
  SysNationality_GetFormJson: SysNationalityFormSchema,
  SysMedicineUsage_GetFormJson: SysMedicineUsageFormSchema,
  SysMedicineFormulation_GetFormJson: SysMedicineFormulationFormSchema,
  SysMedicineUnit_GetFormJson: SysMedicineUnitFormSchema,
  SysMedicineClassification_GetFormJson: SysMedicineClassificationFormSchema,
  SysMedicineStorageIOMode_GetFormJson: SysMedicineStorageIOModeFormSchema,
  SysTCMSyndrome_GetFormJson: SysTCMSyndromeFormSchema,
  SysGlobalConfig_GetFormJson: SysGlobalConfigFormSchema,
  SysDiagnosis_GetFormJson: SysDiagnosisFormSchema,
  RehabChargeClassification_GetFormJson: RehabChargeClassificationFormSchema,
  RehabChargeItem_GetFormJson: RehabChargeItemFormSchema,
  ChargeCategory_GetFormJson: ChargeCategoryFormSchema,
  SysChargeItem_GetFormJson: SysChargeItemFormSchema,
  Application_GetFormJson: ApplicationFormSchema,
  ItemsData_GetFormJson: ItemsDataFormSchema,
  ItemsType_GetFormJson: ItemsTypeFormSchema,
  Organize_GetFormJson: OrganizeFormSchema,
  Department_GetFormJson: DepartmentFormSchema,
  Duty_GetFormJson: DutyFormSchema,
  Ward_GetFormJson: WardFormSchema,
  User_GetFormJson: UserFormSchema,
  SysMedicine_GetFormJson: SysMedicineFormSchema,
  SysMedicine_GetKssById: SysMedicineKssFormSchema,
};

/**
 * dot-2382: khóa residual verify379 — 25/25 action 'row' của
 * allowlist (base-actions.ts) đã typed sau vòng này nên record
 * lỏng cũ không còn là fallback (export đã gỡ ở trên): action
 * 'row' mới thêm vào allowlist mà chưa khai schema typed theo
 * spec .NET sẽ bị chặn fail-closed thay vì lặng lẽ qua BFF như
 * bản ghi thật. Danh sách typed export để test khóa bằng đúng
 * danh sách action 'row' của cả hai allowlist (25, không trùng);
 * thêm action 'row' hợp lệ phải khai schema ở bảng trên và cập
 * nhật khóa test một cách có ý thức.
 */
export const BASE_TYPED_ROW_ACTIONS: readonly string[] = Object.freeze(
  Object.keys(TYPED_ROW_SCHEMAS),
);

/** Schema kind 'row' theo action: chỉ action đã đối chiếu spec mới có schema; ngoài bảng fail-closed. */
export function baseRowSchemaForAction(
  action: string,
): z.ZodType<unknown, z.ZodTypeDef, unknown> {
  return Object.hasOwn(TYPED_ROW_SCHEMAS, action)
    ? TYPED_ROW_SCHEMAS[action].nullable()
    : z.never();
}

// dot-2374 (partial-fix326, verify366; mẫu web-base-hosp dot-2361):
// spec trực tiếp HOSP.API BaseController — cả 46 action 'ack'
// (base-actions.ts) đều chỉ return Ok(string[, extra]) nên data
// luôn là object {message: string, ...extra} (extra {id} của
// SysMedicine_SubmitKssForm); message "" là thành công thật. Union
// cũ bool/chuỗi/số/record lỏng/null cho data true/"x"/123/{} qua
// schema rồi baseAckError coi là thành công giả. Nay fail-closed:
// thiếu/sai kiểu message -> BAD_SCHEMA tường minh; data null vẫn
// do parseBaseEnvelope trả null và baseAckError chặn không xác
// nhận; extra giữ nguyên passthrough.
/** Kết quả ghi {message, ...extra} — chuẩn hóa {result}. */
export const BaseAckSchema = z
  .object({ message: z.string() })
  .passthrough().superRefine(rejectSecretKeys)
  .transform((result) => ({ result }));
export type BaseAck = z.infer<typeof BaseAckSchema>;

// Vòng 16 S2 (LC-039): AuthCancelAllOrganize gốc chỉ trả
// Ok("Thao tác thành công.") — không kèm số dòng đã xóa. Ack
// thông điệp lạ hoặc trường số đếm bịa (deletedCount/count) kèm
// theo là lệch spec, không được thành công giả; số đếm ủy quyền
// sau hủy phải lấy từ lần đọc lại checkstate, không suy từ ack.
// Action ack khác giữ BaseAckSchema (message tự do + extra thật
// như {id} của SysMedicine_SubmitKssForm).
export const AuthCancelAllAckSchema = z
  .object({ message: z.literal('Thao tác thành công.') })
  .strict()
  .transform((result) => ({ result }));

/** Schema kind 'ack' theo action: AuthCancelAll chốt đúng gốc, còn lại dùng chung. */
export function baseAckSchemaForAction(
  action: string,
): z.ZodType<unknown, z.ZodTypeDef, unknown> {
  return action === 'Application_AuthCancelAllOrganize'
    ? AuthCancelAllAckSchema
    : BaseAckSchema;
}

// dot-3366 (vòng 4 slice 5/6): 7 action kind 'any' còn lại trong
// allowlist BFF trước đây qua z.unknown() passthrough — payload
// lệch spec lọt tới caller rồi bị lọc/nén thành rỗng giả (vd
// SysChargeItem_GetYbbxblData caller lọc dòng không phải object
// thành [] + thông báo "dữ liệu rỗng thật", Staff_OutpatientExport
// chỉ kiểm contentBase64 truthy). Đối chiếu spec trực tiếp
// HOSP.API BaseController, KHÔNG đổi allowlist/kind:
// - SysMedicine_GetFloatingYPXXJson/GetYbName/
//   GetFloatingYPXNHXXJson (Pharmacy.cs) + SysChargeItem_
//   GetYbbxblData (Settlement.cs): IList<VO> -> BaseRowsSchema
//   như kind 'rows' ([] thật giữ, non-array/dòng rác fail).
// - SysMedicine_GetItemDetailsByCode: {result} với result là
//   string|null thật (GetTradePricePlus FirstOrDefault<string>,
//   không thấy mã -> null, '' giữ); thiếu/sai kiểu fail.
// - Staff_OutpatientExport (UserStaff.cs): {fileName, contentType,
//   contentBase64} đều chuỗi không trắng, contentBase64 là base64
//   chuẩn Convert.ToBase64String (không rỗng) — fileName/contentType
//   sai kiểu không còn lọt thành tên/MIME giả ở caller.
// - ClientsData_GetClientsDataJson: {dataItems, topOrganize} đúng
//   chiếu tối thiểu backend (mirror parser caller ClientsDataPanel
//   dot-3355, nay chặn ngay tại BFF): khóa lạ/trường nhạy cảm lọt
//   thêm, mã trống/khóa nguy hiểm, tên mục sai kiểu, cơ sở thiếu/
//   trùng Id hoặc thừa trường đều fail; {} và [] rỗng thật giữ.
// - Home_GetVisitNum (caller trực tiếp visit-num.ts, không qua
//   allowlist BFF): VisitNumBO {OutpatientList, InpatientList}
//   (Pascal hoặc camel) mỗi mục {num: int >= 0 | null}; data null
//   là thật (root không thống kê) nên nullable riêng action này.
// Action 'any' ngoài bảng -> z.never() fail-closed như 'row'
// dot-2382: thêm action 'any' phải khai schema typed theo spec.
export const ItemDetailsByCodeSchema = z
  .object({ result: nullableStr })
  .passthrough().superRefine(rejectSecretKeys);

const base64FileContent = z
  .string()
  .refine(
    (v) =>
      v.length > 0 &&
      /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(v),
    'nội dung tập tin không hợp lệ',
  );

export const StaffExportSchema = z
  .object({
    fileName: nonBlankStr,
    contentType: nonBlankStr,
    contentBase64: base64FileContent,
  })
  .passthrough().superRefine(rejectSecretKeys);

function isPlainRecordValue(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function isClientsDataValue(data: unknown): boolean {
  if (!isPlainRecordValue(data)) return false;
  const keys = Object.keys(data);
  if (keys.length !== 2 || !('dataItems' in data) || !('topOrganize' in data)) return false;
  if (!isPlainRecordValue(data.dataItems) || !Array.isArray(data.topOrganize)) return false;
  const seenTypeCodes = new Set<string>();
  for (const [typeCode, entries] of Object.entries(data.dataItems)) {
    // Vòng 70 S4: mã từ điển là khóa object phía client nên
    // biến thể prototype và trùng khác hoa-thường đều mơ hồ.
    const typeKey = typeCode.trim().toLowerCase();
    if (
      !typeKey ||
      isUnsafeKey(typeCode) ||
      seenTypeCodes.has(typeKey) ||
      !isPlainRecordValue(entries)
    ) {
      return false;
    }
    seenTypeCodes.add(typeKey);
    const seenEntryCodes = new Set<string>();
    for (const [entryCode, entryName] of Object.entries(entries)) {
      const entryKey = entryCode.trim().toLowerCase();
      if (!entryKey || isUnsafeKey(entryCode) || seenEntryCodes.has(entryKey)) {
        return false;
      }
      seenEntryCodes.add(entryKey);
      if (entryName !== null && typeof entryName !== 'string') return false;
    }
  }
  const seenOrgIds = new Set<string>();
  for (const org of data.topOrganize) {
    if (!isPlainRecordValue(org)) return false;
    if (Object.keys(org).sort().join(',') !== 'Code,Id,Name,ShortName,zt') return false;
    if (typeof org.Id !== 'string' || !org.Id.trim()) return false;
    // Vòng 68 S4: so trùng Id bỏ khoảng trắng bao + hạ thường
    // theo so sánh SQL Server như các họ rows khác; trùng
    // khác nội dung là payload mơ hồ, không giữ cả hai.
    const orgKey = org.Id.trim().toLowerCase();
    if (seenOrgIds.has(orgKey)) return false;
    for (const field of ['Code', 'Name', 'ShortName', 'zt'] as const) {
      if (org[field] !== null && typeof org[field] !== 'string') return false;
    }
    seenOrgIds.add(orgKey);
  }
  return true;
}

export const ClientsDataSchema = z.custom<Record<string, unknown>>(isClientsDataValue, {
  message: 'dữ liệu khởi tạo không hợp lệ',
});

const visitNumList = z.array(
  z
    .object({
      num: z
        .number()
        .refine((v) => Number.isSafeInteger(v) && v >= 0, 'số lượng khám không hợp lệ')
        .nullable(),
    })
    .passthrough().superRefine(rejectSecretKeys),
);

export const VisitNumSchema = z.union([
  z.object({ OutpatientList: visitNumList, InpatientList: visitNumList }).passthrough().superRefine(rejectSecretKeys),
  z.object({ outpatientList: visitNumList, inpatientList: visitNumList }).passthrough().superRefine(rejectSecretKeys),
]);

const TYPED_ANY_SCHEMAS: Record<string, z.ZodType<unknown, z.ZodTypeDef, unknown>> = {
  ClientsData_GetClientsDataJson: ClientsDataSchema,
  SysMedicine_GetFloatingYPXXJson: BaseRowsSchema,
  SysMedicine_GetYbName: BaseRowsSchema,
  SysMedicine_GetFloatingYPXNHXXJson: BaseRowsSchema,
  SysMedicine_GetItemDetailsByCode: ItemDetailsByCodeSchema,
  SysChargeItem_GetYbbxblData: BaseRowsSchema,
  Staff_OutpatientExport: StaffExportSchema,
  Home_GetVisitNum: VisitNumSchema.nullable(),
};

/** Danh sách action 'any' đã typed (7 allowlist BFF + Home_GetVisitNum trực tiếp). */
export const BASE_TYPED_ANY_ACTIONS: readonly string[] = Object.freeze(
  Object.keys(TYPED_ANY_SCHEMAS),
);

/** Schema kind 'any' theo action: ngoài bảng fail-closed, không passthrough. */
export function baseAnySchemaForAction(
  action: string,
): z.ZodType<unknown, z.ZodTypeDef, unknown> {
  return Object.hasOwn(TYPED_ANY_SCHEMAS, action) ? TYPED_ANY_SCHEMAS[action] : z.never();
}

/**
 * dot-3366: data null/thiếu trong envelope thành công trước đây
 * trả null cho mọi kind — 'paged'/'rows'/'any' thành {ok:true,
 * data:null, count:0} rỗng giả ở BFF. Spec backend: Paged()/
 * EmptyPaged() luôn object, IList/List luôn mảng ([] thật),
 * 7 action 'any' allowlist luôn mảng/object; null thật chỉ có ở
 * 'row' (không thấy bản ghi), 'ack' (baseAckError chặn riêng) và
 * Home_GetVisitNum (root không thống kê). Ngoài các ca đó null
 * là lệch spec -> lỗi tường minh tiếng Việt, không fake-empty.
 */
export function assertBaseResultData(
  action: string,
  kind: 'paged' | 'rows' | 'row' | 'ack' | 'any',
  data: unknown,
): void {
  if (data !== null) return;
  if (kind === 'row' || kind === 'ack' || action === 'Home_GetVisitNum') return;
  throw new BaseApiError('Dữ liệu trả về không đúng định dạng', 'BAD_SCHEMA');
}

// Vòng 20 S5: token dịch vụ là GUID/JWT ASCII không khoảng
// trắng — chuỗi trắng/chứa khoảng trắng là lệch đặc tả, không
// đệm và không gắn vào envelope như token thật.
const GetTokenDataSchema = z
  .object({ token: z.string().regex(/^[!-~]+$/, 'mã truy cập không hợp lệ') })
  .passthrough().superRefine(rejectSecretKeysExceptToken);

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

interface BaseEnvelope {
  code: number;
  msg?: string | null;
  sub_code?: string | null;
  sub_msg?: string | null;
  data?: unknown;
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
  if (subMsg) return subMsg;
  const msg = typeof env.msg === 'string' ? env.msg.trim() : '';
  if (msg) return msg;
  const subCode = typeof env.sub_code === 'string' ? env.sub_code.trim() : '';
  if (subCode) return `Thao tác thất bại (${subCode})`;
  return env.code === 20000
    ? 'Lỗi hệ thống, vui lòng thử lại sau'
    : `Lỗi nghiệp vụ (mã ${env.code})`;
}

/**
 * Unwrap envelope HOSP.API (kể cả dạng bọc {httpStatus,message,busData} của
 * BaseAPI nếu qua gateway): code != 10000 throw BaseApiError giữ nguyên
 * sub_msg/sub_code; data null trả null (đọc form/list rỗng thật — ack ghi
 * được guard riêng ở baseAckError); data sai schema throw generic.
 */
export function parseBaseEnvelope<T>(json: unknown, dataSchema: z.ZodType<T, z.ZodTypeDef, unknown>): T {
  // Vòng 79 S4: envelope Proxy giả descriptor code/data rồi
  // đổi giá trị ở các lần đọc sau của cổng; revoked còn ném
  // TypeError ngay tại Array.isArray — chốt isProxy trước.
  if (
    !json ||
    typeof json !== 'object' ||
    types.isProxy(json) ||
    Array.isArray(json)
  ) {
    throw new BaseApiError('Dữ liệu trả về không đúng định dạng', 'BAD_SCHEMA');
  }
  const outer = json as Record<string, unknown>;
  // Vòng 78 S4: envelope accessor (data/code là getter đổi
  // giá trị giữa các lần đọc của cổng, hoặc ném lỗi) không
  // phải JSON thật — chốt theo descriptor trước khi đọc.
  const hasAccessor = (rec: object): boolean =>
    Object.values(Object.getOwnPropertyDescriptors(rec)).some(
      (descriptor) =>
        descriptor.get !== undefined || descriptor.set !== undefined,
    );
  if (hasAccessor(outer)) {
    throw new BaseApiError('Dữ liệu trả về không đúng định dạng', 'BAD_SCHEMA');
  }
  // Vòng 20 S5: khóa bọc trùng khác hoa-thường hoặc httpStatus
  // lệch kiểu (chuỗi "500", null, lẻ) là envelope mơ hồ/lệch
  // đặc tả — trước đây httpStatus chuỗi bị bỏ qua rồi busData
  // thành công vẫn được nhận, nuốt lỗi gateway lặng lẽ. Có mặt
  // thì phải đúng một khóa và là số nguyên HTTP 100..599.
  // Vòng 27 S5: kiểm trùng theo thường hóa mọi khóa envelope,
  // không chỉ hai cách viết đã biết — {code:10000, Code:40004},
  // {data, Data} hay khóa bọc viết lạ (HTTPStatus=401 cạnh
  // busData thành công) trước đây bị bỏ qua một nửa rồi nhận
  // thành công. Khóa envelope cấp ngoài cạnh busData cũng mơ
  // hồ (hai nguồn code/data) nên từ chối thay vì chọn một.
  // Vòng 75 S4: nhận diện khóa envelope theo chuẩn hóa vòng
  // 74 (NFKC/đồng dạng/dấu phân cách) thay hạ thường exact —
  // khóa lỗi ngụy trang (cоde=40004, http_status=500,
  // bus_data lỗi) cạnh thành công từng bị bỏ qua lặng; biến
  // thể không canonical của httpStatus/busData vẫn bị chốt ở
  // kiểm canonical ngay dưới.
  // Vòng 76 S4: nhận diện theo dạng gấp đầy đủ (dấu/leet)
  // như quét bí mật — códe/c0de/httpSt4tus/busD4ta lỗi cạnh
  // thành công từng bị bỏ qua lặng theo chuẩn hóa vòng 74.
  const keysNamed = (rec: Record<string, unknown>, name: string) =>
    Object.keys(rec).filter(
      (k) =>
        foldSecretKey(normalizeScanKey(k)) ===
        foldSecretKey(normalizeScanKey(name)),
    );
  const statusKeys = keysNamed(outer, 'httpstatus');
  const busKeys = keysNamed(outer, 'busdata');
  if (
    statusKeys.length > 1 ||
    busKeys.length > 1 ||
    (statusKeys.length === 1 &&
      !['httpStatus', 'HttpStatus'].includes(statusKeys[0])) ||
    (busKeys.length === 1 && !['busData', 'BusData'].includes(busKeys[0])) ||
    (busKeys.length === 1 &&
      ['code', 'data', 'sub_code', 'sub_msg'].some(
        (name) => keysNamed(outer, name).length > 0,
      ))
  ) {
    throw new BaseApiError('Dữ liệu trả về không đúng định dạng', 'BAD_SCHEMA');
  }
  const wrappedStatus =
    statusKeys.length === 1 ? outer[statusKeys[0]] : undefined;
  if (
    wrappedStatus !== undefined &&
    (typeof wrappedStatus !== 'number' ||
      !Number.isSafeInteger(wrappedStatus) ||
      wrappedStatus < 100 ||
      wrappedStatus > 599)
  ) {
    throw new BaseApiError('Dữ liệu trả về không đúng định dạng', 'BAD_SCHEMA');
  }
  if (typeof wrappedStatus === 'number' && wrappedStatus >= 400) {
    // dot-2110: message trắng/object không chặn Message thật phía sau.
    const wrappedMsg = [outer['message'], outer['Message']].find(
      (v): v is string => typeof v === 'string' && !!v.trim(),
    );
    throw new BaseApiError(
      typeof wrappedMsg === 'string' && wrappedMsg.trim()
        ? wrappedMsg.trim()
        : `Lỗi máy chủ (mã ${wrappedStatus})`,
      `HTTP_${wrappedStatus}`,
    );
  }
  const envJson: unknown =
    'busData' in outer ? outer['busData'] : 'BusData' in outer ? outer['BusData'] : json;
  if (
    !envJson ||
    typeof envJson !== 'object' ||
    types.isProxy(envJson) ||
    Array.isArray(envJson)
  ) {
    throw new BaseApiError('Dữ liệu trả về không đúng định dạng', 'BAD_SCHEMA');
  }
  if (hasAccessor(envJson)) {
    throw new BaseApiError('Dữ liệu trả về không đúng định dạng', 'BAD_SCHEMA');
  }
  const env = envJson as BaseEnvelope;
  // Vòng 27 S5: trùng khóa envelope trong busData/trực tiếp
  // (code/Code, data/Data, msg/Msg, sub_code/sub_msg biến thể)
  // là mơ hồ như khóa bọc trùng ở trên — từ chối trước khi đọc
  // code/data, không để khóa viết đúng che khóa lỗi viết lạ.
  if (
    ['code', 'data', 'msg', 'sub_code', 'sub_msg'].some(
      (name) => keysNamed(envJson as Record<string, unknown>, name).length > 1,
    ) ||
    // Vòng 68 S4: khóa prototype ở envelope/bọc ngoài là lệch
    // spec, không bỏ lặng rồi nhận phần còn lại.
    Object.keys(outer).some((k) => isUnsafeKey(k)) ||
    Object.keys(envJson as Record<string, unknown>).some((k) =>
      isUnsafeKey(k),
    )
  ) {
    throw new BaseApiError('Dữ liệu trả về không đúng định dạng', 'BAD_SCHEMA');
  }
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
  // Vòng 48 S3: ResponseBase gốc (ApiEnvelope.cs) luôn có khóa
  // data và Newtonsoft mặc định serialize cả data=null tường
  // minh (không NullValueHandling.Ignore ở Program.cs/
  // CreateResponse), nên code 10000 mà thiếu khóa data hoặc
  // data=undefined là envelope lệch spec — trước đây `== null`
  // gộp cả hai thành null thật, bỏ qua dataSchema và hiện rỗng
  // giả. Chỉ data=null tường minh mới là rỗng thật giữ nguyên;
  // []/0 thật vẫn qua schema như cũ.
  if (!Object.prototype.hasOwnProperty.call(env, 'data') || env.data === undefined) {
    throw new BaseApiError('Dữ liệu trả về không đúng định dạng', 'BAD_SCHEMA');
  }
  if (env.data === null) return null as T;
  // Vòng 79 S4: data Proxy chốt ngay tại cổng — revoked còn
  // ném TypeError trong zod pipeline trước khi scan chạy.
  if (
    env.data &&
    typeof env.data === 'object' &&
    types.isProxy(env.data)
  ) {
    throw new BaseApiError('Dữ liệu trả về không đúng định dạng', 'BAD_SCHEMA');
  }
  // Vòng 68 S4: quét input trước parse — zod bỏ lặng khóa
  // __proto__ cấp object khai báo nên schema hậu kiểm không
  // thấy. Cho qua token cấp ngoài ở bước này vì GetToken hợp
  // lệ; schema từng action vẫn chốt khóa bí mật sau parse.
  if (!checkedSchema(z.unknown(), 'token').safeParse(env.data).success) {
    throw new BaseApiError('Dữ liệu trả về không đúng định dạng', 'BAD_SCHEMA');
  }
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
    typeof result === 'object'
  ) {
    // Vòng 75 S4: xét mọi biến thể chuẩn hóa của message —
    // message rỗng không được che Message lỗi thành thành
    // công giả (schema đã chốt trùng lệch giá trị, đây là
    // lớp phòng thủ cho caller trực tiếp); message rỗng
    // thật duy nhất vẫn là thành công giữ nguyên.
    const rec = result as Record<string, unknown>;
    const messages = Object.entries(rec)
      .filter(([k]) => foldSecretKey(normalizeScanKey(k)) === 'message')
      .map(([, v]) => (typeof v === 'string' ? v.trim() : ''))
      .filter((v) => v !== '');
    if (messages.length > 0) return messages[0];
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
 */
async function postBase<T>(
  path: string,
  // dot-3382: factory — mỗi attempt transport dựng body mới để
  // nonce identitySig/bffSig không bị backend dedupe chặn khi
  // attempt đầu thực ra đã tới nơi (mẫu web-base-hosp dot-2882).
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
        body: JSON.stringify(typeof body === 'function' ? body() : body),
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
        // Vòng 70 S4: res.json nuốt khóa JSON trùng exact lặng
        // ({"code":10000,"code":40004} khóa sau thắng) — đọc
        // văn bản và quét trùng trước parse, cùng BAD_SCHEMA.
        // Vòng 74 S4: quét thêm số nguyên mất chính xác khi
        // parse (9007199254740993 -> ...992 an toàn giả nên
        // schema hậu kiểm không thấy), số không hữu hạn/tràn
        // dưới và surrogate lẻ tại văn bản; -0 chuẩn hóa 0.
        if (typeof res.text === 'function') {
          const text = await res.text();
          if (hasUnsafeUpstreamJsonText(text)) {
            throw new Error('Dữ liệu trả về chứa khóa trùng/số mất chính xác');
          }
          json = JSON.parse(text, (_key, parsed: unknown) =>
            typeof parsed === 'number' && parsed === 0 ? 0 : parsed,
          ) as unknown;
        } else {
          json = await res.json();
        }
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
  // dot-3382: production thiếu secret hợp lệ thì không xin token
  // unsigned (kể cả khi còn token cache) — cùng cổng
  // IDENTITY_CONFIG với callBase.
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
      // Factory: retry transport dựng bffNonce/bffSig/Timestamp
      // mới, không gửi lại nonce đã tiêu.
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
  // dot-3382: production thiếu BFF_SESSION_SECRET hợp lệ thì
  // chặn tại callBase trước token/fetch — caller trực tiếp
  // (visit-num biểu đồ trang chủ, /co-so Organize_*) không gửi
  // envelope unsigned ở production để backend từ chối
  // IDENTITY_SIG_INVALID khó chẩn đoán.
  const identitySecretError = productionIdentitySecretError();
  if (identitySecretError) {
    throw new BaseApiError(identitySecretError, 'IDENTITY_CONFIG');
  }
  // Vòng 20 S5: guard danh tính mà cleanIdentity đã hứa — sau
  // khi gỡ ký tự ẩn/trim và kẹp độ dài, userCode rỗng hoặc
  // OrganizeId trắng thì chặn trước token/fetch thay vì gửi
  // envelope danh tính trống bằng token dịch vụ (backend chỉ
  // từ chối khi verify chữ ký bật; staged unsigned vẫn nhận).
  const identityOk =
    !!ctx.identity &&
    typeof ctx.identity === 'object' &&
    !!cleanIdentity(ctx.identity).userCode;
  const organizeOk =
    typeof ctx.organizeId === 'string' && !!ctx.organizeId.trim();
  if (!identityOk || !organizeOk) {
    throw new BaseApiError(
      'Phiên đăng nhập thiếu danh tính hoặc thông tin cơ sở',
      'IDENTITY_MISSING',
    );
  }
  // dot-2084: schema chọn theo kind, T=unknown là OUTPUT, input unknown (mẫu post dot-2081) — không cast.
  const schema: z.ZodType<unknown, z.ZodTypeDef, unknown> =
    kind === 'paged'
      ? basePagedSchemaForAction(action)
      : kind === 'rows'
        ? baseRowsSchemaForAction(action)
        : kind === 'row'
          ? baseRowSchemaForAction(action)
          : kind === 'ack'
            ? baseAckSchemaForAction(action)
            : baseAnySchemaForAction(action);
  const token = await getBaseToken();
  const run = async (t: string): Promise<unknown> => {
    const data = await postBase(
      `/api/Base/${action}`,
      // dot-3382: factory + action thật vào ràng buộc chữ ký —
      // mỗi attempt một envelope/nonce mới, kể cả retry sau
      // token-hết-hạn ở dưới vốn đã dựng lại qua run(fresh).
      () => buildBaseEnvelope(payload, t, ctx.identity, ctx.organizeId, new Date(), action),
      schema,
    );
    // dot-3366: null lệch spec ở paged/rows/any -> BAD_SCHEMA,
    // không trả rỗng giả (row/ack/Home_GetVisitNum giữ null thật).
    assertBaseResultData(action, kind, data);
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
