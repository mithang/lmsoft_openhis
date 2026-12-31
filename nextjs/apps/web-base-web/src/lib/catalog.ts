import { types } from 'node:util';
import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiError } from '@his-next/api-client';
import { formatDotNetTimestamp } from '@his-next/shared-types';
import type { OperatorModel } from '@his-next/shared-types';
import { baseApi, baseApiTypedRows } from './baseapi';
import { getSession, SESSION_COOKIE } from './session';
import { BFF_APP_ID, getUserToken } from './user-token';
import { stripEnvelopeKeys } from './envelope-strip';

/**
 * Danh mục dùng chung chỉ-đọc — dot-55 (#60, Base Web).
 *
 * Nguồn field: `/tmp/dot55-probe-results.json` (probe sống 12/13 endpoint
 * BaseAPI 7001 bằng token user thật 000000, 2026-12-12). Mọi schema
 * catalog đã siết field-level strict: DepartSchema (dot-2315),
 * NationSchema/NationalitySchema (vòng 21 S5), PatiAreaSchema/
 * WardDeptRelationSchema (vòng 23 S4), MajorClassSchema
 * (vòng 24 S4), PatientNatureSchema (vòng 25 S5),
 * CashPaySchema (vòng 26 S5b), StaffDutySchema/
 * DutyStaffSchema (vòng 27 S4) và SysItemSchema/
 * FailedCodeMessageSchema (vòng 28 S5, hai họ lỏng cuối)
 * theo spec .NET (xem khối đối chiếu trước từng schema), vẫn
 * `.passthrough()` field lạ vendor thêm. Tầng mảng (trùng danh
 * tính/mảng thưa) đã chốt cho CashPay (vòng 26), StaffDuty/
 * DutyStaff (vòng 27), SysItem/FailedCodeMessage (vòng 28),
 * Depart (vòng 29 S4, trùng id PK), MajorClass (vòng 30 S4,
 * trùng dlId PK identity) và PatiArea/WardDeptRelation (vòng
 * 31 S4, trùng bqId PK + mảng thưa quan hệ khoa–khu).
 *
 * Envelope gửi BaseAPI (khác `baseapi.ts`: endpoint danh mục yêu cầu
 * `OrganizeId` ở TOP-LEVEL, và probe đã verify với `AppId: "His.NextJS"`):
 * `{AppId:"His.NextJS", Timestamp ISO8601, OrganizeId?, Data?}`.
 * KHÔNG để client tự truyền OrganizeId/UserId — chỉ lấy từ session
 * server-side (`operator.topOrganizeId`, đã verify = org demo 6d5752a7-…).
 *
 * LỆCH ĐÃ BIẾT (ghi rõ ở route, không bịa dữ liệu):
 * - GetsysDepartList trả TOÀN BỘ khoa zt=1 (17 org demo + 1 org khác) vì
 *   service bỏ qua OrganizeId → BFF PHẢI lọc bằng `filterByOrg`.
 * - GetStaffByDutyCode luôn trả rỗng (bug vendor: controller không truyền
 *   DutyCode; probe lại với Data="gatjys" vẫn 0 dòng).
 * - GetsysWardDeptRelation chỉ nhận OrganizeId, không nhận DeptId.
 * - GetSysFailedCodeMessageMapList 0 dòng là dữ liệu thật (bảng đang trống).
 * - GetMenubyId FAIL 40004 (lệch DB UnionDb vs BaseDb) → KHÔNG build route.
 */

/* ---- Kiểu lỏng dùng chung (đã gỡ vòng 28 S5) ---- */
// looseStr/looseCode/optStr/optNum (dot-2075) từng biến sai kiểu
// thành null lặng cho các họ catalog chưa siết; vòng 28 S5 siết
// nốt SysItem/FailedCodeMessage nên không còn caller — gỡ hẳn để
// không họ nào trượt lại về guard lỏng.

/* ---- Chặn secret passthrough cho họ catalog (vòng 65 S4) ---- */
// Vòng 65 S4: residual vòng 64 — vòng 64 chỉ chốt họ rows trong
// baseapi.ts, mười ba schema dòng catalog dưới đây vẫn
// .passthrough() trần nên khóa secret/token/password biến thể
// hoa-thường/gạch dưới/gạch nối (password/UserPassword/
// user_password/secretKey/access_token/refreshToken/appSecret/
// client_secret/privateKey...), kể cả lồng trong trường lạ/mảng
// và mục con từ điển, vẫn lọt nguyên văn vào object BFF rồi ra
// trình duyệt qua route /api/danh-muc. Spec .NET đã đối chiếu ở
// vòng 21–32: entity/VO các họ catalog không có trường mật
// khẩu/secret/token, .NET bind không phân biệt hoa-thường nên
// mọi biến thể là một trường. Nay chốt dùng chung mẫu
// rejectSecretKeys vòng 64 phía baseapi.ts: khóa secret chỉ
// null/thiếu mới là thật, non-null kể cả chuỗi rỗng/0/false fail
// tường minh (BAD_SCHEMA -> catalogError 502) thay giữ nguyên
// văn; [] rỗng thật, 0/null thật và trường lạ không phải secret
// giữ nguyên. Trùng danh tính khác nội dung đã fail ở tầng mảng
// vòng 26–32; họ không chứng minh duy nhất mã (dân tộc, quan hệ
// khoa–khu, từ điển/mục con) giữ nguyên quyết định spec cũ,
// không chặn trùng mã ở vòng này.
// Vòng 66 S4: ba khóa còn sót apiKey/authorization/cookie (users.ts
// đã coi nhạy cảm từ vòng 52) chưa có trong tập này nên biến thể
// API_KEY/x-api-key/Authorization/Set-Cookie non-null, kể cả lồng
// trong trường lạ/mảng và mục con từ điển, vẫn lọt passthrough ra
// trình duyệt; entity/VO các họ catalog không có ba trường đó nên
// thêm apikey/xapikey/authorization/cookie/setcookie cùng chốt
// fail-closed như trên, []/0/null thật giữ nguyên.
const CATALOG_SECRET_KEYS = new Set([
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
    CATALOG_SECRET_KEYS.has(folded) ||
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
function scanUnsafeData(data: unknown, ctx: z.RefinementCtx): void {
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
    } else if (isSecretKey(key) && val !== null && val !== undefined) {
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
function rejectCatalogSecretKeys<T>(schema: z.ZodType<T, z.ZodTypeDef, unknown>) {
  // Vòng 68 S4: quét cả input trước parse — zod bỏ lặng
  // khóa __proto__ cấp object khai báo nên quét hậu kiểm
  // không thấy; quét lại output bắt khóa do transform sinh.
  // Vòng 79 S4: transform thay superRefine — superRefine
  // chỉ đánh dấu dirty nên pipe vẫn parse tiếp input Proxy
  // (trap get/ownKeys chạy, revoked ở trường khai báo ném
  // khỏi safeParse); transform có issue thì pipe không chạy,
  // schema thật chỉ chạm dữ liệu đã quét sạch Proxy/accessor.
  return z
    .unknown()
    .transform((data, ctx) => {
      scanUnsafeData(data, ctx);
      return data;
    })
    .pipe(schema.superRefine((data, ctx) => scanUnsafeData(data, ctx)));
}

/* ---- Kiểu strict field-level cho DepartSchema (dot-2315) ---- */
// dot-2315 (partial-fix267, verify307; đóng residual catalog
// DepartSchema lỏng mà dot-2305 svc để lại, mẫu svc web-base-web
// dot-2305 + catalog web-base-hosp dot-2235 một phần): đường
// catalog /api/danh-muc/khoa gọi CÙNG endpoint GetsysDepartList
// (OrgServiceController.cs:74-83, OrganizeId trắng -> FAIL, còn
// lại SUCCESS vô điều kiện, Data=List<SysDepartmentEntity> đầy
// đủ field, không subset/VO/LEFT JOIN) ->
// SysDepartmentDmnService.GetList (cs:22-25) ->
// FindAllWithAttr không lọc zt/OrganizeId. Entity
// SysDepartmentEntity.cs (Center): Id/OrganizeId/TopOrganizeId/
// Name/Code/zt/CreatorCode String non-nullable (cs:16,21,26,36,
// 41,86,61), mzzybz Int32 (cs:51), yjbz Boolean (cs:56),
// CreateTime DateTime non-nullable (cs:66); ParentId/py/zxks/
// ybksbm/zlks/iscz/ybksbm2/LastModifierCode String (cs:31,46,
// 91,96,111,101,106,76), LastModifyTime DateTime? (cs:71), px
// Int32? (cs:81). Probe SELECT read-only 2026-12-21
// (NewtouchHIS_Base.dbo.Sys_Department, 18 dòng, 18 zt='1'):
// cột NOT NULL Id/OrganizeId/TopOrganizeId/Name/Code/zt/
// CreatorCode/CreateTime + mzzybz tinyint + yjbz bit, null/
// trắng 0/18 ở field chuỗi bắt buộc; cột YES nullable
// ParentId (null 18/18), py (null 0), LastModifyTime/
// LastModifierCode (null 7/18), px (null 18/18), zxks (null 0),
// ybksbm (null 1/18), iscz/ybksbm2 (null 18/18), zlks (null 0)
// nên không siết req dù probe 0 null. Trước sửa mọi field qua
// optStr/optNum/optBool/looseStr/looseCode: dòng {}/all-null/
// thiếu/trắng/sai kiểu ở field bắt buộc vẫn qua thành khoa
// thiếu danh tính giả 200 (filterByOrg còn giữ dòng không org).
// Nay reqStr/reqInt/boolean field NOT NULL đã chứng minh,
// strictNullableStr/nullableInt field cột nullable (null/
// thiếu/trắng giữ nguyên, sai kiểu fail); lệch spec ném
// BAD_SCHEMA -> route catalogError 502 tường minh; [] rỗng thật
// giữ nguyên, zt='0' hợp lệ vì service không lọc zt.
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
const catalogAuditDateTime = z
  .string()
  .refine(isAuditDateTime, 'Thời gian không phải ngày giờ hợp lệ');
const catalogNullableAuditDateTime = catalogAuditDateTime
  .nullable()
  .optional();
const departReqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'Trường khoa bắt buộc không được để trắng');
const departReqInt = z.number().int().min(-2147483648).max(2147483647);
const departStrictNullableStr = z.string().nullable().optional();
const departNullableInt = departReqInt.nullable().optional();

/** Khoa — GetsysDepartList, 18 dòng probe (17 org demo + 1 org khác). */
export const DepartSchema = rejectCatalogSecretKeys(
  z.object({
    id: departReqStr,
    organizeId: departReqStr,
    topOrganizeId: departReqStr,
    parentId: departStrictNullableStr,
    name: departReqStr,
    code: departReqStr,
    py: departStrictNullableStr,
    mzzybz: departReqInt,
    yjbz: z.boolean(),
    creatorCode: departReqStr,
    createTime: catalogAuditDateTime,
    lastModifyTime: catalogNullableAuditDateTime,
    lastModifierCode: departStrictNullableStr,
    px: departNullableInt,
    zt: departReqStr,
    zxks: departStrictNullableStr,
    ybksbm: departStrictNullableStr,
    iscz: departStrictNullableStr,
    ybksbm2: departStrictNullableStr,
    zlks: departStrictNullableStr,
  }).passthrough(),
);
export type Depart = z.infer<typeof DepartSchema>;

/* ---- Kiểu strict field-level cho dân tộc/quốc tịch (vòng 21 S5) ---- */
// Vòng 21 S5: họ payload tiếp theo chưa chặt là dân tộc/quốc tịch.
// Đối chiếu spec .NET trực tiếp: SystemController.cs:114-130
// GetsysNationalityList/GetsysNationList trả SUCCESS vô điều kiện
// List<SysNationalityVEntity/SysNationVEntity>; service chỉ select
// mzCode/mzmc/py (SysNationDmnService.cs:16-17, V_S_xt_mz zt='1')
// và gjId/gjCode/py/gjmc (SysNationalityDmnService.cs:16-17,
// V_S_xt_gj zt='1') nên mzId=0, zt=null, audit mặc định
// (createTime '0001-01-01T00:00:00', còn lại null, probe dot-55)
// là thật — giữ nguyên, kể cả [] rỗng thật. Entity: Id int32,
// Code/Name/py/zt string; Newtonsoft serialize mọi property kể cả
// null nên thiếu field là lệch hợp đồng. Nullability cột chưa
// chứng minh nên code/name/py/zt giữ null thật (tiền lệ
// intPkDictSchema dot-2376), chỉ chặn thiếu field/sai kiểu; mã
// danh tính chữ Infinity/NaN chặn như vòng 19 S1, tên Infinity
// giữ nguyên văn. Trước sửa optStr/optNum/looseStr biến dòng
// {}/thiếu danh tính/sai kiểu thành null lặng rồi qua thành dòng
// giả 200. Nay lệch spec ném BAD_SCHEMA -> route catalogError 502
// tiếng Việt có dấu ("Không tải được danh sách dân tộc/quốc
// tịch" + "Dữ liệu trả về không đúng định dạng"); passthrough
// field lạ vendor thêm.
const refInt32 = z.number().int().min(-2147483648).max(2147483647);
const refNullableStr = z.string().nullable();
const refCodeStr = refNullableStr.refine(
  (v) => v === null || !/^[+-]?(Infinity|NaN)$/i.test(v.trim()),
  'Mã danh mục không hợp lệ',
);
const refAuditShape = {
  createTime: catalogAuditDateTime,
  creatorCode: refNullableStr,
  lastModifyTime: catalogAuditDateTime.nullable(),
  lastModifierCode: refNullableStr,
};

/** Dân tộc — GetsysNationList, 71 dòng. */
export const NationSchema = rejectCatalogSecretKeys(
  z.object({
    mzId: refInt32,
    mzCode: refCodeStr,
    mzmc: refNullableStr,
    py: refNullableStr,
    zt: refNullableStr,
    ...refAuditShape,
  }).passthrough(),
);
export type Nation = z.infer<typeof NationSchema>;

/** Quốc tịch — GetsysNationalityList, 262 dòng. */
export const NationalitySchema = rejectCatalogSecretKeys(
  z.object({
    gjId: refInt32,
    gjCode: refCodeStr,
    gjmc: refNullableStr,
    py: refNullableStr,
    zt: refNullableStr,
    ...refAuditShape,
  }).passthrough(),
);
export type Nationality = z.infer<typeof NationalitySchema>;

/* ---- Kiểu strict field-level cho tính chất bệnh nhân (vòng 25 S5) ---- */
// Vòng 25 S5: họ payload tiếp theo chưa chặt là tính chất bệnh
// nhân. Đối chiếu spec .NET trực tiếp: OrgServiceController
// GetsysPatientNatureList chặn OrganizeId trắng (FAIL), còn lại
// SUCCESS vô điều kiện List<SysPatientNatureEntity>;
// SysPatBasicInfoAppDmnService.GetBRXZListAsync lọc zt == "1" &&
// OrganizeId == orgId nên zt khác "1" (kể cả null/'0'/số/bool;
// SQL Server bỏ qua khoảng trắng cuối khi so sánh nên '1 ' vẫn
// là thật) và organizeId null/trắng là lệch hợp đồng đã chứng
// minh. Entity: brxzbh int32, bzs/px/ParentId int32 nullable,
// CreateTime DateTime, LastModifyTime DateTime?, còn lại string;
// Newtonsoft serialize mọi property kể cả null nên thiếu field
// là lệch hợp đồng. Nullability cột chuỗi chưa chứng minh nên
// giữ null thật, chỉ chặn thiếu field/sai kiểu (tiền lệ vòng
// 21/23/24); mã danh tính brxz/insutype chữ Infinity/NaN chặn
// như vòng 19/21/23/24, tên Infinity giữ nguyên văn. Trước sửa
// optStr/optNum/looseStr/looseCode biến dòng {}/thiếu danh
// tính/sai kiểu thành null lặng rồi qua thành tính chất giả
// 200, bzs/parentId số bị ép thành chuỗi. Nay lệch spec ném
// BAD_SCHEMA -> route catalogError 502 tiếng Việt có dấu; []
// rỗng thật và passthrough field lạ giữ nguyên.
const catalogOrgStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'Mã cơ sở không được để trắng');
const catalogZt1Str = z
  .string()
  .refine((v) => /^1 *$/.test(v), 'Trạng thái không đúng dữ liệu hiệu lực');

/** Tính chất bệnh nhân — GetsysPatientNatureList, 3 dòng. */
export const PatientNatureSchema = rejectCatalogSecretKeys(
  z.object({
    brxzbh: refInt32,
    organizeId: catalogOrgStr,
    brxz: refCodeStr,
    brxzmc: refNullableStr,
    py: refNullableStr,
    brxzlb: refNullableStr,
    ybjylx: refNullableStr,
    ybtsdy: refNullableStr,
    jyfyfw: refNullableStr,
    pzbz: refNullableStr,
    mzzybz: refNullableStr,
    bzs: refInt32.nullable(),
    sqjmbz: refNullableStr,
    zhxz: refNullableStr,
    zt: catalogZt1Str,
    syybbf: refNullableStr,
    brxxpz: refNullableStr,
    fpdymb: refNullableStr,
    fpdyghmb: refNullableStr,
    px: refInt32.nullable(),
    bz: refNullableStr,
    parentId: refInt32.nullable(),
    insutype: refCodeStr,
    ...refAuditShape,
  }).passthrough(),
);
export type PatientNature = z.infer<typeof PatientNatureSchema>;

/* ---- Kiểu strict field-level cho họ chức vụ (vòng 27 S4) ---- */
// Vòng 27 S4: họ payload tiếp theo chưa chặt là chức vụ +
// bác sĩ theo chức vụ. Đối chiếu spec .NET trực tiếp:
// OrgServiceController GetsysStaffDutyList chặn OrganizeId
// trắng (FAIL), còn lại SUCCESS vô điều kiện
// List<SysStaffDutyComplexVEntity>; SysUserStaffDutyDmnService
// .GetStaffDutyListByOrganizeId lọc zt == "1" && OrganizeId ==
// orgId nên zt khác "1" (kể cả null/'0'/số/bool; SQL Server
// bỏ qua khoảng trắng cuối khi so sánh nên '1 ' vẫn là thật)
// và organizeId null/trắng là lệch hợp đồng đã chứng minh.
// Entity (view V_C_Sys_StaffDuty) mọi field string — họ này
// không có field int32, số ở field chuỗi là sai kiểu.
// GetStaffByDutyCode SUCCESS List<SysDutyStaffVO>; SQL service
// SELECT DISTINCT StaffName/StaffPY/StaffGh/ks/kspy/ksmc —
// DutyCode của VO không được select nên luôn null (tiền lệ
// WardDeptRelation kspy/bqpy vòng 23). Nullability cột chuỗi
// chưa chứng minh nên giữ null thật, chỉ chặn thiếu field/sai
// kiểu (tiền lệ vòng 21/23/24/25/26); mã danh tính
// staffId/staffGh/dutyCode/ks chữ Infinity/NaN chặn như vòng
// trước, tên Infinity giữ nguyên văn. Trước sửa optStr/
// looseStr biến dòng {}/thiếu danh tính/sai kiểu thành null
// lặng rồi qua thành chức vụ/bác sĩ giả 200. Nay lệch spec ném
// BAD_SCHEMA -> route catalogError 502 tiếng Việt có dấu; []
// rỗng thật và passthrough field lạ giữ nguyên.
/** Chức vụ / nhân viên theo chức vụ — GetsysStaffDutyList, 10 dòng. */
export const StaffDutySchema = rejectCatalogSecretKeys(
  z.object({
    staffId: refCodeStr,
    staffName: refNullableStr,
    staffPY: refNullableStr,
    staffGh: refCodeStr,
    organizeId: catalogOrgStr,
    dutyCode: refCodeStr,
    dutyName: refNullableStr,
    zt: catalogZt1Str,
    kflb: refNullableStr,
  }).passthrough(),
);
export type StaffDuty = z.infer<typeof StaffDutySchema>;

/**
 * Bác sĩ theo chức vụ — GetStaffByDutyCode, LUÔN 0 dòng (bug vendor).
 * Field đúng SysDutyStaffVO (BaseAPI camelCase): chỉ có `dutyCode`,
 * KHÔNG có `dutyName`/`staffId` (dot-1308).
 */
export const DutyStaffSchema = rejectCatalogSecretKeys(
  z.object({
    staffName: refNullableStr,
    staffPY: refNullableStr,
    staffGh: refCodeStr,
    ks: refCodeStr,
    ksmc: refNullableStr,
    kspy: refNullableStr,
    dutyCode: z.null(),
  }).passthrough(),
);
export type DutyStaff = z.infer<typeof DutyStaffSchema>;

// Vòng 27 S4: chốt tầng mảng dùng chung cho họ chức vụ — mảng
// thưa có lỗ từng bị bỏ lặng thành danh sách thiếu/rỗng giả
// (mẫu CashPayRowsSchema vòng 26), trùng danh tính từng qua
// thành tổng giả. identityOf trả null thì dòng không đủ danh
// tính để xét trùng (null thật giữ nguyên, không bịa khóa).
function catalogRowsSchema<T>(
  rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>,
  identityOf: (row: T) => string | null,
  message: string,
) {
  return z
    .unknown()
    .superRefine((value, ctx) => {
      scanUnsafeData(value, ctx);
    if (!Array.isArray(value)) return;
      for (let i = 0; i < value.length; i += 1) {
        if (!(i in value)) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, message });
          return;
        }
      }
    })
    .pipe(
      baseApiTypedRows(rowSchema).transform((rows, ctx) => {
        const seen = new Set<string>();
        for (const row of rows) {
          const identity = identityOf(row);
          if (identity === null) continue;
          if (seen.has(identity)) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message });
            return z.NEVER;
          }
          seen.add(identity);
        }
        return rows;
      }),
    );
}

// Vòng 29 S4: họ khoa còn lỏng ở tầng mảng — route khoa chỉ
// truyền DepartSchema (z.array trần) nên trùng id qua thành
// tổng khoa giả, mảng thưa bị bỏ lặng thành thiếu dòng. Spec
// .NET: OrgServiceController.GetsysDepartList SUCCESS vô điều
// kiện List<SysDepartmentEntity>, service FindAllWithAttr toàn
// bộ bảng Sys_Department; entity Id
// [SugarColumn(IsPrimaryKey = true)] nên trùng id là payload
// lệch spec. So trùng không phân biệt hoa/thường + bỏ khoảng
// trắng cuối theo so sánh SQL Server (tiền lệ mã lỗi vòng 28).
// Trùng code khác id/cơ sở không chặn: Code không chứng minh
// duy nhất và service trả khoa mọi org. Lệch spec ném
// BAD_SCHEMA -> route catalogError 502 tiếng Việt có dấu; []
// rỗng thật giữ nguyên.
export const DepartRowsSchema = catalogRowsSchema(
  DepartSchema,
  (row) => row.id.replace(/ +$/, '').toLowerCase(),
  'máy chủ trả danh sách khoa không hợp lệ',
);

// Danh tính dòng quan hệ nhân viên–chức vụ là cặp (staffId,
// dutyCode) — UI rowKeyFields ['dutyCode','staffId']; cùng
// staffId khác dutyCode là thật (probe dot-55: 1 nhân viên 2
// chức vụ). So trùng không phân biệt hoa/thường + bỏ khoảng
// trắng cuối theo so sánh SQL Server.
export const StaffDutyRowsSchema = catalogRowsSchema(
  StaffDutySchema,
  (row) =>
    row.staffId === null || row.dutyCode === null
      ? null
      : JSON.stringify([
          row.staffId.replace(/ +$/, '').toLowerCase(),
          row.dutyCode.replace(/ +$/, '').toLowerCase(),
        ]),
  'máy chủ trả danh sách chức vụ không hợp lệ',
);

// SQL gốc SELECT DISTINCT 6 cột nên trùng nguyên bộ cột đã
// select là payload lệch spec (dutyCode luôn null, không xét).
// Vòng 68 S4: DISTINCT của SQL Server so chuỗi không phân
// biệt hoa-thường và bỏ khoảng trắng cuối nên bộ cột chỉ khác
// hoa-thường/khoảng trắng cuối cũng là trùng đã bị DISTINCT
// gộp ở gốc, không thể cùng xuất hiện.
export const DutyStaffRowsSchema = catalogRowsSchema(
  DutyStaffSchema,
  (row) =>
    JSON.stringify(
      [row.staffName, row.staffPY, row.staffGh, row.ks, row.ksmc, row.kspy].map(
        (v) => (typeof v === 'string' ? v.replace(/ +$/, '').toLowerCase() : v),
      ),
    ),
  'máy chủ trả danh sách bác sĩ theo chức vụ không hợp lệ',
);

/* ---- Kiểu strict field-level cho khu bệnh/quan hệ khoa–khu (vòng 23 S4) ---- */
// Vòng 23 S4: họ payload tiếp theo chưa chặt là khu bệnh + quan hệ
// khoa–khu. Đối chiếu spec .NET trực tiếp: OrgServiceController
// GetsysPatiAreaList/GetsysWardDeptRelation chặn OrganizeId trắng
// (FAIL), còn lại SUCCESS vô điều kiện List<SysWardVEntity>/
// List<SysDepartmentWardRelationVO>. SysWardVEntity: bqId int32,
// bqCode/bqmc/OrganizeId/py/zt string; SysWardDmnService.GetbqList
// lọc zt == "1" && OrganizeId == orgId nên zt khác "1" (kể cả
// null/'0'/số/bool; SQL Server bỏ qua khoảng trắng cuối khi so
// sánh nên '1 ' vẫn là thật) và organizeId null/trắng là lệch hợp
// đồng đã chứng minh. GetWardbyDept SQL chỉ select a.bqCode bq,
// a.bqmc, c.Code ks, c.Name ksmc với LEFT JOIN quan hệ/khoa nên
// ks/ksmc null là thật (khu chưa gắn khoa), còn kspy/bqpy của VO
// không được select nên luôn null (probe dot-55). Nullability cột
// bqCode/bqmc/py/ks/ksmc/bq chưa chứng minh nên giữ null thật, chỉ
// chặn thiếu field/sai kiểu (tiền lệ vòng 21 S5); mã danh tính chữ
// Infinity/NaN chặn như vòng 19/21, tên Infinity giữ nguyên văn.
// Trước sửa optStr/optNum/looseStr biến dòng {}/thiếu danh tính/
// sai kiểu thành null lặng rồi qua thành khu bệnh/quan hệ giả 200.
// Nay lệch spec ném BAD_SCHEMA -> route catalogError 502 tiếng
// Việt có dấu; [] rỗng thật và passthrough field lạ giữ nguyên.
/** Khu bệnh — GetsysPatiAreaList, 3 dòng. */
export const PatiAreaSchema = rejectCatalogSecretKeys(
  z.object({
    bqId: refInt32,
    bqCode: refCodeStr,
    bqmc: refNullableStr,
    organizeId: catalogOrgStr,
    py: refNullableStr,
    zt: catalogZt1Str,
  }).passthrough(),
);
export type PatiArea = z.infer<typeof PatiAreaSchema>;

/** Quan hệ khoa–khu — GetsysWardDeptRelation, 4 dòng. */
export const WardDeptRelationSchema = rejectCatalogSecretKeys(
  z.object({
    ks: refCodeStr,
    ksmc: refNullableStr,
    kspy: z.null(),
    bq: refCodeStr,
    bqmc: refNullableStr,
    bqpy: z.null(),
  }).passthrough(),
);
export type WardDeptRelation = z.infer<typeof WardDeptRelationSchema>;

// Vòng 31 S4: họ khu bệnh/quan hệ khoa–khu còn lỏng ở tầng
// mảng — hai route chỉ truyền schema dòng (z.array trần) nên
// trùng bqId qua thành tổng khu giả, mảng thưa bị bỏ lặng
// thành thiếu dòng. Spec .NET: OrgServiceController
// GetsysPatiAreaList (cs:90-99) SUCCESS vô điều kiện
// List<SysWardVEntity> (view V_S_xt_bq), service lọc zt ==
// "1" && OrganizeId == orgId; bảng gốc xt_bq
// SysWardEntity.bqId [SugarColumn(IsPrimaryKey = true)] nên
// trùng bqId là payload lệch spec. Trùng bqCode khác bqId
// không chặn (bqCode không chứng minh duy nhất, JOIN gốc luôn
// kèm OrganizeId). GetsysWardDeptRelation (cs:154-163) SQL
// GetWardbyDept LEFT JOIN không DISTINCT nên trùng cặp
// (ks, bq) vẫn có thể là dữ liệu thật — họ quan hệ chỉ chốt
// mảng thưa, không xét trùng. Lệch spec ném BAD_SCHEMA ->
// route catalogError 502 tiếng Việt có dấu; [] rỗng thật,
// bqId 0/biên int32, ks/ksmc null giữ nguyên.
export const PatiAreaRowsSchema = catalogRowsSchema(
  PatiAreaSchema,
  (row) => String(row.bqId),
  'máy chủ trả danh sách khu bệnh không hợp lệ',
);

export const WardDeptRelationRowsSchema = catalogRowsSchema(
  WardDeptRelationSchema,
  () => null,
  'máy chủ trả danh sách quan hệ khoa – khu bệnh không hợp lệ',
);

// Vòng 32 S4: họ dân tộc/quốc tịch + tính chất bệnh nhân còn
// lỏng ở tầng mảng — ba route chỉ truyền schema dòng (z.array
// trần) nên trùng gjId/brxzbh qua thành tổng giả, mảng thưa bị
// bỏ lặng thành thiếu dòng (residual vòng 30/31 S4). Spec .NET:
// SystemController GetsysNationList/GetsysNationalityList SUCCESS
// vô điều kiện List<SysNationVEntity/SysNationalityVEntity>
// (view V_S_xt_mz/V_S_xt_gj). SysNationDmnService.GetmzList chỉ
// select mzCode/mzmc/py (zt = '1'), không select mzId nên mzId
// luôn 0 ở mọi dòng thật dù xt_mz mzId là PK identity — không
// chốt trùng mzId được, mzCode không chứng minh duy nhất và SQL
// gốc không DISTINCT nên dân tộc chỉ chốt mảng thưa.
// SysNationalityDmnService.GetgjList select gjId/gjCode/py/gjmc
// (zt = '1'); xt_gj gjId [SugarColumn(IsPrimaryKey = true,
// IsIdentity = true)] nên trùng gjId là payload lệch spec, trùng
// gjCode khác gjId không chặn. OrgServiceController
// GetsysPatientNatureList SUCCESS vô điều kiện
// List<SysPatientNatureEntity>, service lọc zt == "1" &&
// OrganizeId == orgId; xt_brxz brxzbh [Key] nên trùng brxzbh là
// payload lệch spec, trùng brxz khác brxzbh không chặn. Lệch
// spec ném BAD_SCHEMA -> route catalogError 502 tiếng Việt có
// dấu; [] rỗng thật, id 0/biên int32, null cột nullable giữ
// nguyên.
export const NationRowsSchema = catalogRowsSchema(
  NationSchema,
  () => null,
  'máy chủ trả danh sách dân tộc không hợp lệ',
);

export const NationalityRowsSchema = catalogRowsSchema(
  NationalitySchema,
  (row) => String(row.gjId),
  'máy chủ trả danh sách quốc tịch không hợp lệ',
);

export const PatientNatureRowsSchema = catalogRowsSchema(
  PatientNatureSchema,
  (row) => String(row.brxzbh),
  'máy chủ trả danh sách tính chất bệnh nhân không hợp lệ',
);

/* ---- Kiểu strict field-level cho nhóm thu phí (vòng 24 S4) ---- */
// Vòng 24 S4: họ payload tiếp theo chưa chặt là nhóm thu phí.
// Đối chiếu spec .NET trực tiếp: OrgServiceController
// GetsysMajorClassList chặn OrganizeId trắng (FAIL), còn lại
// SUCCESS vô điều kiện List<SysChargeCategoryVEntity>;
// SysChargeCategoryDmnService.GetList lọc zt == "1" &&
// OrganizeId == orgId nên zt khác "1" (kể cả null/'0'/số/bool;
// SQL Server bỏ qua khoảng trắng cuối khi so sánh nên '1 ' vẫn
// là thật) và organizeId null/trắng là lệch hợp đồng đã chứng
// minh. Entity (view V_S_xt_sfdl): dlId int32, ParentId/dllb
// int32 nullable, dlCode/dlmc/OrganizeId/py/mzprintreportcode/
// mzprintbillcode/reportdlcode/zt string; Newtonsoft serialize
// mọi property kể cả null nên thiếu field là lệch hợp đồng.
// Nullability cột chuỗi chưa chứng minh nên giữ null thật, chỉ
// chặn thiếu field/sai kiểu (tiền lệ vòng 21/23 S4); mã danh
// tính chữ Infinity/NaN chặn như vòng 19/21/23, tên Infinity
// giữ nguyên văn. Trước sửa optStr/optNum/looseStr biến dòng
// {}/thiếu danh tính/sai kiểu thành null lặng rồi qua thành
// nhóm thu phí giả 200, parentId số bị ép thành chuỗi. Nay
// lệch spec ném BAD_SCHEMA -> route catalogError 502 tiếng
// Việt có dấu; [] rỗng thật và passthrough field lạ giữ nguyên.
/** Nhóm thu phí — GetsysMajorClassList, 57 dòng. */
export const MajorClassSchema = rejectCatalogSecretKeys(
  z.object({
    dlId: refInt32,
    dlCode: refCodeStr,
    dlmc: refNullableStr,
    organizeId: catalogOrgStr,
    py: refNullableStr,
    mzprintreportcode: refCodeStr,
    mzprintbillcode: refCodeStr,
    parentId: refInt32.nullable(),
    reportdlcode: refCodeStr,
    dllb: refInt32.nullable(),
    zt: catalogZt1Str,
  }).passthrough(),
);
export type MajorClass = z.infer<typeof MajorClassSchema>;
// Vòng 30 S4: họ nhóm thu phí còn lỏng ở tầng mảng — route
// nhom-thu-phi chỉ truyền MajorClassSchema (z.array trần) nên
// trùng dlId qua thành tổng nhóm giả, mảng thưa bị bỏ lặng
// thành thiếu dòng. Spec .NET: OrgServiceController
// GetsysMajorClassList (cs:106-115) SUCCESS vô điều kiện
// List<SysChargeCategoryVEntity> (view V_S_xt_sfdl), service
// lọc zt == "1" && OrganizeId == orgId; bảng gốc xt_sfdl
// SysChargeCategoryEntity.dlId [SugarColumn(IsPrimaryKey =
// true, IsIdentity = true)] nên trùng dlId là payload lệch
// spec. Trùng dlCode khác dlId không chặn (dlCode không chứng
// minh duy nhất, JOIN gốc luôn kèm OrganizeId). Lệch spec ném
// BAD_SCHEMA -> route catalogError 502 tiếng Việt có dấu; []
// rỗng thật, dlId 0/biên int32 giữ nguyên.
export const MajorClassRowsSchema = catalogRowsSchema(
  MajorClassSchema,
  (row) => String(row.dlId),
  'máy chủ trả danh sách nhóm thu phí không hợp lệ',
);

/* ---- Kiểu strict field-level cho hình thức trả tiền mặt (vòng 26 S5b) ---- */
// Vòng 26 S5b: họ payload tiếp theo chưa chặt là hình thức trả
// tiền mặt. Đối chiếu spec .NET trực tiếp: SystemController
// GetSysForCashPayList SUCCESS vô điều kiện
// List<SysCashPaymentModelEntity>; SysForCashPayDmnService.
// GetList lọc zt == "1" nên zt khác "1" (kể cả null/'0'/số/
// bool; SQL Server bỏ qua khoảng trắng cuối khi so sánh nên
// '1 ' vẫn là thật) là lệch hợp đồng đã chứng minh. Entity
// (bảng xt_xjzffs): xjzffsbh int32 non-nullable, px int32
// nullable, CreateTime DateTime, LastModifyTime DateTime?,
// còn lại string; Newtonsoft serialize mọi property kể cả null
// nên thiếu field là lệch hợp đồng. Nullability cột chuỗi chưa
// chứng minh nên giữ null thật, chỉ chặn thiếu field/sai kiểu
// (tiền lệ vòng 21/23/24/25); mã danh tính xjzffs chữ
// Infinity/NaN chặn như vòng 19/21/23/24/25, tên xjzffsmc
// Infinity giữ nguyên văn. Trước sửa optStr/optNum/looseStr/
// looseCode biến dòng {}/thiếu danh tính/sai kiểu thành null
// lặng rồi qua thành hình thức trả tiền mặt giả 200. Nay lệch
// spec ném BAD_SCHEMA -> route catalogError 502 tiếng Việt có
// dấu; [] rỗng thật và passthrough field lạ giữ nguyên.
/** Hình thức trả tiền mặt — GetSysForCashPayList, 3 dòng. */
export const CashPaySchema = rejectCatalogSecretKeys(
  z.object({
    xjzffsbh: refInt32,
    xjzffs: refCodeStr,
    xjzffsmc: refNullableStr,
    zhxz: refNullableStr,
    zt: catalogZt1Str,
    ...refAuditShape,
    px: refInt32.nullable(),
  }).passthrough(),
);
export type CashPay = z.infer<typeof CashPaySchema>;
// Vòng 26 S5b: xjzffsbh là danh tính dòng nên trùng xjzffsbh
// ở tầng mảng là payload lệch spec, từng qua thành tổng hình
// thức giả; mảng thưa có lỗ từng bị bỏ lặng thành danh sách
// thiếu/rỗng giả (mẫu orgRowsState vòng 18 S1 phía client).
// Chốt cả hai tại CashPayRowsSchema và route tra-tien-mat nối
// schema mảng này qua fetchCatalog; [] thật giữ nguyên.
export const CashPayRowsSchema = z
  .unknown()
  .superRefine((value, ctx) => {
    scanUnsafeData(value, ctx);
    if (!Array.isArray(value)) return;
    for (let i = 0; i < value.length; i += 1) {
      if (!(i in value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'máy chủ trả danh sách hình thức trả tiền mặt không hợp lệ',
        });
        return;
      }
    }
  })
  .pipe(
    baseApiTypedRows(CashPaySchema).transform((rows, ctx) => {
      const seen = new Set<number>();
      for (const row of rows) {
        if (seen.has(row.xjzffsbh)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'máy chủ trả danh sách hình thức trả tiền mặt không hợp lệ',
          });
          return z.NEVER;
        }
        seen.add(row.xjzffsbh);
      }
      return rows;
    }),
  );

/* ---- Kiểu strict field-level cho từ điển hệ thống + mã lỗi (vòng 28 S5) ---- */
// Vòng 28 S5: hai họ payload còn lỏng cuối cùng là từ điển hệ
// thống + mã lỗi. Đối chiếu spec .NET trực tiếp:
// SystemController.GetItemDetailsList chặn OrganizeId trắng
// (FAIL), còn lại SUCCESS vô điều kiện List<SysItemExtendVO>;
// SysConfigDmnService.GetItemDetailsList lọc Sys_Items zt ==
// "1", Type = Code của SysItemsEntity (Code [Required],
// Nullable:False nên type trắng là lệch hợp đồng), Items dựng
// bằng ToList() từ Sys_ItemsDetail lọc zt == "1" && OrganizeId
// thuộc {"*", orgId} nên items luôn là mảng ([] khi nhóm rỗng),
// không bao giờ null/thiếu dù VO khai List<...>?; mục con zt
// luôn "1" (SQL Server bỏ qua khoảng trắng cuối nên '1 ' vẫn
// thật). VO SysItemDetailVO Name/Code string? nên null thật giữ
// nguyên, chỉ chặn thiếu field/sai kiểu. Trùng type không chặn
// (service nhóm theo từng dòng Sys_Items, PK là Id, Code không
// chứng minh duy nhất), trùng code mục con không chặn (mục
// dùng chung "*" + mục riêng org có thể trùng mã).
// OrgServiceController.GetSysFailedCodeMessageMapList chặn
// OrganizeId trắng (FAIL), còn lại SUCCESS vô điều kiện
// List<SysFailedCodeMessageMappEntity> (bảng trống là [] thật);
// service FindAllWithAttr toàn bộ bảng, không lọc zt/OrganizeId
// nên organizeId không chứng minh bằng org gọi. Entity 7 field
// Id [Key]/OrganizeId/TopOrganizeId/code/msg string, px int?,
// CreateTime DateTime?; Newtonsoft serialize mọi property kể cả
// null nên thiếu field là lệch hợp đồng. Nullability cột chuỗi
// chưa chứng minh nên giữ null thật (tiền lệ vòng
// 21/23/24/25/26/27); mã danh tính type/code mục con và
// id/organizeId/topOrganizeId/code chữ Infinity/NaN chặn như
// vòng trước, tên/msg Infinity giữ nguyên văn. Trước sửa type
// chỉ z.string() (trắng/Infinity qua), items nullable/optional,
// mục con + mã lỗi qua optStr/optNum biến dòng {}/thiếu danh
// tính/sai kiểu thành null lặng rồi qua thành dòng giả 200. Nay
// lệch spec ném BAD_SCHEMA -> route catalogError 502 tiếng Việt
// có dấu; [] rỗng thật và passthrough field lạ giữ nguyên.
const catalogReqCodeStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'Mã danh mục không được để trắng')
  .refine((v) => !/^[+-]?(Infinity|NaN)$/i.test(v.trim()), 'Mã danh mục không hợp lệ');

/** Mục con từ điển — SysItemDetailVO {Name?, Code?, zt}. */
export const SysItemDetailSchema = rejectCatalogSecretKeys(
  z.object({
    name: refNullableStr,
    code: refCodeStr,
    zt: catalogZt1Str,
  }).passthrough(),
);
export type SysItemDetail = z.infer<typeof SysItemDetailSchema>;

/**
 * Từ điển hệ thống — GetItemDetailsList, 72 dòng nhóm theo `type`
 * (vd `OrganizeType`, `XT_YP_TSSX`). `items` luôn là mảng mục con
 * {name, code, zt} do service ToList() (nhóm rỗng → []).
 */
export const SysItemSchema = rejectCatalogSecretKeys(
  z.object({
    type: catalogReqCodeStr,
    // Mảng items thưa có lỗ là payload lệch spec (mẫu tầng mảng
    // vòng 26/27); trùng code mục con không xét (xem trên).
    items: catalogRowsSchema(
      SysItemDetailSchema,
      () => null,
      'máy chủ trả danh sách mục từ điển không hợp lệ',
    ),
  }).passthrough(),
);
export type SysItem = z.infer<typeof SysItemSchema>;

// Tầng mảng SysItem chỉ chốt mảng thưa: trùng type không chặn
// vì Code của Sys_Items không chứng minh duy nhất (PK là Id).
export const SysItemRowsSchema = catalogRowsSchema(
  SysItemSchema,
  () => null,
  'máy chủ trả danh sách từ điển hệ thống không hợp lệ',
);

/**
 * Mã lỗi — GetSysFailedCodeMessageMapList, 0 dòng (bảng đang trống).
 * Field đúng SysFailedCodeMessageMappEntity: thông báo là `msg`,
 * KHÔNG có `message` (dot-1308).
 */
export const FailedCodeMessageSchema = rejectCatalogSecretKeys(
  z.object({
    id: refCodeStr,
    organizeId: refCodeStr,
    topOrganizeId: refCodeStr,
    code: refCodeStr,
    msg: refNullableStr,
    px: refInt32.nullable(),
    createTime: catalogAuditDateTime.nullable(),
  }).passthrough(),
);
export type FailedCodeMessage = z.infer<typeof FailedCodeMessageSchema>;

// id là khóa chính [Key] nên trùng id ở tầng mảng là payload
// lệch spec; so trùng không phân biệt hoa/thường + bỏ khoảng
// trắng cuối theo so sánh SQL Server, id null không xét.
export const FailedCodeMessageRowsSchema = catalogRowsSchema(
  FailedCodeMessageSchema,
  (row) =>
    row.id === null ? null : row.id.replace(/ +$/, '').toLowerCase(),
  'máy chủ trả danh sách mã lỗi không hợp lệ',
);

/* ---- Envelope + lọc org ---- */

/**
 * Envelope gửi BaseAPI cho endpoint danh mục — đúng body probe đã verify:
 * `{AppId:"His.NextJS", Timestamp ISO8601, OrganizeId?, Data?}`.
 * `OrganizeId` chỉ kèm khi endpoint yêu cầu (dan-toc/quoc-tich/tra-tien-mat
 * probe KHÔNG gửi OrganizeId vì action không nhận request).
 */
// dot-3385 (vòng7 slice4): khóa envelope dự trữ — client không được
// chèn identitySig/identityNonce/Token/OrganizeId (kể cả biến thể
// hoa-thường, .NET bind không phân biệt hoa-thường) vào Data gửi
// upstream, tránh trùng khóa với envelope cấp ngoài hoặc bind vào
// DTO đích có field cùng tên. KHÔNG ký identitySig cho BaseAPI:
// backend BaseAPI/Manage không có IdentitySigVerifier (chỉ HOSP.API
// 5333 verify HMAC v2 miền base.api) nên chữ ký ở đây không được
// kiểm, chỉ phát tán nonce/sig qua upstream/log và nếu envelope bị
// chuyển tiếp tới HOSP.API sẽ bị từ chối IDENTITY_SIG_INVALID;
// việc ký thuộc đường HOSP.API (base-api.ts), không thuộc envelope này.
// Vòng 24 S5: helper dùng chung lib/envelope-strip cắt mọi cấp
// lồng/mảng + __proto__ (trước chỉ cấp ngoài, khóa lồng lọt).

export function catalogEnvelope(organizeId?: string | null, data?: unknown) {
  const body: Record<string, unknown> = {
    AppId: BFF_APP_ID,
    Timestamp: formatDotNetTimestamp(),
  };
  const org = organizeId?.trim();
  if (org) body['OrganizeId'] = org;
  if (data !== undefined) body['Data'] = stripEnvelopeKeys(data);
  return body;
}

/**
 * OrganizeId gửi upstream = org của user trong session (topOrganizeId).
 * dot-3348 (parity B): organizeId trắng ''/' ' không được che
 * topOrganizeId thật ('' không nullish nên `??` cũ trả '' ->
 * fetchCatalog ném NO_ORGANIZE giả / gửi org đệm khoảng trắng lên
 * vendor). Trim 2 phía, trắng coi như thiếu.
 */
export function resolveOrganizeId(operator: OperatorModel): string {
  return operator.organizeId?.trim() || operator.topOrganizeId?.trim() || '';
}

type OrgRow = Record<string, unknown>;

/**
 * Lọc danh mục theo org của user. GetsysDepartList trả toàn bộ khoa mọi org
 * (service bỏ qua OrganizeId) nên BFF phải tự lọc: giữ dòng có `organizeId`
 * hoặc `topOrganizeId` trùng org user (so sánh không phân biệt hoa/thường).
 * Dòng không có cả hai cột thì giữ lại (không đủ thông tin để loại).
 */
export function filterByOrg<T extends OrgRow>(rows: T[], organizeId: string): T[] {
  // Vòng 70 S4: rows sai shape/mảng thưa và organizeId không
  // phải chuỗi từng lọc giả — ném rõ; org rỗng và [] thật giữ.
  if (!Array.isArray(rows)) {
    throw new TypeError('Danh sách danh mục phải là mảng');
  }
  for (let i = 0; i < rows.length; i += 1) {
    if (!(i in rows)) {
      throw new TypeError('Danh sách danh mục chứa lỗ');
    }
  }
  if (typeof organizeId !== 'string') {
    throw new TypeError('Mã cơ sở phải là chuỗi');
  }
  // Vòng 75 S4: org muốn lọc và org của dòng đều trim; khóa
  // org nhận diện theo chuẩn hóa vòng 74 (OrganizeId/
  // organize_id) thay exact camel — dòng cơ sở khác viết
  // Pascal từng bị giữ vì "không đủ thông tin", dòng đúng cơ
  // sở đệm trắng/viết biến thể bị lọc thành rỗng giả. Hai
  // biến thể của cùng một trường lệch giá trị là payload mơ
  // hồ nên ném rõ; organizeId/topOrganizeId khác nhau vẫn là
  // thật (cơ sở con/cơ sở gốc), dòng không có cả hai cột và
  // org rỗng/toàn trắng giữ nguyên hợp đồng cũ.
  const want = organizeId.trim().toLowerCase();
  if (!want) return rows;
  return rows.filter((r) => {
    const byField = new Map<string, Set<string>>();
    for (const [key, value] of Object.entries(r)) {
      // Vòng 76 S4: dạng gấp đầy đủ — dòng órganizeId/
      // organize1d của cơ sở khác từng bị giữ vì không đủ
      // thông tin theo chuẩn hóa vòng 74.
      const field = foldSecretKey(normalizeScanKey(key));
      if (field !== 'organizeid' && field !== 'toporganizeid') continue;
      if (value === null || value === undefined) continue;
      if (typeof value !== 'string') {
        throw new TypeError('Mã cơ sở của dòng danh mục phải là chuỗi');
      }
      const org = value.trim().toLowerCase();
      if (!org) continue;
      const seen = byField.get(field) ?? new Set<string>();
      seen.add(org);
      byField.set(field, seen);
    }
    const orgs: string[] = [];
    for (const seen of byField.values()) {
      if (seen.size > 1) {
        throw new TypeError('Dòng danh mục chứa mã cơ sở trùng lệch giá trị');
      }
      orgs.push(...seen);
    }
    if (orgs.length === 0) return true;
    return orgs.includes(want);
  });
}

/* ---- Gọi BaseAPI kèm Bearer token user thật ---- */

export interface CatalogCall {
  /** Đường dẫn BaseAPI, vd `api/organize/GetsysDepartList`. */
  path: string;
  /** Tên endpoint ghi vào `source.endpoint`, vd `GetsysDepartList`. */
  name: string;
  /** Có gửi OrganizeId top-level không (endpoint yêu cầu). */
  withOrganizeId: boolean;
}

/**
 * Gọi 1 endpoint danh mục bằng JWT theo user thật. Trả mảng dòng.
 * KHÔNG bao giờ trả token ra ngoài, KHÔNG log token (ApiClient đã redact).
 * Ném ApiError khi upstream lỗi — route map thành `{ok:false, kind}`.
 *
 * dot-2282 (verify274 partial-fix234, đóng residual nullable→[],
 * mẫu web-emr dot-2264): cả 13 endpoint qua đây đều trả SUCCESS vô
 * điều kiện với Data = List<...> service, KHÔNG nhánh Data=null nào
 * (khác menu SystemController.cs:52,72 `list != null ? Adapt : null`
 * — null ở menu là rỗng thật, giữ BaseApiMenuRowsSchema):
 * - OrgServiceController.cs:59,65-66 GetsysStaffDutyList,
 *   cs:75,81-82 GetsysDepartList, cs:91,97-98 GetsysPatiAreaList,
 *   cs:107,113-114 GetsysMajorClassList, cs:123,129-130
 *   GetStaffByDutyCode, cs:139,145-146 GetsysPatientNatureList,
 *   cs:155,161-162 GetsysWardDeptRelation, cs:171,177-178
 *   GetSysFailedCodeMessageMapList (FAIL riêng khi thiếu
 *   OrganizeId, không phải SUCCESS+null).
 * - SystemController.cs:99,105-106 GetItemDetailsList (FAIL riêng
 *   khi thiếu OrganizeId), cs:115,117-118 GetsysNationalityList,
 *   cs:126,128-129 GetsysNationList, cs:137,139-140
 *   GetSysForCashPayList, cs:148,150-151 GetRegAppList.
 * Service luôn List từ query SqlSugar/LINQ, rỗng thật là []:
 * GetByWhereWithAttr (SysUserStaffDutyDmnService.cs:18-26,
 * SysWardDmnService.cs:17-20 GetbqList, SysChargeCategoryDmnService
 * .cs:14-17, SysPatBasicInfoAppDmnService.cs:12-15,
 * SysForCashPayDmnService.cs:15-17), FindAllWithAttr
 * (SysDepartmentDmnService.cs:22-24, SysFailedCodeMessageMapp
 * DmnService.cs:14-22 — nhánh orgId trống không tới được vì
 * controller đã chặn), GetListBySqlQuery (SysNationDmnService
 * .cs:14-18, SysNationalityDmnService.cs:14-18,
 * SysUserStaffDutyDmnService.cs:36,51-55 GetStaffByDutyCode,
 * SysWardDmnService.cs:29,44-48 GetWardbyDept), LINQ ToList+Adapt
 * (SysConfigDmnService.cs:256-274 GetItemDetailsList,
 * AppManageDmnService.cs:29-32 GetRegAppList); repository
 * SugarRepository.cs:466-468/497-499 ToListAsync, cs:571-578
 * SqlQueryAsync. Trước đây nullable + fallback rỗng biến Data=null
 * kèm SUCCESS (lệch spec) thành danh mục rỗng giả thành công. Nay
 * mảng bắt buộc: null/thiếu/rác → ApiClient BAD_SCHEMA, route
 * /api/danh-muc + /api/applications trả 502 tường minh qua
 * catalogError; [] thật giữ nguyên. Không siết tầng field trong
 * vòng dot-2282 (DepartSchema siết riêng ở dot-2315; các họ
 * còn lại siết field-level vòng 21–28, SysItem items luôn mảng
 * từ vòng 28 S5).
 */
export async function fetchCatalog<T>(
  operator: OperatorModel,
  call: CatalogCall,
  rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>,
  // Vòng 26 S5b: họ cần chốt tầng mảng (trùng danh tính/mảng
  // thưa, vd CashPayRowsSchema) truyền rowsSchema riêng; họ
  // còn lại giữ baseApiTypedRows(rowSchema) như cũ.
  rowsSchema?: z.ZodType<T[], z.ZodTypeDef, unknown>,
): Promise<T[]> {
  const organizeId = call.withOrganizeId ? resolveOrganizeId(operator) : '';
  if (call.withOrganizeId && !organizeId) {
    throw new ApiError('Phiên đăng nhập thiếu thông tin cơ sở', { code: 'NO_ORGANIZE', status: 401 });
  }
  const token = await getUserToken(operator);
  return baseApi().post(
    `/${call.path.replace(/^\/+/, '')}`,
    catalogEnvelope(call.withOrganizeId ? organizeId : undefined),
    rowsSchema ?? baseApiTypedRows(rowSchema),
    { headers: { Authorization: `Bearer ${token}` } },
  );
}

/* ---- Response chuẩn (hợp đồng với builder B — không đổi shape) ---- */

// Vòng 33 S4: mọi response qua builder dùng chung đều no-store —
// builder không nhận req nên không qua withSessionRefresh; dữ liệu
// danh mục/cơ sở/ứng dụng đã xác thực (và cả 401/502) không được
// cache trung gian/trình duyệt giữ và phát lại sau đăng xuất/đổi
// tài khoản trên máy dùng chung.
const NO_STORE = { 'Cache-Control': 'no-store' };

/** Lấy operator từ session BFF; null khi chưa login/hết hạn. */
export function getCatalogOperator(req: NextRequest): OperatorModel | null {
  return getSession(req.cookies.get(SESSION_COOKIE)?.value);
}

/** Response 401 chuẩn khi chưa login (dùng chung cho mọi route danh mục). */
export function catalogUnauthorized(): NextResponse {
  return NextResponse.json(
    { ok: false, error: 'Phiên đăng nhập không hợp lệ', kind: 'AUTH' },
    { status: 401, headers: NO_STORE },
  );
}

export function catalogOk(
  data: unknown[],
  endpoint: string,
  extra?: Record<string, unknown>,
): NextResponse {
  // Vòng 70 S4: extra spread sau từng ghi đè ok/data/total/
  // source thành tổng/thành công giả, mảng thưa tính lỗ vào
  // total — khóa dự trữ của extra bị bỏ, sai shape ném rõ;
  // []/total 0 thật và extra hợp lệ (note/orgFiltered) giữ.
  if (!Array.isArray(data)) {
    throw new TypeError('Dữ liệu danh mục phải là mảng');
  }
  for (let i = 0; i < data.length; i += 1) {
    if (!(i in data)) {
      throw new TypeError('Dữ liệu danh mục chứa lỗ');
    }
  }
  // Vòng 71 S7 sửa build: lọc khóa dự trữ bằng Reflect.ownKeys
  // + Object.fromEntries thay destructure _ok/_data/_total/
  // _source (biến thừa bị lint no-unused-vars, rule gốc không
  // có ignore pattern cho rest-sibling). fromEntries định nghĩa
  // thuộc tính riêng nên __proto__ trong extra không đổi
  // prototype, khóa symbol/không liệt kê giữ đúng như rest cũ
  // (chỉ khóa liệt kê được sao), getter chỉ gọi một lần.
  const extraSource = extra ?? {};
  const rest = Object.fromEntries(
    Reflect.ownKeys(extraSource)
      .filter(
        (key) =>
          // Vòng 75 S4: khóa dự trữ nhận diện theo chuẩn hóa
          // vòng 74 — extra Total/OK/Data/Source/tоtal từng
          // đi kèm tổng/ok thật thành response mơ hồ hai
          // tổng; khóa prototype biến thể cũng bị cắt.
          !(
            typeof key === 'string' &&
            (['ok', 'data', 'total', 'source'].includes(
              // Vòng 76 S4: dạng gấp đầy đủ cắt cả extra
              // tótal/t0tal/d4ta/0k cạnh tổng/ok thật.
              foldSecretKey(normalizeScanKey(key)),
            ) ||
              isUnsafeKey(key))
          ) &&
          Object.prototype.propertyIsEnumerable.call(extraSource, key),
      )
      .map((key) => [
        key,
        (extraSource as Record<string | symbol, unknown>)[key],
      ]),
  );
  return NextResponse.json(
    {
      ok: true,
      data,
      total: data.length,
      source: { endpoint },
      ...rest,
    },
    { headers: NO_STORE },
  );
}

/** Map lỗi upstream/auth thành `{ok:false, error, kind, detail?}`. */
export function catalogError(e: unknown, label: string): NextResponse {
  if (e instanceof ApiError && (e.status === 401 || e.code === 40000 || e.code === 40001)) {
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập không hợp lệ, vui lòng đăng nhập lại', kind: 'AUTH' },
      { status: 401, headers: NO_STORE },
    );
  }
  const detail = friendlyErrorMessage(e, 'Lỗi máy chủ');
  return NextResponse.json(
    { ok: false, error: `Không tải được ${label}`, kind: 'UPSTREAM', detail },
    { status: 502, headers: NO_STORE },
  );
}
