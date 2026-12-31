import { types } from 'node:util';
import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { authCenterUrl, manageApiUrl } from './env';
import { decodeJwtExp } from './user-token';
import { stripEnvelopeKeys } from './envelope-strip';

/**
 * Client BFF gọi WebAPI.Manage 8016 — dot-62 #81: danh mục thuốc / thu phí thật
 * (BaseData), portal Base Web. COPY pattern dot-60 (web-mrqc/src/lib/manage-api.ts):
 *
 * Luồng xác thực (đúng mẫu vendor `AuthenManageHelper.GetToken()`):
 * - BFF gọi AuthCenter 8015 `POST /api/Auth/GetAppToken`
 *   `{AppId:"MRQC", Data:"API.Manage"}` → app-token target `API.Manage`,
 *   TTL 1h (đã verify ở vòng probe dot-62: BusData.code=10000, JWT 1101 ký tự).
 *   Token CHỈ giữ trong bộ nhớ (cache in-memory theo `exp`),
 *   KHÔNG ghi file/log/commit, KHÔNG trả ra browser.
 * - Mỗi request 8016 bọc envelope vendor `RequestBus<T>`:
 *   `{AppId:"MRQC", OrganizeId, Timestamp:"yyyy-MM-dd HH:mm:ss", Data}`
 *   + header `Authorization: Bearer <app-token>` (ApiClient tự redact
 *   header này khi log lỗi).
 * - BFF KHÔNG tự mint JWT, KHÔNG dùng token user cho central API (token app
 *   không mang user — đúng phạm vi chỉ-đọc danh mục trung tâm).
 * - Route thật: `/api/BaseData/<Action>` — KHÔNG có segment `System`
 *   (`/api/System/BaseData/...` → 404, đã xác minh ở probe).
 *
 * VẬT TƯ DỪNG (probe FAIL): `GetMaterialItemList`/`GetMaterialItemPage` trả
 * code 10000 nhưng 0 dòng — demo có 0 `xt_sfxm` nào `sfdlCode='18'`.
 * KHÔNG có hàm vật tư ở đây, không bịa dữ liệu.
 */

/** AppId BFF His.NextJS — friend → API.Manage (Sys_Auth_AppFriend zt=1, parent đăng ký 2026-12-13 theo lệnh user; F-BW-3 xong: trước đây mượn tạm 'MRQC'). */
export const MANAGE_APP_ID = 'His.NextJS';
/** Target token cho WebAPI.Manage. */
export const MANAGE_TOKEN_TARGET = 'API.Manage';
/** Tổ chức demo — giá trị mặc định đã probe (dùng khi session thiếu TopOrganizeId). */
export const DEMO_ORGANIZE_ID = '6d5752a7-234a-403e-aa1c-df8b45d3469f';

/**
 * dot-3348 (parity B): OrganizeId gửi WebAPI.Manage = topOrganizeId của
 * session; thiếu/trắng mới dùng tổ chức demo đã probe (hành vi cũ).
 * Trước đây `topOrganizeId ?? DEMO` để lọt ''/' ' (không nullish) gửi
 * OrganizeId trắng lên vendor -> rỗng/lỗi giả, trong khi chan-doan đã
 * trim-check. Nay mọi route danh mục/thuốc/thu phí dùng chung helper này.
 */
export function resolveManageOrganizeId(operator: { topOrganizeId?: string | null }): string {
  const org = operator.topOrganizeId?.trim();
  return org ? org : DEMO_ORGANIZE_ID;
}

// Vòng 67 S4: đóng residual vòng 66 — baseapi.ts/catalog.ts đã
// chốt khóa bí mật vòng 64–66 nhưng file này chưa có chốt nào
// nên mọi schema .passthrough() dưới đây (nhóm thu phí, thuốc,
// hạng mục thu phí, trang phân trang, chẩn đoán, cơ sở) vẫn cho
// khóa secret/token/password/apiKey/authorization/cookie
// non-null, mọi biến thể hoa-thường/gạch dưới/gạch nối kể cả
// lồng trong trường lạ/mảng, lọt nguyên văn vào object BFF rồi
// ra trình duyệt. Spec .NET đã đối chiếu ở các vòng typed
// trước: entity/VO các họ này không có trường bí mật. Nay gắn
// quét fail-closed ngay sau mọi .passthrough() cùng tập khóa
// vòng 64–66 cộng accesskey: non-null kể cả chuỗi rỗng/0/false
// fail tường minh thay giữ nguyên văn hay giả rỗng; [] rỗng
// thật, 0/null thật và trường lạ không phải bí mật giữ nguyên.
// Riêng AppTokenSchema: app-token cấp ngoài đúng khóa canonical
// Token là hợp lệ duy nhất, khóa bí mật khác kèm theo vẫn fail.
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
const rejectSecretKeysExceptToken = makeSecretKeyRefine('Token');

// Vòng 24 S5: đồng bộ TokenSchema user-token vòng 20 — app-token
// là JWT ASCII không khoảng trắng; chuỗi trắng/chứa khoảng trắng
// là lệch đặc tả, từ chối tại schema thay vì đệm rồi gắn vào
// Authorization (trước đây chỉ min(1) nên token trắng vẫn qua).
const AppTokenSchema = checkedSchema(
  z
    .object({
      Token: z.string().regex(/^[!-~]+$/, 'mã truy cập không hợp lệ'),
    })
    .passthrough().superRefine(rejectSecretKeysExceptToken),
  'Token',
);

let _authClient: ApiClient | null = null;
function authClient(): ApiClient {
  _authClient ??= new ApiClient({ baseUrl: authCenterUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _authClient;
}

let _manageClient: ApiClient | null = null;
function manageClient(): ApiClient {
  _manageClient ??= new ApiClient({ baseUrl: manageApiUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _manageClient;
}

interface CachedAppToken {
  token: string;
  expiresAtMs: number;
}
let cachedAppToken: CachedAppToken | null = null;
/** Vòng 24 S5: gộp xin app-token song song thành 1 request AuthCenter như user-token. */
let inflightAppToken: Promise<string> | null = null;

/** App-token target API.Manage; tự xin lại khi hết hạn (theo `exp`, xin lại trước 60s). */
export async function getAppToken(): Promise<string> {
  // Vòng 24 S5: mục đệm đã hết hạn thì bỏ hẳn, không giữ token
  // quá hạn trong bộ nhớ chờ lần xin cùng khóa tiếp theo.
  if (cachedAppToken && cachedAppToken.expiresAtMs <= Date.now()) {
    cachedAppToken = null;
  }
  if (cachedAppToken && cachedAppToken.expiresAtMs - Date.now() > 60_000) return cachedAppToken.token;
  if (inflightAppToken) return inflightAppToken;
  const promise = (async (): Promise<string> => {
    const res = await authClient().post(
      '/api/Auth/GetAppToken',
      { AppId: MANAGE_APP_ID, Data: MANAGE_TOKEN_TARGET },
      AppTokenSchema,
    );
    const exp = decodeJwtExp(res.Token);
    cachedAppToken = { token: res.Token, expiresAtMs: exp ? exp * 1000 : Date.now() + 60_000 };
    return res.Token;
  })();
  inflightAppToken = promise;
  try {
    return await promise;
  } finally {
    if (inflightAppToken === promise) inflightAppToken = null;
  }
}

/** Timestamp envelope vendor: "yyyy-MM-dd HH:mm:ss" (đúng format probe đã gọi thành công). */
export function formatManageTimestamp(d = new Date()): string {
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
  return `${parts.year.padStart(4, '0')}-${parts.month}-${parts.day} ${hour}:${parts.minute}:${parts.second}`;
}

// dot-3385 (vòng7 slice4): bỏ khóa envelope dự trữ khỏi Data
// (identitySig/identityNonce/Token/OrganizeId + AppId/Timestamp/
// TokenType, mọi biến thể hoa-thường — .NET bind không phân biệt
// hoa-thường) để client không chèn trùng khóa envelope/DTO đích.
// KHÔNG ký identitySig cho WebAPI.Manage: backend Manage không có
// IdentitySigVerifier (chỉ HOSP.API 5333 verify) nên chữ ký không
// được kiểm, chỉ phát tán nonce/sig và có thể bị HOSP.API từ chối
// IDENTITY_SIG_INVALID nếu envelope bị chuyển tiếp; ký thuộc
// đường HOSP.API (base-api.ts). Vòng 24 S5: helper dùng chung
// lib/envelope-strip cắt mọi cấp lồng/mảng + __proto__.

/** Envelope `RequestBus<T>` gửi WebAPI.Manage. */
export function manageEnvelope<T>(data: T, organizeId: string) {
  return {
    AppId: MANAGE_APP_ID,
    OrganizeId: organizeId.trim(),
    Timestamp: formatManageTimestamp(),
    Data: stripEnvelopeKeys(data),
  };
}

// dot-2075: schema transform có input unknown (nullableStr/Num) —
// ZodType<T> cũ suy T thành kiểu input nên tsc đỏ ở mọi caller;
// khai rõ input unknown để T là kiểu output sau transform (mẫu EMR).
async function callManage<T>(
  path: string,
  data: unknown,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  organizeId: string,
): Promise<T> {
  const token = await getAppToken();
  return manageClient().post(path, manageEnvelope(data, organizeId), checkedSchema(schema), {
    headers: { Authorization: `Bearer ${token}` },
  });
}

// ---------------------------------------------------------------------------
// Schemas — khớp đúng field response thật đã probe (raw JSON /tmp/dot62-probe/).
// Mọi field đều nullable/optional theo đúng dữ liệu trả về; KHÔNG đổi tên,
// KHÔNG dịch giá trị dữ liệu (tên nhà sản xuất / hạng mục còn tiếng Trung gốc
// giữ nguyên như API trả). `.passthrough()` giữ lại field chưa khai
// (vòng 67 S4: kèm quét khóa bí mật fail-closed, xem trên).
// ---------------------------------------------------------------------------

// dot-2075 (mẫu dot-2073/2074): chỉ chuỗi thật (nguyên văn) + số hữu
// hạn mới thành chuỗi — bool/Infinity/NaN từng thành mã/tên giả
// ('true'/'Infinity'), object/mảng từng ném vỡ cả danh sách vì 1 dòng.
// Sai kiểu thành null (thiếu), null/thiếu giữ nguyên.
const nullableStr = z
  .unknown()
  .optional()
  .transform((v): string | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
        ? String(v)
        : null,
  );
// dot-2075: chỉ số hữu hạn thật giữ nguyên — Infinity/NaN từng lọt
// thành giá/tỉ lệ/điểm giả (JSON hóa null lặng lẽ), chuỗi/bool/
// object/mảng từng ném vỡ cả danh sách. Sai kiểu thành null.
// dot-2076: bool .NET thật + cờ vendor 1/0 (số/chuỗi '1'/'0' — CIS
// dot-1652 locked/yjbz 1/0 từng vỡ cả danh sách) giữ semantics;
// 'true'/'false'/Infinity/NaN/số khác/object/mảng là rác -> null
// (không rõ) thay vì ném vỡ danh sách hay thành cờ giả trên hiển thị
// khóa tài khoản/khoa kỹ thuật/thuốc lẻ. null/thiếu giữ nguyên.
const nullableBool = z
  .unknown()
  .optional()
  .transform((v): boolean | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'boolean'
        ? v
        : v === 1 || (typeof v === 'string' && v.trim() === '1')
          ? true
          : v === 0 || (typeof v === 'string' && v.trim() === '0')
            ? false
            : null,
  );
const nullableNum = z
  .unknown()
  .optional()
  .transform((v): number | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'number' && Number.isFinite(v)
        ? v
        : null,
  );

// dot-2245 (partial-fix197, verify237, đảo lọc lặng dot-2120; mẫu
// dot-2190 web-base-hosp + dot-2239 BaseAPI portal này): spec .NET
// trực tiếp WebAPI.Manage — BaseDataController.cs:31
// BusResult<List<SysChargeCategoryVO>>, cs:52 List<SysMedicineVVO>,
// cs:73 PageResponseRow<List<SysMedicineVVO>>, cs:116
// PageResponseRow<List<SysChargeItemVO>>; LISController.cs:97
// List<HisDiagnoseEntity>; SysOrgController.cs:31
// List<SysOrgIndexVo> (Adapt<List<...>> cs:38). Mọi controller:
// service null → code FAIL (BaseData cs:40/61/82/125, LIS cs:101,
// SysOrg cs:34) nên không nhánh SUCCESS+data null; service dựng
// phần tử từ query/Adapt/FindAll (SysMedicineService.cs:40-41,
// ChargeItemService.cs:17ff, LisHisDiagnoseDmnService.cs:14-17) —
// phần tử luôn object entity/VO, không bao giờ
// null/số/chuỗi/mảng/bool. Mọi field rowSchema hiện có đều
// nullable/optional qua guard nullableStr/Num/Bool nên dòng hợp lệ
// không trượt; không siết tầng field. Lọc lặng biến payload lệch
// spec thành danh sách/trang thiếu dòng giả thành công. Nay
// fail-closed z.array(rowSchema): dòng rác ném BAD_SCHEMA để route
// BFF hiện lỗi tường minh; rỗng thật [] giữ nguyên,
// .nullable()/.optional() ở caller (nếu có) giữ nguyên.
export function typedRows<T>(rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>) {
  return checkedSchema(z.array(rowSchema).superRefine(rejectSecretKeys));
}

/** Nhóm thu phí — ep1-charge-category.json (57 dòng, SysChargeCategoryEntity/xt_sfdl). */
export const ChargeCategorySchema = z
  .object({
    dlId: nullableNum,
    dlCode: nullableStr,
    dlmc: nullableStr,
    ParentId: nullableStr,
    mzzybz: nullableStr,
    py: nullableStr,
    px: nullableNum,
    dllb: nullableNum,
    fjCode: nullableStr,
    fjmc: nullableStr,
    mzprintbillcode: nullableStr,
    mzprintreportcode: nullableStr,
    reportdlcode: nullableStr,
    sn: nullableNum,
    OrganizeId: nullableStr,
  })
  .passthrough().superRefine(rejectSecretKeys);
export type ChargeCategory = z.infer<typeof ChargeCategorySchema>;

/** Thuốc — ep2-medicine-list.json (300 dòng, SysMedicineVVO/V_C_xt_yp, 58 field). */
export const MedicineSchema = z
  .object({
    ypId: nullableNum,
    ypCode: nullableStr,
    ypmc: nullableStr,
    spm: nullableStr,
    py: nullableStr,
    ypbzdm: nullableStr,
    pzwh: nullableStr,
    jx: nullableStr,
    jl: nullableNum,
    jldw: nullableStr,
    ypgg: nullableStr,
    bzs: nullableNum,
    bzdw: nullableStr,
    cfl: nullableNum,
    cfdw: nullableStr,
    jzlx: nullableStr,
    ycmc: nullableStr,
    ghdw: nullableStr,
    dlCode: nullableStr,
    yfCode: nullableStr,
    zt: nullableStr,
    /** lsbz là boolean trong dữ liệu thật (214/300 dòng true/false, còn lại null) — không phải string. */
    // dot-2076: lsbz bool thật/1/0 giữ semantics, rác -> null (xem optBool users/catalog).
    lsbz: nullableBool,
    ybbz: nullableStr,
    ybdm: nullableStr,
    lsj: nullableNum,
    pfj: nullableNum,
    zfbl: nullableNum,
    zfxz: nullableStr,
    ypcd: nullableNum,
    ypflCode: nullableStr,
    OrganizeId: nullableStr,
  })
  .passthrough().superRefine(rejectSecretKeys);
export type Medicine = z.infer<typeof MedicineSchema>;

/** Hạng mục thu phí — ep5-chargeitem-page.json (SysChargeItemVO/V_S_xt_sfxm). */
export const ChargeItemSchema = z
  .object({
    sfxmId: nullableNum,
    sfxmCode: nullableStr,
    sfxmmc: nullableStr,
    sfdlCode: nullableStr,
    dllx: nullableStr,
    py: nullableStr,
    dw: nullableStr,
    dj: nullableNum,
    zfbl: nullableNum,
    zfxz: nullableStr,
    ybdm: nullableStr,
    gjybdm: nullableStr,
    gjybmc: nullableStr,
    mzzybz: nullableStr,
    ssbz: nullableStr,
    tsbz: nullableStr,
    sfbz: nullableStr,
    zxks: nullableStr,
    sqlx: nullableStr,
    gg: nullableStr,
    sccj: nullableStr,
    bz: nullableStr,
    ybbz: nullableStr,
    xnhybdm: nullableStr,
    pzwh: nullableStr,
    flCode: nullableStr,
    badlCode: nullableStr,
    nbdlCode: nullableStr,
    OrganizeId: nullableStr,
  })
  .passthrough().superRefine(rejectSecretKeys);
export type ChargeItem = z.infer<typeof ChargeItemSchema>;

/**
 * Trang phân trang thuốc `PageResponseRow<List<SysMedicineVVO>>`:
 * `{rows, total}` (limit != 0 bắt buộc).
 *
 * Vòng 22 S5 — typed guard fail-closed cho họ thuốc đọc, spec gốc:
 * - PageResponse.total là `int` .NET (PageResponse.cs) nên total phải
 *   là số nguyên int32 không âm; total 1e21/2^31 từng qua thành tổng
 *   giả trên giao diện.
 * - SysMedicineService.GetMedicinePage (cs:48-69) gọi
 *   GetPageList(offset, limit) → ToPageListAsync(PageIndexOffset,
 *   limit, totalNumber) (BaseDmnService.cs:208-212): total là tổng số
 *   dòng khớp điều kiện, rows là đúng 1 trang cắt từ tổng đó, nên
 *   total < rows.length là lệch hợp đồng, không phải dữ liệu thật.
 * Trước đây 2 dạng lệch trên vẫn qua schema thành trang/tổng giả 200.
 * Nay fail-closed: ApiClient ném BAD_SCHEMA → route thuốc hiện lỗi
 * 502 tiếng Việt rõ ràng. [] + total 0 thật và field lạ passthrough
 * giữ nguyên; field từng dòng giữ nguyên guard fail-soft dot-2075/
 * 2076 (không đổi ở vòng này).
 */
export const MedicinePageSchema = checkedSchema(
  z
    .object({
      rows: typedRows(MedicineSchema),
      total: z.number().int().nonnegative().max(2147483647),
    })
    .passthrough().superRefine(rejectSecretKeys)
  .superRefine((page, ctx) => {
    if (page.total < page.rows.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['total'],
        message: 'Tổng số dòng thuốc nhỏ hơn số dòng của trang',
      });
    }
    }),
);
export type MedicinePage = z.infer<typeof MedicinePageSchema>;

/**
 * Vòng 22 S5: schema trang thuốc theo đúng offset/limit đã gửi.
 * PageIndexOffset (BaseDmnService.cs:367-374): offset > 0 và limit > 0
 * → trang = floor(offset / limit) + 1, còn lại trang 1; SqlSugar
 * ToPageListAsync(trang, limit, total) cắt rows tại
 * [(trang - 1) * limit, +limit) nên số dòng trang bị xác định duy
 * nhất bởi (offset, limit, total): trang giữa đủ limit dòng, trang
 * cuối đủ phần còn lại, vượt cuối [] với total > 0 là thật. Lệch
 * (rỗng giả khi total > 0 ở trang đầu, thiếu/thừa dòng, rows dài hơn
 * limit) → BAD_SCHEMA thay vì hiện danh sách thuốc thiếu lặng.
 * offset/limit hỏng (âm/lẻ/NaN/Infinity, limit 0) chặn ngay tại đây
 * thay vì gửi lên vendor thành trang 1 giả.
 */
export function medicinePageSchemaFor(offset: number, limit: number) {
  if (
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    !Number.isSafeInteger(limit) ||
    limit < 1
  ) {
    throw new RangeError('Tham số phân trang thuốc không hợp lệ');
  }
  const pageIndex = offset > 0 ? Math.floor(offset / limit) + 1 : 1;
  const start = (pageIndex - 1) * limit;
  return MedicinePageSchema.superRefine((page, ctx) => {
    const expected = page.total <= start ? 0 : Math.min(limit, page.total - start);
    if (page.rows.length !== expected) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['rows'],
        message: 'Số dòng trang thuốc không khớp tổng số dòng',
      });
    }
  });
}
/**
 * Vòng 39 S4 — typed guard fail-closed cho họ hạng mục thu phí đọc
 * (GetChargeItemPage), họ trang Manage còn lỏng duy nhất sau vòng
 * 22 S5 (thuốc đã chốt, hạng mục chưa): schema cũ chỉ kiểm total
 * nguyên không âm nên total vượt int32, total < rows.length, mảng
 * thưa có lỗ, rows rỗng giả khi total > 0 ở trang đầu, thiếu/thừa
 * dòng so với cửa sổ offset/limit đều qua thành trang/tổng giả 200
 * ở GET /api/danh-muc/hang-muc-thu-phi và chi tiết [sfxmCode]
 * (getChargeItemByCode limit 5). Spec gốc đối chiếu trực tiếp:
 * - PageResponse.total là `int` .NET (PageResponse.cs), rows là
 *   List<SysChargeItemVO> (BaseDataController.cs GetChargeItemPage,
 *   limit == 0 → FAIL).
 * - ChargeItemService.GetChargeItemPage gọi GetJoinPageList(offset,
 *   limit, ...) → BaseDmnService ToPageListAsync(PageIndexOffset(
 *   offset, limit), limit, totalNumber) trả {rows = trang đã cắt,
 *   total = totalNumber} trên cùng truy vấn join, nên số dòng trang
 *   bị xác định duy nhất bởi (offset, limit, total) như họ thuốc.
 * Không chốt trùng sfxmId/sfxmCode: truy vấn LEFT JOIN
 * SysCategoryTypes/SysItemsDetail có thể nhân dòng hạng mục hợp lệ,
 * trùng ở tầng này không chứng minh lệch spec. Field từng dòng giữ
 * nguyên guard fail-soft dot-2075/2076 (null/thiếu/0 giữ nguyên).
 * Lệch spec → ApiClient ném BAD_SCHEMA → route hiện lỗi 502 tiếng
 * Việt có dấu; [] + total 0 thật, trang vượt cuối [] + total > 0
 * và field lạ passthrough giữ nguyên.
 */
export const ChargeItemRowsSchema = z
  .unknown()
  .superRefine((value, ctx) => {
    scanUnsafeData(value, ctx);
    if (!Array.isArray(value)) return;
    for (let i = 0; i < value.length; i += 1) {
      if (!(i in value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'máy chủ trả danh sách hạng mục thu phí không hợp lệ',
        });
        return;
      }
    }
  })
  .pipe(z.array(ChargeItemSchema));

export const ChargeItemPageSchema = checkedSchema(
  z
    .object({
      rows: ChargeItemRowsSchema,
      total: z.number().int().nonnegative().max(2147483647),
    })
    .passthrough().superRefine(rejectSecretKeys)
  .superRefine((page, ctx) => {
    if (page.total < page.rows.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['total'],
        message: 'Tổng số dòng hạng mục thu phí nhỏ hơn số dòng của trang',
      });
    }
    }),
);
export type ChargeItemPage = z.infer<typeof ChargeItemPageSchema>;

/**
 * Vòng 39 S4: schema trang hạng mục thu phí theo đúng offset/limit
 * đã gửi (mẫu medicinePageSchemaFor vòng 22 S5). PageIndexOffset:
 * offset > 0 và limit > 0 → trang = floor(offset / limit) + 1, còn
 * lại trang 1; ToPageListAsync cắt rows tại [(trang - 1) * limit,
 * +limit) nên trang giữa đủ limit dòng, trang cuối đủ phần còn
 * lại, vượt cuối [] với total > 0 là thật. offset/limit hỏng
 * (âm/lẻ/NaN/Infinity, limit 0) chặn ngay tại đây thay vì gửi lên
 * vendor thành trang 1 giả.
 */
export function chargeItemPageSchemaFor(offset: number, limit: number) {
  if (
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    !Number.isSafeInteger(limit) ||
    limit < 1
  ) {
    throw new RangeError('Tham số phân trang hạng mục thu phí không hợp lệ');
  }
  const pageIndex = offset > 0 ? Math.floor(offset / limit) + 1 : 1;
  const start = (pageIndex - 1) * limit;
  return ChargeItemPageSchema.superRefine((page, ctx) => {
    const expected = page.total <= start ? 0 : Math.min(limit, page.total - start);
    if (page.rows.length !== expected) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['rows'],
        message: 'Số dòng trang hạng mục thu phí không khớp tổng số dòng',
      });
    }
  });
}

// ---------------------------------------------------------------------------
// Hàm đọc — mỗi hàm = 1 endpoint probe PASS. Param mặc định lấy từ probe.
// GetChargeItemList (23949 dòng) KHÔNG có hàm ở đây: BFF trang thu phí PHẢI
// dùng GetChargeItemPage (phân trang server), tuyệt đối không đổ List vào bảng.
// ---------------------------------------------------------------------------

// Vòng 70 S4: mảng thưa tính lỗ vào tổng/lọc thành số dòng
// giả, rows không phải mảng cho tổng độ dài chuỗi giả.
function assertDenseRows(rows: unknown, label: string): void {
  if (!Array.isArray(rows)) {
    throw new TypeError(`${label} phải là mảng`);
  }
  for (let i = 0; i < rows.length; i += 1) {
    if (!(i in rows)) {
      throw new TypeError(`${label} chứa lỗ`);
    }
  }
}

export interface MedicinePageQuery {
  keyword?: string;
  /** dlCode — lọc theo nhóm thuốc (QueryParamsBase.code). */
  code?: string;
  offset?: number;
  limit?: number;
}

export async function getMedicinePage(q: MedicinePageQuery, organizeId: string): Promise<MedicinePage> {
  const queryParams: Record<string, string> = { keyword: q.keyword ?? '' };
  if (q.code) queryParams.code = q.code;
  const offset = q.offset ?? 0;
  const limit = q.limit ?? 15;
  return callManage(
    '/api/BaseData/GetMedicinePage',
    { offset, limit, queryParams },
    // Vòng 22 S5: kiểm rows khớp duy nhất (offset, limit, total)
    // theo PageIndexOffset/ToPageListAsync, không chỉ shape trang.
    medicinePageSchemaFor(offset, limit),
    organizeId,
  );
}

/**
 * dot-3348 (parity B): chỉ lấy dòng khớp ĐÚNG mã thuốc. Trước đây
 * `find(...) ?? rows[0]` trả dòng đầu tiên khi không khớp mã -> trang
 * chi tiết hiện sai thuốc thay vì 404 (đường hạng mục thu phí đã đúng
 * `?? null`). So khớp sau trim 2 phía (mã DB có thể đệm khoảng trắng).
 */
export function pickMedicineByCode(rows: Medicine[], ypCode: string): Medicine | null {
  // Vòng 70 S4: trùng mã (kể cả khác hoa-thường/đệm trắng theo
  // so sánh SQL Server) là payload mơ hồ — find lấy dòng đầu
  // lặng thành thuốc giả; mảng thưa/sai shape cũng ném rõ.
  // Không khớp và mã trắng vẫn null thật như cũ.
  if (typeof ypCode !== 'string') {
    throw new TypeError('Mã thuốc phải là chuỗi');
  }
  const want = ypCode.trim();
  if (!want) return null;
  assertDenseRows(rows, 'Danh sách thuốc');
  const matches = rows.filter(
    (r) => typeof r?.ypCode === 'string' && r.ypCode.trim().toLowerCase() === want.toLowerCase(),
  );
  if (matches.length > 1) {
    throw new TypeError('Máy chủ trả trùng mã thuốc');
  }
  return matches[0] ?? null;
}

/** Chi tiết 1 thuốc: `GetMedicineList` với `ypdm=ypCode` (probe ep2b → đúng 1 dòng). */
export async function getMedicineByCode(ypCode: string, organizeId: string): Promise<Medicine | null> {
  const rows = await callManage(
    '/api/BaseData/GetMedicineList',
    { ypdm: ypCode },
    typedRows(MedicineSchema),
    organizeId,
  );
  return pickMedicineByCode(rows, ypCode);
}

/** 57 nhóm thu phí (probe ep1). `keyword` khớp `dlCode ==` hoặc `dlmc Contains`. */
export async function getChargeCategory(keyword: string, organizeId: string): Promise<ChargeCategory[]> {
  return callManage(
    '/api/BaseData/GetChargeCategory',
    keyword ? { keyword } : {},
    typedRows(ChargeCategorySchema),
    organizeId,
  );
}

export interface ChargeItemPageQuery {
  keyword?: string;
  /** sfdlCode (lọc theo nhóm) hoặc sfxmCode (đường chi tiết) — QueryParamsBase.code. */
  code?: string;
  offset?: number;
  limit?: number;
}

export async function getChargeItemPage(q: ChargeItemPageQuery, organizeId: string): Promise<ChargeItemPage> {
  const queryParams: Record<string, string> = { keyword: q.keyword ?? '' };
  if (q.code) queryParams.code = q.code;
  const offset = q.offset ?? 0;
  const limit = q.limit ?? 15;
  return callManage(
    '/api/BaseData/GetChargeItemPage',
    { offset, limit, queryParams },
    // Vòng 39 S4: kiểm rows khớp duy nhất (offset, limit, total)
    // theo PageIndexOffset/ToPageListAsync, không chỉ shape trang.
    chargeItemPageSchemaFor(offset, limit),
    organizeId,
  );
}

/** dot-3348: khớp đúng mã hạng mục sau trim 2 phía, không khớp -> null (404 thật). */
export function pickChargeItemByCode(rows: ChargeItem[], sfxmCode: string): ChargeItem | null {
  // Vòng 70 S4: như pickMedicineByCode — trùng mã hạng mục là
  // payload mơ hồ, không lấy dòng đầu lặng thành hạng mục giả.
  if (typeof sfxmCode !== 'string') {
    throw new TypeError('Mã hạng mục thu phí phải là chuỗi');
  }
  const want = sfxmCode.trim();
  if (!want) return null;
  assertDenseRows(rows, 'Danh sách hạng mục thu phí');
  const matches = rows.filter(
    (r) =>
      typeof r?.sfxmCode === 'string' &&
      r.sfxmCode.trim().toLowerCase() === want.toLowerCase(),
  );
  if (matches.length > 1) {
    throw new TypeError('Máy chủ trả trùng mã hạng mục thu phí');
  }
  return matches[0] ?? null;
}

/**
 * Chi tiết 1 hạng mục: `GetChargeItemPage` với `code=sfxmCode`
 * (probe ep5b chứng minh `code` khớp `sfxmCode`), lấy dòng khớp đúng mã.
 */
export async function getChargeItemByCode(sfxmCode: string, organizeId: string): Promise<ChargeItem | null> {
  const page = await getChargeItemPage({ code: sfxmCode, offset: 0, limit: 5 }, organizeId);
  return pickChargeItemByCode(page.rows, sfxmCode);
}

// ---------------------------------------------------------------------------
// Danh mục chẩn đoán — dot-119 #131 (research-15, mẫu CIS dot-72/102).
// WebAPI.Manage 8016 `POST api/lis/HisDiagnoseQuery`, Data={}, app-token
// His.NextJS → API.Manage. Probe-gate dot-119: code 10000, 37781 dòng
// {ZDDM, ZDMC, ZDDM_ICD10}; ZDDM_ICD10 bằng đúng ZDDM cả 37781 dòng (không
// phải map ICD-10 quốc tế). Tên chẩn đoán tiếng Trung giữ nguyên văn.
// Endpoint không có tham số tìm kiếm/phân trang, trả toàn bộ mỗi lần gọi
// (~5 MB JSON) → BFF cache full list tối đa 60s, lọc + phân trang ở server,
// TUYỆT ĐỐI không trả full list về browser. Chỉ đọc; thêm/sửa chờ ghi #1.
// ---------------------------------------------------------------------------

/** 1 chẩn đoán HIS — field khớp đúng probe dot-119 (mọi field nullable). */
export const HisDiagnoseSchema = z
  .object({
    ZDDM: nullableStr,
    ZDMC: nullableStr,
    ZDDM_ICD10: nullableStr,
  })
  .passthrough().superRefine(rejectSecretKeys);
export type HisDiagnose = z.infer<typeof HisDiagnoseSchema>;

/** Field dùng lọc keyword chẩn đoán (mã + tên + mã ICD10 gốc). */
export const HIS_DIAGNOSE_SEARCH_FIELDS = ['ZDDM', 'ZDMC', 'ZDDM_ICD10'] as const;

/** Lọc contains, không phân biệt hoa/thường; keyword rỗng trả đủ danh sách. */
export function filterDiagnoseByKeyword(rows: HisDiagnose[], keyword: string): HisDiagnose[] {
  // Vòng 70 S4: rows/keyword sai shape ở runtime từng cho lọc
  // giả (chuỗi thành danh sách ký tự) — ném rõ; [] thật giữ.
  assertDenseRows(rows, 'Danh sách chẩn đoán');
  if (typeof keyword !== 'string') {
    throw new TypeError('Từ khóa chẩn đoán phải là chuỗi');
  }
  const kw = keyword.trim().toLowerCase();
  if (!kw) return rows;
  return rows.filter((row) =>
    HIS_DIAGNOSE_SEARCH_FIELDS.some((f) => {
      const v: unknown = row[f];
      // dot-2072: chỉ chuỗi thật + số hữu hạn mới tìm được — String(v) cũ
      // biến mảng ['ZYXJ10']/bool/Infinity/object thành khớp giả. Chuỗi
      // thật 'Infinity' giữ nguyên văn (dot-2069/2070).
      const text =
        typeof v === 'string'
          ? v
          : typeof v === 'number' && Number.isFinite(v)
            ? String(v)
            : null;
      return text !== null && text.toLowerCase().includes(kw);
    }),
  );
}

/** Phân trang server-side chẩn đoán: page>=1, pageSize>=1. Trả {data,total,count}. */
export function paginateDiagnose(
  rows: HisDiagnose[],
  page: number,
  pageSize: number,
): { data: HisDiagnose[]; total: number; count: number } {
  // Vòng 70 S4: page/pageSize NaN/Infinity/lẻ/0 và mảng thưa
  // từng cho lát/tổng giả (NaN slice rỗng cạnh total thật) —
  // ném rõ như medicinePageSchemaFor; []/total 0 và trang vượt
  // cuối rỗng + total thật giữ nguyên.
  assertDenseRows(rows, 'Danh sách chẩn đoán');
  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    !Number.isSafeInteger(pageSize) ||
    pageSize < 1
  ) {
    throw new TypeError('Tham số phân trang chẩn đoán không hợp lệ');
  }
  const total = rows.length;
  const start = (page - 1) * pageSize;
  const data = rows.slice(start, start + pageSize);
  return { data, total, count: data.length };
}

/** Toàn bộ danh mục chẩn đoán từ 8016 (37781 dòng probe dot-119). */
export async function getHisDiagnose(organizeId: string): Promise<HisDiagnose[]> {
  const token = await getAppToken();
  const rows = await manageClient().post(
    '/api/lis/HisDiagnoseQuery',
    manageEnvelope({}, organizeId),
    typedRows(HisDiagnoseSchema),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return rows;
}

const DIAGNOSE_CACHE_TTL_MS = 60_000;
const diagnoseCache = new Map<string, { rows: HisDiagnose[]; fetchedAtMs: number }>();

/**
 * Danh mục chẩn đoán có cache 60s theo OrganizeId — tránh gọi lại 8016
 * (full list ~5 MB) mỗi lần đổi trang/tìm kiếm. `loader` tiêm được để test.
 */
export async function getCachedHisDiagnose(
  organizeId: string,
  loader: () => Promise<HisDiagnose[]> = () => getHisDiagnose(organizeId),
): Promise<HisDiagnose[]> {
  const cached = diagnoseCache.get(organizeId);
  if (cached && Date.now() - cached.fetchedAtMs < DIAGNOSE_CACHE_TTL_MS) return cached.rows;
  const rows = await loader();
  diagnoseCache.set(organizeId, { rows, fetchedAtMs: Date.now() });
  return rows;
}

// ---------------------------------------------------------------------------
// Cơ sở y tế — dot-124 #136 (research-15).
// WebAPI.Manage 8016 `POST /api/SysOrg/GetOrgList`, Data={}, app-token
// His.NextJS → API.Manage. Probe-gate dot-124: code 10000, 1 dòng
// {OrganizeId:null, Name:"Benh vien Newtouch HIS"} — upstream không trả
// mã cơ sở ở dữ liệu demo, không chọn/chuyển cơ sở thật được. Chỉ đọc;
// thêm/sửa cơ sở chờ ghi #1. Tên giữ nguyên văn, không tự dịch.
// ---------------------------------------------------------------------------

/** 1 cơ sở y tế — field khớp đúng probe dot-124 (mọi field nullable). */
export const SysOrgSchema = z
  .object({
    OrganizeId: nullableStr,
    Name: nullableStr,
  })
  .passthrough().superRefine(rejectSecretKeys);
export type SysOrg = z.infer<typeof SysOrgSchema>;

// Vòng 19 S1: trùng OrganizeId không trống (kể cả khác khoảng
// trắng bao) là payload lệch spec List<SysOrgIndexVo> — từng qua
// BFF /api/co-so thành tổng cơ sở giả rồi mới bị client chặn.
// OrganizeId null/trắng thật (dòng demo upstream, probe dot-124)
// và [] thật giữ nguyên; dòng không phải đối tượng vẫn fail như
// typedRows dot-2245.
// Vòng 68 S4: so trùng hạ thường theo so sánh SQL Server như
// SysOrgVoRows phía baseapi — hai dòng chỉ khác hoa-thường là
// cùng cơ sở, nội dung khác nhau là payload mơ hồ.
export const SysOrgRowsSchema = typedRows(SysOrgSchema).transform(
  (rows, ctx) => {
    const seen = new Set<string>();
    for (const row of rows) {
      const organizeId =
        typeof row.OrganizeId === 'string' ? row.OrganizeId.trim().toLowerCase() : '';
      if (!organizeId) continue;
      if (seen.has(organizeId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'máy chủ trả danh sách cơ sở không hợp lệ',
        });
        return z.NEVER;
      }
      seen.add(organizeId);
    }
    return rows;
  },
);

/** Danh sách cơ sở y tế từ 8016 (1 dòng probe dot-124). */
export async function getOrgList(organizeId: string): Promise<SysOrg[]> {
  const rows = await callManage('/api/SysOrg/GetOrgList', {}, SysOrgRowsSchema, organizeId);
  return rows;
}
