import { createHash } from 'node:crypto';
import { types } from 'node:util';
import { ApiClient } from '@his-next/api-client';
import {
  DrugFormulationUsageSchema,
  DrugUsageRequestSchema,
  DrugUsageSchema,
  formatDotNetTimestamp,
  LoginBOSchema,
  MenuAuthRequestSchema,
  OLPaginationSchema,
  OperatorModelSchema,
  QueryParamsBaseSchema,
  SysDepartmentSchema,
  SysOrgVoSchema,
  SysUserVOSchema,
  SysUserVSchema,
} from '@his-next/shared-types';
import { z } from 'zod';
import { baseApiAppId, baseApiUrl } from './env';
import { getServiceToken } from './user-token';
import { stripEnvelopeKeys } from './envelope-strip';

/**
 * BFF client gọi BaseAPI .NET THẬT (http://127.0.0.1:7001) — portal Base Web.
 * Sao theo mẫu web-sample (Phase 0) + web-mrqc (P1), đổi AppId mặc định sang
 * BASE.BASE (verify trong Newtouch.HIS.Base.Web/appsettings.json: BusinessConfig.AppId =
 * "BASE.BASE" — AppId này là danh tính của chính Base Web .NET 5238).
 *
 * RANH GIỚI AUTH — đã verify live (BaseAPI có global AuthorizeFilter,
 * mọi controller mặc định yêu cầu JWT, trừ [AllowAnonymous]):
 *
 *  KHÔNG CẦN JWT (AllowAnonymous) — dùng được ngay:
 *  - POST api/login/CheckPwd {Request<LoginBO>} -> BusResult<SysUserVEntity>
 *  - POST api/system/GetMediUsageList {Request<DrugUsageRequest>} -> BusResult<DrugUsageEntity[]>
 *  - POST api/system/GetDrugFormulationUsageList {Request<string>} -> BusResult<DrugFormulationUsageVO[]>
 *
 *  CẦN JWT (401 "Xác thực token thất bại" khi không có Bearer) — BLOCKED:
 *  - POST api/login/BuildLoginStatusOpr, GetUserInfo
 *  - POST api/organize/OrgList, GetsysDepartList
 *  - POST api/sysuser/GetSysUserPage, api/system/GetMenuList,
 *    api/system/GetRegAppList, api/system/GetAppMenuList
 *  JWT do AuthCenter cấp (GetAppToken, port 8015/8016 — đang SHED) và cần app
 *  đã đăng ký + key (quyết định "internal-client credential source" của user
 *  đang chờ từ 2026-10-27). BFF KHÔNG tự mint JWT (cần AppSecret),
 *  KHÔNG đoán credential. Các hàm JWT-gated dưới đây chỉ dùng để PROBE
 *  trạng thái thật (route /api/connection-status) — không bịa dữ liệu từ lỗi 401.
 *
 *  Wire format (verify live): response bọc
 *  {httpStatus, message, busData:{code,msg,data}, timeOut}; body camelCase;
 *  Timestamp PHẢI là ISO 8601.
 */
// dot-2239 (partial-fix191, đảo lọc lặng dot-2116/2118, mẫu
// dot-2236/2237/2238): spec .NET trực tiếp HIS.BaseAPI —
// GetMenuList BusResult<List<SysModuleVO>> (SystemController.cs:45),
// GetAppMenuList cùng kiểu (cs:61), GetRegAppList
// BusResult<List<AuthAppVO>> (cs:148, service
// AppManageDmnService.cs:29-32 Adapt từ query zt="1", không nhánh
// null), GetMediUsageList List<DrugUsageEntity> (cs:162),
// GetDrugFormulationUsageList List<DrugFormulationUsageVO> (cs:174),
// OrgList List<SysOrgVo> (OrgServiceController.cs:41),
// GetsysDepartList List<SysDepartmentEntity> (cs:75),
// GetSysUserPage rows List<SysUserVO> (SysUserController.cs:28).
// baseApiTypedRows còn phục vụ catalog fetchCatalog (List<...> các
// endpoint OrgService/SystemController cs:41-178 + GetItemDetailsList
// List<SysItemExtendVO> cs:99, Items lồng) và /api/applications
// GetRegAppList. Phần tử luôn là object entity/VO dựng từ query
// service/Adapt, không bao giờ null/số/chuỗi/mảng/bool; field danh
// tính bắt buộc theo rowSchema hiện có (DrugUsage yfId/yfCode/yfmc,
// SysDepartment id, SysUserVO id/topOrganizeId/account, SysItem
// type) còn catalog/SysOrgVo/DrugFormulationUsageVO mọi field
// nullable/optional qua guard cũ nên dòng hợp lệ không trượt. Lọc
// lặng biến payload lệch spec thành danh sách thiếu dòng giả thành
// công. Nay fail-closed: dòng rác ném lỗi để caller hiện lỗi tường
// minh (trang chủ/connection-status allSettled rejected, /api/menu
// 502, route danh mục catalogError). Rỗng thật [] giữ nguyên;
// .nullable() ở caller fetchCatalog null -> [] đã đóng ở dot-2282
// (13 endpoint List SUCCESS vô điều kiện, không nhánh null như
// menu; GetSysUserPage rows đã đóng ở dot-2276 dưới); không siết
// tầng field ngoài rowSchema.
// (dot-2352: record lỏng đã gỡ hẳn khi caller cuối
// GetRegAppList khóa schema typed — xem dưới.)

// dot-2239: riêng menu, CẢ HAI endpoint base-web dùng đều trả
// Data = list != null ? list.Adapt<List<SysModuleVO>>() : null với
// code SUCCESS (SystemController.cs:52 GetMenuList, cs:72
// GetAppMenuList) — service trả null/default khi 0 module hợp lệ /
// vai trò không có module nào (SysConfigDmnService.cs:111,129,159
// overload appId; cs:189,207,237 overload org), tức null là rỗng
// thật theo spec, không phải lỗi. Trước đây null ném vỡ thành lỗi
// giả; nay null -> [], dòng rác vẫn fail. GetRegAppList không có
// nhánh null nên mảng strict typed riêng ở dot-2352 dưới đây.
// dot-2337 (verify329 partial-fix289, mirror web-base-hosp
// dot-2336 / mobile dot-2335): menu còn record lỏng — dòng
// {}/thiếu/trắng/sai kiểu lọt thành "N mục menu" giả ở
// page/connection-status, data rác ở /api/menu (dedupe id).
// Spec .NET trực tiếp cho caller riêng base-web: getMenuList
// -> GetMenuList + getAppMenuList -> GetAppMenuList, cả hai
// ValidLimit:true; SystemController.cs:43-52,61-72 SUCCESS
// Data=list!=null?Adapt<List<SysModuleVO>>:null;
// SysConfigDmnService.cs:180-245 (overload org; overload appId
// cs:~98-172 cùng mẫu) trả default/null khi 0 module/
// roleIdList null/vai trò không có module -> Data=null genuine
// empty giữ nullable->[], validLimit lọc zt=="1" nhưng zt='0'
// vẫn hợp lệ theo cột, không siết enum. SysModuleVO 13 field
// string? (px int?); SysModuleEntity Id PK + Name [Required]
// Nullable:False, IEntity zt [Required] Nullable:False ->
// id/name/zt reqStr. OrganizeId [Required] ở IEntity nhưng cột
// DB YES nullable, service query OrganizeId==null (dùng
// chung), VO comment null=dùng chung, probe read-only
// Sys_Module 58 dòng (kế thừa dot-2336): Id/Name/zt null/trắng
// 0/58, OrganizeId null 45 + trắng 1, ParentId/EnName/Code/
// AppId/Icon/UrlAddress/Description/px null nhiều, Target cột
// YES -> field còn lại strictNullable (null/thiếu/trắng giữ,
// sai kiểu fail), px Int32 nullable. [] rỗng thật giữ nguyên,
// đường 401 JWT-gated không đổi (getAppMenuList không header
// auth như cũ); consumer chỉ dùng .length (allSettled) +
// dedupe id (/api/menu catch 502) nên reject hiện lỗi tường
// minh, không vỡ trang.
// Vòng 64 S4: họ secret non-null còn lỏng sau vòng 62/63 —
// vòng 62 chỉ chốt đúng bốn khóa userPassword/UserPassword/
// userSecretkey/UserSecretkey ở dòng GetSysUserPage, vòng 63
// chỉ chốt khóa secret cấp ngoài của BuildLoginStatusOpr; các
// họ rows dưới đây đều passthrough nên khóa secret biến thể
// hoa-thường/gạch dưới/gạch nối (password/secretKey/token/
// access_token/refreshToken/appSecret/client_secret...), kể cả
// lồng trong trường lạ, vẫn lọt nguyên văn vào object BFF.
// Spec .NET đã đối chiếu ở vòng 40/61/62/63: VO/entity của các
// họ này không có trường mật khẩu/secret/token, riêng
// GetSysUserPage projection gán null tường minh và
// BuildLoginStatusOpr không gán token/access_token, .NET bind
// không phân biệt hoa-thường nên mọi biến thể là một trường.
// Nay chốt dùng chung: khóa secret chỉ null/thiếu mới là thật,
// non-null kể cả chuỗi rỗng/0/false fail tường minh thay giữ
// nguyên văn hay giả rỗng; [] rỗng thật, 0/null thật và trường
// lạ không phải secret giữ nguyên.
// Vòng 66 S4: ba khóa còn sót apiKey/authorization/cookie (users.ts
// đã coi nhạy cảm từ vòng 52) chưa có trong tập này nên biến thể
// API_KEY/x-api-key/Authorization/Set-Cookie non-null, kể cả lồng
// trong trường lạ, vẫn lọt passthrough; VO/entity các họ dòng này
// không có ba trường đó nên thêm apikey/xapikey/authorization/
// cookie/setcookie cùng chốt fail-closed như trên.
// Vòng 68 S4: exact-match còn sót biến thể hậu tố (accessKey
// chưa có trong tập này, authToken/newPassword/passwordHash/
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
  // Vòng 94 S4: đồng bộ tập exact với base-api/manage-api
  // (accessKey trước đã bị substring 'accesskey' chặn).
  'accesskey',
  'apikey',
  'xapikey',
  'authorization',
  'cookie',
  'setcookie',
  'sessionid',
]);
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
// Vòng 94 S4 (đồng bộ chốt vòng 93 của năm client typed còn
// lại, file này bị bỏ sót): tóc sau ZWJ của gốc Modifier_Base
// không phải người (tay/chân/tai/trẻ em/em bé/người già),
// keycap thiếu VS16, dấu tổ hợp Latin trùng trong cùng cụm và
// ZWJ trước đầu lâu/cầu vồng/dấu chuyển giới ngoài cờ cướp
// biển/cầu vồng/chuyển giới đều là dãy hỏng; tóc người/đàn
// ông/đàn bà kể cả modifier, keycap đủ VS16, dấu chồng khác
// nhau (tiếng Việt NFD) và ba cờ trên giữ nguyên.
// Vòng 96 S4 (đồng bộ chốt vòng 95 của năm client typed còn
// lại, file này bị bỏ sót): thành phần emoji trình bày chữ
// (Emoji_Presentation=false) kề ZWJ thiếu VS16 và VS15 trình
// bày chữ kề ZWJ là dãy hỏng hai glyph; dãy chuẩn đủ VS16,
// gốc kèm modifier thay VS16 và ký hiệu chữ đứng một mình
// giữ nguyên.
function hasBrokenGrapheme(text: string): boolean {
  const chars = [...text];
  // Dấu đã thấy trong cụm grapheme hiện tại để chốt dấu Latin
  // trùng; ký tự không phải dấu mở cụm mới.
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
      // Gốc tóc chỉ là người/đàn ông/đàn bà (modifier màu da
      // tùy chọn trước ZWJ); tay/chân/tai/trẻ em/em bé/người
      // già cũng là Modifier_Base nhưng không có dãy tóc thật.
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
      // Đầu lâu sau ZWJ chỉ thuộc cờ cướp biển (cờ đen), cầu
      // vồng/dấu chuyển giới sau ZWJ chỉ thuộc cờ cầu vồng/
      // chuyển giới (cờ trắng + VS16); gốc khác là vô hình
      // thừa giữa hai glyph.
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
      // Vòng 96 S4 (đồng bộ vòng 95): thành phần emoji trình
      // bày chữ (Emoji_Presentation=false: tim/đầu lâu/dấu
      // chuyển giới/tuyết/sương/xích/mũi tên/mắt/bong bóng/
      // y tế/cân/máy bay/giới tính/cử tạ/bóng/golf/thám tử)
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
        // Keycap chuẩn bắt buộc VS16 giữa gốc số/#/* và
        // U+20E3; thiếu VS16 không phải dãy keycap emoji.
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
        // Cùng một dấu tổ hợp Latin hai lần trong một cụm
        // chồng hai lớp một dấu, nhìn như một dấu mà khác
        // chuỗi thật; dấu chồng khác nhau (tiếng Việt NFD)
        // và dấu ngoài khối Latin giữ nguyên.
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
function rejectSecretKeys<T>(schema: z.ZodType<T, z.ZodTypeDef, unknown>) {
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
const menuReqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'Trường danh mục bắt buộc không được để trắng');
const menuStrictNullableStr = z.string().nullable().optional();
export const SysModuleRowSchema = rejectSecretKeys(
  z.object({
    id: menuReqStr,
    organizeId: menuStrictNullableStr,
    parentId: menuStrictNullableStr,
    name: menuReqStr,
    enName: menuStrictNullableStr,
    code: menuStrictNullableStr,
    appId: menuStrictNullableStr,
    icon: menuStrictNullableStr,
    urlAddress: menuStrictNullableStr,
    target: menuStrictNullableStr,
    px: z.number().int().min(-2147483648).max(2147483647).nullable().optional(),
    description: menuStrictNullableStr,
    zt: menuReqStr,
  }).passthrough(),
);
// Vòng 63 S4: trùng id menu chưa chặn — tổng menu giả ở trang
// chủ/connection-status (caller chỉ đọc .length) rồi /api/menu
// mới dedupe lặng. Spec trực tiếp SysConfigDmnService
// .GetMenuList overload tổ chức nhánh vai trò:
// list = query lọc theo roleIdList phiên rồi
// list.AddRange(dbModules) theo vai trò DB của userId, hai tập
// chồng nhau nên trùng id GIỐNG HỆT là thật, không được fail
// oan; nhưng Sys_Module Id là khóa chính nên trùng id khác nội
// dung (kể cả id chỉ khác hoa-thường/khoảng trắng bao theo so
// sánh SQL Server) là payload mơ hồ/lệch spec. Nay giống hệt
// gộp còn một (mẫu cây lựa chọn vòng 50), khác nội dung fail,
// mảng thưa có lỗ fail tường minh; null rỗng thật -> [],
// []/px 0/null thật và passthrough trường lạ giữ nguyên.
function canonicalMenuRow(row: Record<string, unknown>): string {
  const sortValue = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(sortValue);
    if (v && typeof v === 'object') {
      return Object.fromEntries(
        Object.entries(v as Record<string, unknown>)
          .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
          .map(([k, val]) => [k, sortValue(val)]),
      );
    }
    return v;
  };
  return JSON.stringify(sortValue(row));
}
export const BaseApiMenuRowsSchema = z
  .unknown()
  .superRefine((value, ctx) => {
    scanUnsafeData(value, ctx);
    if (!Array.isArray(value)) return;
    for (let i = 0; i < value.length; i += 1) {
      if (!(i in value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'máy chủ trả danh sách menu không hợp lệ',
        });
        return;
      }
    }
  })
  .pipe(
    z
      .array(SysModuleRowSchema)
      .nullable()
      .transform((rows) => rows ?? []),
  )
  .transform((rows, ctx) => {
    const byId = new Map<string, string>();
    const deduped: typeof rows = [];
    for (const row of rows) {
      const key = row.id.trim().toLowerCase();
      const canonical = canonicalMenuRow(row);
      const prev = byId.get(key);
      if (prev !== undefined) {
        if (prev !== canonical) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'máy chủ trả danh sách menu không hợp lệ',
          });
          return z.NEVER;
        }
        continue;
      }
      byId.set(key, canonical);
      deduped.push(row);
    }
    return deduped;
  });

// dot-2352 (verify344 partial-fix304, mirror web-or dot-2348 /
// web-herp dot-2350 / web-base-hosp dot-2351): GetRegAppList còn
// HAI đường lỏng cùng endpoint ở portal này — svc getRegAppList
// (consumer trang chủ allSettled + /api/connection-status chỉ
// đọc .length) và catalog GET /api/applications (object-rỗng
// passthrough rồi normalizeRegApp) nên dòng {}/thiếu danh
// tính/sai kiểu thành "N ứng dụng"/dòng rỗng giả. Spec trực
// tiếp: SystemController.cs GetRegAppListAsync cs:147-152
// SUCCESS vô điều kiện Data=data; AppManageDmnService
// .GetRegAppList cs:29-33 GetByWhere(zt='1')
// Adapt<List<AuthAppVO>> -> rỗng thật [], Data=null KHÔNG
// genuine empty (khác menu dot-2337). AuthAppVO 6 field:
// AuthId/AppId/AppName/Domain string? Nullable:False, Host
// string? Nullable:True, AuthType int? Nullable:True;
// SysAuthAppEntity AuthId PK, AppId/AppName/Domain [Required]
// string non-nullable, Host string, AuthType int?. Probe
// SELECT read-only kế thừa dot-2348/2350/2351 dbo.Sys_Auth_App
// 16 dòng, 12 zt='1': cột NOT NULL AuthId/AppId/AppName/Domain,
// Host/AuthType YES nullable; zt='1' AuthId/AppId/AppName
// null/trắng 0/12 nhưng Domain trắng 8/12 + Host trắng 12/12,
// AuthType null 0/12 giá trị 1..2 -> authId/appId/appName
// reqStr non-blank, domain string bắt buộc có mặt (trắng hợp
// lệ thật), host strictNullable, authType Int32 nullable
// (không siết enum 1/2, cột int legacy), passthrough.
const regAppReqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'Trường ứng dụng bắt buộc không được để trắng');
// Vòng 18 S1: authId/appId dạng chữ Infinity/NaN từng qua reqStr
// rồi normalizeRegApp (pickId dot-2067) biến thành mã trống, dòng
// ứng dụng mất danh tính vẫn tính vào tổng. Mã danh tính lệch spec
// phải fail ngay tại schema; tên ứng dụng Infinity vẫn giữ nguyên
// văn như tên thật.
const regAppIdStr = regAppReqStr.refine(
  (v) => !/^[+-]?(Infinity|NaN)$/.test(v.trim()),
  'Mã ứng dụng không hợp lệ',
);
export const AuthAppRowSchema = rejectSecretKeys(
  z.object({
    authId: regAppIdStr,
    appId: regAppIdStr,
    appName: regAppReqStr,
    domain: z.string(),
    host: z.string().nullable().optional(),
    authType: z.number().int().min(-2147483648).max(2147483647).nullable().optional(),
  }).passthrough(),
);
// Vòng 18 S1: AuthId là khóa chính Sys_Auth_App nên trùng authId
// (kể cả khác khoảng trắng bao) là payload lệch spec, không được
// thành số ứng dụng giả ở trang chủ/connection-status. [] thật và
// authType 0/null thật giữ nguyên; đường catalog từng dòng vẫn qua
// AuthAppRowSchema và phía client chốt trùng ở regAppRowsState.
// Vòng 19 S1: chốt thêm trùng appId tại BFF như phía client —
// appId là khóa chọn chi tiết ứng dụng, trùng appId (kể cả khác
// khoảng trắng bao) từng qua đường svc thành tổng ứng dụng giả rồi
// mới bị client chặn thành lỗi khó hiểu nguồn.
// Vòng 34 S4: họ catalog qua fetchCatalog còn lỏng duy nhất là
// ứng dụng hệ thống (residual vòng 32/33 S4) — route
// GET /api/applications chỉ truyền AuthAppRowSchema nên trùng
// authId (khóa chính Sys_Auth_App [SugarColumn(IsPrimaryKey =
// true)])/appId (tra cứu GetFirstOrDefault theo AppId ở
// GetAppInfo/GetAppFriend) qua thành tổng ứng dụng giả 200 rồi
// mới bị client regAppRowsState chặn. Nay route nối chính
// schema mảng này qua fetchCatalog, đồng bộ đường svc; so trùng
// bỏ khoảng trắng bao + không phân biệt hoa/thường theo so sánh
// SQL Server (tiền lệ khóa chuỗi catalog vòng 28/29 S4), mảng
// thưa có lỗ chốt tường minh như các họ catalog vòng 26–32.
// Lệch spec ném BAD_SCHEMA -> route catalogError 502 tiếng Việt
// có dấu; [] rỗng thật, authType 0/null/biên int32, domain/host
// trắng thật và passthrough field lạ giữ nguyên.
export const BaseApiRegAppRowsSchema = z
  .unknown()
  .superRefine((value, ctx) => {
    scanUnsafeData(value, ctx);
    if (!Array.isArray(value)) return;
    for (let i = 0; i < value.length; i += 1) {
      if (!(i in value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'máy chủ trả danh sách ứng dụng không hợp lệ',
        });
        return;
      }
    }
  })
  .pipe(z.array(AuthAppRowSchema))
  .transform((rows, ctx) => {
    const seenAuthIds = new Set<string>();
    const seenAppIds = new Set<string>();
    for (const row of rows) {
      const authId = row.authId.trim().toLowerCase();
      const appId = row.appId.trim().toLowerCase();
      if (seenAuthIds.has(authId) || seenAppIds.has(appId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'máy chủ trả danh sách ứng dụng không hợp lệ',
        });
        return z.NEVER;
      }
      seenAuthIds.add(authId);
      seenAppIds.add(appId);
    }
    return rows;
  });

export function baseApiTypedRows<T>(rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>) {
  return z.array(rowSchema);
}
// Vòng 40 S2 (DrugUsage): schema dùng chung còn guard nuốt rác
// (py/yplx/zt/audit sai kiểu -> null, px rác -> null, số thành
// chuỗi) và yfId/yfCode/yfmc nhận trắng, trùng khóa lọt thành
// danh sách cách dùng giả ở trang chủ + /api/drug-usage. Spec gốc
// đối chiếu trực tiếp: SystemController.GetMediUsageList
// (HIS.BaseAPI cs:162-165) trả SUCCESS vô điều kiện
// List<DrugUsageEntity>; SysMedicineService.DrugUsageDic lọc
// zt == "1" (cs:79) nên zt khác "1" là lệch spec của endpoint
// này. DrugUsageEntity (Center Entity/Dictionary): yfId khóa
// chính string, yfCode/yfmc/yplx string, py string?, px int?;
// ISysEntity: CreateTime/CreatorCode/zt [Required]
// Nullable:False, LastModifyTime DateTime?,
// LastModifierCode string?. Nay kiểm từng trường tại cổng này
// (không sửa schema dùng chung của 11 cổng): danh tính/tên/loại/
// audit bắt buộc chuỗi không trắng (yfId/yfCode thêm chặn chữ
// Infinity/NaN như mã ứng dụng vòng 18), py/audit sửa cuối
// strictNullable (null/thiếu/trắng thật giữ, sai kiểu fail),
// px int32 nullable (0/âm/null thật giữ, lẻ/chuỗi/Infinity
// fail), zt phải "1" đúng lọc gốc, passthrough trường lạ.
// Trùng yfId (khóa chính xt_ypyf) hoặc yfCode (repo gốc chặn
// trùng mã khi ghi, khóa dòng giao diện) kể cả khác khoảng
// trắng bao/hoa-thường theo so sánh SQL Server, và mảng thưa
// có lỗ đều fail-closed -> caller hiện lỗi 502 tường minh thay
// danh sách giả; [] rỗng thật giữ nguyên.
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
const baseApiAuditDateTime = z
  .string()
  .refine(isAuditDateTime, 'Thời gian không phải ngày giờ hợp lệ');
const baseApiNullableAuditDateTime = baseApiAuditDateTime
  .nullable()
  .optional();
const drugUsageReqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'Trường cách dùng thuốc bắt buộc không được để trắng');
const drugUsageIdStr = drugUsageReqStr.refine(
  (v) => !/^[+-]?(Infinity|NaN)$/.test(v.trim()),
  'Mã cách dùng thuốc không hợp lệ',
);
const drugUsageStrictNullableStr = z.string().nullable().optional();
export const DrugUsageRowSchema = rejectSecretKeys(
  DrugUsageSchema.extend({
  yfId: drugUsageIdStr,
  yfCode: drugUsageIdStr,
  yfmc: drugUsageReqStr,
  py: drugUsageStrictNullableStr,
  px: z.number().int().min(-2147483648).max(2147483647).nullable().optional(),
  yplx: drugUsageReqStr,
  createTime: baseApiAuditDateTime,
  creatorCode: drugUsageReqStr,
  lastModifyTime: baseApiNullableAuditDateTime,
  lastModifierCode: drugUsageStrictNullableStr,
  zt: drugUsageReqStr.refine(
    (v) => v.trim() === '1',
    'Trạng thái cách dùng thuốc không hợp lệ',
  ),
  }).passthrough(),
);
export const DrugUsageRowsSchema = z
  .unknown()
  .superRefine((value, ctx) => {
    scanUnsafeData(value, ctx);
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
  .pipe(z.array(DrugUsageRowSchema))
  .transform((rows, ctx) => {
    const seenIds = new Set<string>();
    const seenCodes = new Set<string>();
    for (const row of rows) {
      const yfId = row.yfId.trim().toLowerCase();
      const yfCode = row.yfCode.trim().toLowerCase();
      if (seenIds.has(yfId) || seenCodes.has(yfCode)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'máy chủ trả danh sách cách dùng thuốc không hợp lệ',
        });
        return z.NEVER;
      }
      seenIds.add(yfId);
      seenCodes.add(yfCode);
    }
    return rows;
  });
// Vòng 61 S4: bốn action còn lại qua schema dùng chung guard
// nuốt rác (CheckPwd, GetDrugFormulationUsageList,
// BuildLoginStatusOpr, OrgList) typed fail-closed cục bộ tại
// cổng này, không sửa schema dùng chung của 11 cổng. Helper
// chung: chuỗi bắt buộc không trắng, mã danh tính thêm chặn
// chữ Infinity/NaN (tiền lệ vòng 18/40), chuỗi nullable chặt
// (null/thiếu/trắng thật giữ, sai kiểu fail thay nuốt null),
// cờ bool .NET + vendor 1/0 (rác khác fail thay thành
// null/false), mảng dòng thưa có lỗ fail tường minh như các họ
// catalog vòng 26–34.
const typedReqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'Trường bắt buộc không được để trắng');
const typedIdStr = typedReqStr.refine(
  (v) => !/^[+-]?(Infinity|NaN)$/.test(v.trim()),
  'Mã danh tính không hợp lệ',
);
const typedStrictNullableStr = z.string().nullable().optional();
const typedBoolFlag = z.preprocess(
  (v) => (v === 1 ? true : v === 0 ? false : v),
  z.boolean().nullable().optional(),
);
function denseTypedRows<T>(
  rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>,
  message: string,
): z.ZodType<T[], z.ZodTypeDef, unknown> {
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
    .pipe(z.array(rowSchema)) as z.ZodType<T[], z.ZodTypeDef, unknown>;
}
// Vòng 61 S4 (DrugFormulationUsage): spec trực tiếp
// SystemController.GetDrugFormulationUsageList SUCCESS vô điều
// kiện List<DrugFormulationUsageVO>; service
// SysMedicineService.GetDrugFormulationUsageList lọc zt="1" từ
// DrugFormulationUsageEntity (xt_yp_jxyfdy) jxCode/yfCode
// [Required] Nullable:False, ISysEntity zt [Required] — VO
// string? chỉ là vỏ Adapt. Trước đây guard nullableStr biến
// số/object/bool thành mã giả/null và dòng {} qua thành liên
// hệ dạng bào chế giả ở trang chủ + /api/drug-formulations.
// Nay jxCode/yfCode mã bắt buộc (yfCode có thể là danh sách mã
// cách dùng ngăn phẩy thật, giữ nguyên văn), zt phải "1" đúng
// lọc gốc, passthrough trường lạ; [] rỗng thật giữ nguyên.
// Không chốt trùng cặp (jxCode,yfCode): khóa chính Id không
// nằm trong VO và chưa có chứng cứ ràng buộc duy nhất của cặp
// trong DB nên không tự bịa khóa.
export const DrugFormulationUsageRowSchema = rejectSecretKeys(
  DrugFormulationUsageSchema.extend({
  jxCode: typedIdStr,
  yfCode: typedIdStr,
  zt: typedReqStr.refine(
    (v) => v.trim() === '1',
    'Trạng thái liên hệ dạng bào chế không hợp lệ',
  ),
  }).passthrough(),
);
export const DrugFormulationUsageRowsSchema = denseTypedRows(
  DrugFormulationUsageRowSchema,
  'máy chủ trả danh sách liên hệ dạng bào chế không hợp lệ',
);
// Vòng 19 S1: trùng organizeId không trống (kể cả khác khoảng
// trắng bao) là payload lệch spec OrgList List<SysOrgVo> — từng
// qua thành số cơ sở giả ở trang chủ/connection-status, đồng bộ
// chốt trùng phía client orgRowsState vòng 18.
// Vòng 61 S4 (OrgList): spec trực tiếp
// OrgServiceController.OrgList SUCCESS List<SysOrgVo>; service
// SysOrgDmnService.GetOrganizeList lọc zt="1", Adapt từ
// SysOrganizeEntity rồi gán tay OrganizeId = Id (khóa chính),
// TopOrganizeId/Name [Required] Nullable:False,
// ParentId/Code/gjjgdm cột nullable. Dòng organizeId
// null/trắng/{} mà vòng 19 giữ là của đường Manage
// SysOrg/GetOrgList (probe dot-124, SysOrgRowsSchema riêng),
// không phải BaseAPI OrgList này — ở đây dòng thiếu danh tính
// là lệch spec, không thành số tổ chức giả. Nay
// organizeId/topOrganizeId mã bắt buộc, name chuỗi bắt buộc,
// parentId/code/gjjgdm strictNullable (null/thiếu/trắng thật
// giữ, sai kiểu fail), zt phải "1" đúng lọc gốc, trùng
// organizeId bỏ khoảng trắng bao + không phân biệt hoa-thường
// theo so sánh SQL Server, mảng thưa fail; [] rỗng thật giữ.
export const SysOrgVoRowSchema = rejectSecretKeys(
  SysOrgVoSchema.extend({
  topOrganizeId: typedIdStr,
  organizeId: typedIdStr,
  code: typedStrictNullableStr,
  name: typedReqStr,
  parentId: typedStrictNullableStr,
  gjjgdm: typedStrictNullableStr,
  zt: typedReqStr.refine(
    (v) => v.trim() === '1',
    'Trạng thái tổ chức không hợp lệ',
  ),
  }).passthrough(),
);
export const SysOrgVoRowsSchema = denseTypedRows(
  SysOrgVoRowSchema,
  'máy chủ trả danh sách cơ sở không hợp lệ',
).transform((rows, ctx) => {
  const seen = new Set<string>();
  for (const row of rows) {
    const organizeId = row.organizeId.trim().toLowerCase();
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
});
// dot-2305 (partial-fix257, đóng residual verify296; mẫu
// web-mrms dot-2300 + web-sett dot-2303 + web-base-hosp dot-2304
// svc .extend() không chạm shared-types): đường svc
// getDepartList gọi CÙNG endpoint GetsysDepartList
// (OrgServiceController.cs:75-82, OrganizeId trắng -> FAIL, còn
// lại SUCCESS vô điều kiện) → SysDepartmentDmnService.GetList
// (cs:22-25) → FindAllWithAttr không lọc zt/OrganizeId (keyword
// bị bỏ qua), Data=List<SysDepartmentEntity> đầy đủ field
// (không subset). Entity SysDepartmentEntity.cs không
// [Required], Id/OrganizeId/TopOrganizeId/Name/Code/zt String
// non-nullable (cs:16,21,26,36,41,86), mzzybz Int32 (cs:51),
// yjbz Boolean (cs:56); ParentId/py/zxks/ybksbm/zlks String
// (cs:31,46,91,96,111) cột DB nullable. Probe read-only
// 2026-12-21 kế thừa dot-2299/2301/2303 (NewtouchHIS_Base.dbo
// .Sys_Department 18/18 dòng, cả 18 zt='1'): cột NOT NULL
// Id/OrganizeId/TopOrganizeId/Name/Code/zt + mzzybz tinyint +
// yjbz bit null/trắng 0/18; ParentId null 18/18, ybksbm null
// 1/18, py/zxks/zlks cột YES nullable nên không siết req dù
// probe 0 null. Trước sửa schema shared-types chỉ id: z.string()
// (trắng lọt), code/name/org/py nullableStr nuốt sai kiểu thành
// null, mzzybz/yjbz guard nullable, zt/ybksbm/zxks/zlks không
// khai (passthrough không validate) — dòng thiếu danh tính vẫn
// qua thành "N khoa" giả ở trang chủ/connection-status (caller
// chỉ dùng .length qua allSettled nên reject hiện lỗi tường
// minh, không vỡ trang; semantics caller giữ nguyên). Nay
// reqStr/reqInt/boolean field NOT NULL đã chứng minh,
// strictNullableStr field cột nullable (null/thiếu/trắng giữ,
// sai kiểu fail); [] rỗng thật giữ nguyên, zt='0' hợp lệ vì
// service không lọc zt. Đường catalog DepartSchema (catalog.ts)
// đã siết field-level cùng spec ở dot-2315.
// dot-2321 (partial-fix273, verify313; đóng residual đường svc
// verify312 để lại, đồng bộ catalog DepartSchema dot-2315 cùng
// portal, mẫu web-base-hosp dot-2320): đối chiếu lại trực tiếp
// .NET — controller OrgServiceController.cs:74-83 OrganizeId
// trắng -> FAIL, còn lại SUCCESS vô điều kiện
// Data=List<SysDepartmentEntity> đầy đủ 20 field;
// SysDepartmentDmnService.cs:22-25 FindAllWithAttr không lọc
// zt/OrganizeId. Entity Center SysDepartmentEntity.cs:
// CreatorCode String non-nullable (cs:61), CreateTime DateTime
// non-nullable (cs:66) — hai field dot-2305 chưa khai nên
// passthrough không validate, dòng thiếu/trắng vẫn qua thành
// số khoa giả; LastModifyTime DateTime? (cs:71),
// LastModifierCode String (cs:76), px Int32? (cs:81), iscz
// String (cs:101), ybksbm2 String (cs:106) cũng chưa khai.
// Probe Sys_Department 18 dòng (kế thừa dot-2315..2320):
// CreatorCode/CreateTime cột NOT NULL null/trắng 0/18; cột YES
// nullable px/iscz/ybksbm2 null 18/18,
// LastModifyTime/LastModifierCode null 7/18. Nay
// creatorCode/createTime deptReqStr (thiếu/null/trắng/sai kiểu
// fail-closed), lastModifyTime/lastModifierCode/iscz/ybksbm2
// deptStrictNullableStr + px deptNullableInt (null/thiếu/trắng
// giữ, sai kiểu fail) — khai đủ 20/20 field entity; [] rỗng
// thật, zt='0', nullable null giữ nguyên, caller
// allSettled/.length semantics không đổi.
const deptReqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'Trường khoa bắt buộc không được để trắng');
const deptReqInt = z.number().int().min(-2147483648).max(2147483647);
const deptStrictNullableStr = z.string().nullable().optional();
const deptNullableInt = deptReqInt.nullable().optional();
// Vòng 62 S4: GetsysDepartList FindAllWithAttr không join,
// SysDepartmentEntity Id là khóa chính nên trùng id (kể cả khác
// khoảng trắng bao/hoa-thường theo so sánh SQL Server) là lệch
// spec, không thành tổng khoa giả ở trang chủ/connection-status;
// mảng thưa có lỗ fail tường minh như các họ catalog. [] rỗng
// thật, px/mzzybz 0 thật và nullable null giữ nguyên.
export const SysDepartmentRowsSchema = denseTypedRows(
  rejectSecretKeys(SysDepartmentSchema.extend({
    id: deptReqStr,
    code: deptReqStr,
    name: deptReqStr,
    organizeId: deptReqStr,
    topOrganizeId: deptReqStr,
    zt: deptReqStr,
    mzzybz: deptReqInt,
    yjbz: z.boolean(),
    creatorCode: deptReqStr,
    createTime: baseApiAuditDateTime,
    parentId: deptStrictNullableStr,
    py: deptStrictNullableStr,
    ybksbm: deptStrictNullableStr,
    zxks: deptStrictNullableStr,
    zlks: deptStrictNullableStr,
    lastModifyTime: baseApiNullableAuditDateTime,
    lastModifierCode: deptStrictNullableStr,
    iscz: deptStrictNullableStr,
    ybksbm2: deptStrictNullableStr,
    px: deptNullableInt,
  })),
  'máy chủ trả danh sách khoa không hợp lệ',
).transform((rows, ctx) => {
  const seen = new Set<string>();
  for (const row of rows) {
    const id = row.id.trim().toLowerCase();
    if (seen.has(id)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'máy chủ trả danh sách khoa không hợp lệ',
      });
      return z.NEVER;
    }
    seen.add(id);
  }
  return rows;
});
// dot-2276 (verify268 partial-fix228, đóng residual đường svc
// GetSysUserPage còn sót sau dot-2254 ở lib/users.ts; mẫu web-or
// dot-2261): SysUserController.GetPagintionUserListAsync
// (Newtouch.HIS.SSO/HIS.BaseAPI/Controllers/
// SysUserController.cs:28-31) trả SUCCESS vô điều kiện
// BusResult<PageResponseRow<List<SysUserVO>>>; service
// SysUserDmnService.GetPagintionUserList (Newtouch.HIS.Center/
// NewtouchHIS.Base.DomainService/SysUser/
// SysUserDmnService.cs:24,56-78) dựng từng phần tử
// `new SysUserVO` qua GetJoinOrderbyPageList
// (BaseDmnService.cs:276-285: rows=ToPageListAsync(
// PageIndexOffset(offset,limit),limit,totalNumber),
// total=totalNumber; PageIndexOffset cs:367-374:
// offset>0&&limit>0 -> offset/limit+1 chia nguyên, còn lại 1)
// nên rows luôn mảng đúng slice (rỗng thật []+total 0, trang vượt
// cuối []+total>0), không bao giờ null/thiếu — kể cả rows=null kèm
// total=0 mà .nullable().optional() cũ cho qua thành "0 người
// dùng" giả ở trang chủ/connection-status. Danh tính
// Account/Id/TopOrganizeId từ bảng chính a=SysUserVEntity
// (cs:60-62), [Required] string (Newtouch.HIS.Center/
// NewtouchHIS.Base.Domain/Entity/SysUser/SysUserVEntity.cs:
// 19-20,25-26,31-32) -> chuỗi không trắng bắt buộc (schema
// shared-types cũ chỉ z.string() nên ''/'   ' lọt). zt
// [Required] live có thể null, LanguageType string? (cs:37-38),
// Locked bool? (cs:55-56); gh/Name/DepartmentCode/OrganizeId từ
// c, DepartmentName từ d qua LEFT JOIN (cs:57) nên null hợp lệ,
// OrganizeName gán orgName có thể null (cs:74-77).
// Vòng 62 S4: field phụ còn qua guard dùng chung nuốt rác
// (gh số ép thành chuỗi, name/zt object-bool thành null, locked
// rác thành null) và organizeId/organizeName/
// mustChangePassword/userPassword/userSecretkey chưa khai nên
// passthrough không kiểm — mật khẩu/secret non-null lọt nguyên
// văn dù projection service gán null tường minh (cs:65-66),
// MustChangePassword bool? IsIgnore không được projection gán
// nên null. Nay khai đủ field SysUserVO tại cổng này: danh tính
// id/topOrganizeId thêm chặn chữ Infinity/NaN như CheckPwd vòng
// 61, field phụ chuỗi strictNullable (null/thiếu/trắng thật
// giữ, sai kiểu fail), locked/mustChangePassword cờ
// bool/1/0/null/thiếu (0/false/null thật giữ, rác fail), mật
// khẩu/secret chỉ null/thiếu kể cả biến thể PascalCase, mảng
// thưa có lỗ fail tường minh; [] rỗng thật giữ nguyên, không
// chốt trùng dòng vì LEFT JOIN nhân viên có thể nhân dòng thật.
export const SysUserVORowsSchema = denseTypedRows(
  rejectSecretKeys(SysUserVOSchema.extend({
    id: typedIdStr,
    topOrganizeId: typedIdStr,
    account: typedReqStr,
    languageType: typedStrictNullableStr,
    userPassword: z.null().optional(),
    UserPassword: z.null().optional(),
    userSecretkey: z.null().optional(),
    UserSecretkey: z.null().optional(),
    locked: typedBoolFlag,
    zt: typedStrictNullableStr,
    mustChangePassword: typedBoolFlag,
    MustChangePassword: typedBoolFlag,
    gh: typedStrictNullableStr,
    name: typedStrictNullableStr,
    departmentCode: typedStrictNullableStr,
    departmentName: typedStrictNullableStr,
    organizeId: typedStrictNullableStr,
    organizeName: typedStrictNullableStr,
  }).passthrough()),
  'máy chủ trả danh sách người dùng không hợp lệ',
);

/**
 * dot-2276: payload trang người dùng đường svc — total C# int
 * (safe-int nonnegative), rows bắt buộc mảng đúng slice theo
 * PageIndexOffset của cửa sổ offset/limit đã gửi vendor;
 * lệch spec ném BAD_SCHEMA để caller (trang chủ
 * Promise.allSettled, /api/connection-status) hiện lỗi/reachable
 * false tường minh thay tổng giả. offset/limit ngoài safe-int
 * fail tường minh, không đoán cửa sổ.
 */
export function SysUserSvcPageSchema(offset: number, limit: number) {
  return z
    .object({
      total: z.number().int().nonnegative().refine(Number.isSafeInteger),
      rows: SysUserVORowsSchema,
    })
    .superRefine((data, ctx) => {
      if (
        !Number.isSafeInteger(offset) ||
        offset < 0 ||
        !Number.isSafeInteger(limit) ||
        limit < 1
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Tham số phân trang người dùng không hợp lệ',
        });
        return;
      }
      const pageIndex = offset > 0 ? Math.floor(offset / limit) + 1 : 1;
      const expected = Math.min(limit, Math.max(0, data.total - (pageIndex - 1) * limit));
      if (data.rows.length !== expected) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['rows'],
          message: `Số dòng trả về ${data.rows.length} lệch tổng số ${data.total} tại vị trí bắt đầu ${offset}, giới hạn ${limit}`,
        });
      }
    });
}

let _client: ApiClient | null = null;
export function baseApi(): ApiClient {
  _client ??= new ApiClient({ baseUrl: baseApiUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _client;
}

// dot-3385 (vòng7 slice4): bỏ khóa envelope dự trữ khỏi Data
// (identitySig/identityNonce/Token/OrganizeId + AppId/Timestamp/
// TokenType, mọi biến thể hoa-thường — .NET bind không phân biệt
// hoa-thường) để client không chèn trùng khóa envelope/DTO đích
// vào payload BaseAPI. KHÔNG ký identitySig cho BaseAPI: backend
// BaseAPI/Manage không có IdentitySigVerifier (chỉ HOSP.API 5333
// verify HMAC v2) nên chữ ký không được kiểm, chỉ phát tán
// nonce/sig qua upstream/log và có thể bị HOSP.API từ chối
// IDENTITY_SIG_INVALID nếu envelope bị chuyển tiếp; ký thuộc
// đường HOSP.API (base-api.ts), không thuộc envelope này.
// Vòng 24 S5: helper dùng chung lib/envelope-strip cắt mọi cấp
// lồng/mảng + __proto__ (trước chỉ cấp ngoài, khóa lồng lọt).

export function envelope<T>(data: T) {
  return { AppId: baseApiAppId(), Timestamp: formatDotNetTimestamp(), Data: stripEnvelopeKeys(data) };
}

/**
 * Vòng 28 S2 (MustChangePassword, mẫu hosp dot-2865): CheckPwd
 * mang thêm MustChangePassword (bool? .NET, vendor 1/0 giữ
 * semantics như locked) — schema dùng chung chưa khai field nên mở
 * rộng cục bộ tại cổng này, thiếu/null = không ép (backend
 * cũ/chưa DDL), rác khác fail-closed parse.
 * Vòng 61 S4: spec trực tiếp LoginController.CheckPwd dựng
 * SysUserVEntity chỉ Account/Id/TopOrganizeId/Locked/
 * MustChangePassword; Id/TopOrganizeId/Account [Required]
 * string, Locked bool?, LanguageType string? và zt string
 * không được controller gán nên null/thiếu là thật (live zt
 * null đã ghi ở schema dùng chung), không siết zt="1". Trước
 * đây id/topOrganizeId/account nhận trắng (route đăng nhập
 * phải tự chặn lại) và guard languageType/locked/zt nuốt sai
 * kiểu thành null — locked rác thành "không rõ khóa" vẫn mint
 * phiên. Nay ba mã bắt buộc không trắng (id/topOrganizeId
 * thêm chặn chữ Infinity/NaN), languageType/zt
 * strictNullable, locked bool/1/0/null/thiếu (0/false/null
 * thật giữ, rác khác fail), trường lạ vẫn bị cắt như cũ nên
 * userPassword/userSecretkey upstream kèm theo không lọt vào
 * phiên.
 */
export const CheckPwdSchema = SysUserVSchema.extend({
  id: typedIdStr,
  topOrganizeId: typedIdStr,
  account: typedReqStr,
  languageType: typedStrictNullableStr,
  locked: typedBoolFlag,
  zt: typedStrictNullableStr,
  mustChangePassword: z
    .preprocess(
      (v) => (v === 1 ? true : v === 0 ? false : v),
      z.boolean().nullable().optional(),
    )
    .transform((v) => v === true),
});

/** CheckPwd — AllowAnonymous. Password MD5 ở server (mật khẩu gốc không log/không lưu). */
export async function checkPwd(username: string, passwordPlain: string) {
  const md5 = createHash('md5').update(passwordPlain, 'utf8').digest('hex');
  const parsed = LoginBOSchema.parse({ Username: username, Password: md5 });
  return baseApi().post('/api/login/CheckPwd', envelope(parsed), CheckPwdSchema);
}

/** Cách dùng thuốc — AllowAnonymous. Dữ liệu tham chiếu thật (Base Web không có luồng nghiệp vụ nào dùng tới — xem ROUTE-INVENTORY.md §0). */
export async function getMediUsageList(code?: string, yplx?: number) {
  const req = DrugUsageRequestSchema.parse({ code: code ?? undefined, yplx: yplx ?? undefined });
  return baseApi().post('/api/system/GetMediUsageList', envelope(req), DrugUsageRowsSchema);
}

/** Dạng bào chế ↔ cách dùng — AllowAnonymous (Data là string rỗng). */
export async function getDrugFormulationUsageList() {
  return baseApi().post('/api/system/GetDrugFormulationUsageList', envelope(''), DrugFormulationUsageRowsSchema);
}

/* ---- JWT-GATED (401 khi chưa có JWT — chỉ dùng để probe trạng thái thật) ---- */

/**
 * Vòng 61 S4 (BuildLoginStatusOpr): spec trực tiếp
 * LoginController.BuildLoginStatusOpr SUCCESS vô điều kiện
 * BusResult<OperatorModel>; service
 * SysUserVDmnService.BuildLoginStatusOpr trả null thật khi
 * không thấy người dùng (Data=null là rỗng thật theo spec,
 * giữ nguyên), còn lại dựng OperatorModel UserId/UserCode từ
 * SysUserVEntity Id/Account [Required], RoleIdList
 * List<string> từ mã vai trò ([] thật khi không vai trò),
 * IsHospAdministrator/IsAdministrator/IsRoot/
 * NeedChooseOrgFlag/MustChangePassword bool, field nhân viên
 * (staffId/userName/departmentCode/organizeId/...) null thật
 * khi admin hoặc nhiều cơ sở chưa chọn. Trước đây schema dùng
 * chung guard nuốt rác: {} qua thành operator không danh tính
 * (menu theo vai trò rỗng giả, enrich must-change lệch danh
 * tính), phần tử vai trò rác bị bỏ lặng, cờ quyền rác thành
 * false lặng. Nay field đã khai đúng kiểu chặt (chuỗi
 * nullable, danh sách mã không trắng, cờ bool/1/0/null/thiếu),
 * khai đủ field OperatorModel còn thiếu ở schema dùng chung
 * (loginTime/departmentName/token/access_token/
 * needChooseOrgFlag/mustChangePassword), biến thể PascalCase
 * của cùng field (.NET bind không phân biệt hoa-thường, tiền
 * lệ vòng 52/55) cũng typed và danh tính hai biến thể phải
 * nhất quán, ít nhất một biến thể userId và userCode không
 * trắng; passthrough trường lạ vendor thêm giữ nguyên.
 */
const typedCodeList = z.array(typedReqStr).nullable().optional();
export const BaseApiOperatorModelSchema = rejectSecretKeys(
  OperatorModelSchema.extend({
  userId: typedStrictNullableStr,
  UserId: typedStrictNullableStr,
  staffId: typedStrictNullableStr,
  StaffId: typedStrictNullableStr,
  userCode: typedStrictNullableStr,
  UserCode: typedStrictNullableStr,
  rygh: typedStrictNullableStr,
  userName: typedStrictNullableStr,
  UserName: typedStrictNullableStr,
  departmentCode: typedStrictNullableStr,
  DepartmentCode: typedStrictNullableStr,
  yfbmCodeList: typedCodeList,
  roleIdList: typedCodeList,
  RoleIdList: typedCodeList,
  roleCodeList: typedCodeList,
  RoleCodeList: typedCodeList,
  isHospAdministrator: typedBoolFlag,
  IsHospAdministrator: typedBoolFlag,
  isAdministrator: typedBoolFlag,
  IsAdministrator: typedBoolFlag,
  isRoot: typedBoolFlag,
  IsRoot: typedBoolFlag,
  loginIPAddress: typedStrictNullableStr,
  LoginIPAddress: typedStrictNullableStr,
  loginIPAddressName: typedStrictNullableStr,
  LoginIPAddressName: typedStrictNullableStr,
  loginTime: typedStrictNullableStr,
  LoginTime: typedStrictNullableStr,
  topOrganizeId: typedStrictNullableStr,
  TopOrganizeId: typedStrictNullableStr,
  organizeId: typedStrictNullableStr,
  OrganizeId: typedStrictNullableStr,
  appId: typedStrictNullableStr,
  AppId: typedStrictNullableStr,
  departmentName: typedStrictNullableStr,
  DepartmentName: typedStrictNullableStr,
  // Vòng 63 S4: BuildLoginStatusOpr không bao giờ gán token/
  // access_token (service dựng OperatorModel không có hai
  // trường này) nên chỉ null/thiếu là thật; non-null là secret
  // lệch spec, fail thay lọt vào object BFF (mẫu mật khẩu/
  // secret GetSysUserPage vòng 62). Biến thể PascalCase cùng
  // chốt; khóa secret passthrough khác chốt ở rejectSecretKeys vòng 64.
  token: z.null().optional(),
  Token: z.null().optional(),
  access_token: z.null().optional(),
  AccessToken: z.null().optional(),
  needChooseOrgFlag: typedBoolFlag,
  NeedChooseOrgFlag: typedBoolFlag,
  mustChangePassword: typedBoolFlag,
  MustChangePassword: typedBoolFlag,
})
  .passthrough()
  .superRefine((data, ctx) => {
    const pairs: Array<[string, string | null | undefined, string | null | undefined]> = [
      ['userId', data.userId, data.UserId],
      ['userCode', data.userCode, data.UserCode],
    ];
    for (const [field, camel, pascal] of pairs) {
      const values = [camel, pascal]
        .filter((v): v is string => typeof v === 'string' && v.trim() !== '')
        .map((v) => v.trim());
      if (values.length === 0 || new Set(values).size > 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [field],
          message: 'Thông tin người dùng trả về thiếu mã danh tính',
        });
      }
    }
    // Vòng 64 S4: khóa secret passthrough mọi biến thể, kể cả
    // lồng trong trường lạ, chốt ở rejectSecretKeys bọc ngoài.
  }),
).nullable();

export async function buildLoginStatusOpr(userId: string) {
  return baseApi().post('/api/login/BuildLoginStatusOpr', envelope(userId), BaseApiOperatorModelSchema);
}

/**
 * Vòng 52 S4: GetUserInfo trả BusResult<UserIdentity>
 * (LoginController.GetUserInfoAsync; Identity + UserIdentity:
 * AppId/TokenType/Token/UserId/UserCode/UserName/Account/
 * SignalConnId/OrganizeId/TopOrganizeId/MustChangePassword).
 * Trước đây schema `z.unknown()` + `raw != null` nên mọi payload
 * success không rỗng tuyệt đối đều là "token hợp lệ": false/0/
 * ''/'null'/[]/{} và cả payload SUCCESS của lỗi điều kiện ngược
 * trong SysCacheDmnService.GetUserDataCache (chỉ SUCCESS khi
 * UserCode VÀ OrganizeId đều trắng, Account trắng) đều qua.
 * Nay typed fail-closed: object, field đã khai đúng kiểu
 * chuỗi-nullable/boolean-nullable, ít nhất một danh tính
 * account/userCode/userId không trắng; biến thể hoa-thường của
 * cùng field (.NET bind không phân biệt hoa-thường) lệch nhau
 * là payload mơ hồ -> fail. Khóa lạ bị zod cắt (strip mặc định)
 * nên Token/access_token/password upstream kèm theo không được
 * giữ lại ở BFF; hàm chỉ trả boolean, không trả payload.
 */
const userIdentityNullableStr = z.string().nullable().optional();
export const UserIdentitySchema = z
  .object({
    appId: userIdentityNullableStr,
    AppId: userIdentityNullableStr,
    tokenType: userIdentityNullableStr,
    TokenType: userIdentityNullableStr,
    userId: userIdentityNullableStr,
    UserId: userIdentityNullableStr,
    userCode: userIdentityNullableStr,
    UserCode: userIdentityNullableStr,
    userName: userIdentityNullableStr,
    UserName: userIdentityNullableStr,
    account: userIdentityNullableStr,
    Account: userIdentityNullableStr,
    signalConnId: userIdentityNullableStr,
    SignalConnId: userIdentityNullableStr,
    organizeId: userIdentityNullableStr,
    OrganizeId: userIdentityNullableStr,
    topOrganizeId: userIdentityNullableStr,
    TopOrganizeId: userIdentityNullableStr,
    mustChangePassword: z.boolean().nullable().optional(),
    MustChangePassword: z.boolean().nullable().optional(),
  })
  .superRefine((data, ctx) => {
    const pairs: Array<[string, string | null | undefined, string | null | undefined]> = [
      ['userId', data.userId, data.UserId],
      ['userCode', data.userCode, data.UserCode],
      ['account', data.account, data.Account],
    ];
    let hasIdentity = false;
    for (const [field, camel, pascal] of pairs) {
      const values = [camel, pascal]
        .filter((v): v is string => typeof v === 'string' && v.trim() !== '')
        .map((v) => v.trim());
      if (new Set(values).size > 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [field],
          message: 'Thông tin danh tính trả về không nhất quán',
        });
      }
      if (values.length > 0) hasIdentity = true;
    }
    if (!hasIdentity) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Thông tin danh tính trả về thiếu mã người dùng',
      });
    }
  });

export async function getUserInfoByToken(accessToken: string): Promise<boolean> {
  // Token trắng/chứa khoảng trắng hay ký tự điều khiển không
  // phải token SSO/JWT thật: từ chối tại BFF, không gọi upstream
  // với access_token rỗng/mơ hồ (backend cũng trả INVALIDTOKEN
  // cho trắng, nhưng không cần một vòng gọi để biết điều đó).
  const token = typeof accessToken === 'string' ? accessToken.trim() : '';
  // Kiểm tra mã ký tự thay regex chứa ký tự điều khiển (lint
  // no-control-regex chặn build) — giữ nguyên tập bị từ chối:
  // mọi khoảng trắng \s, U+0000–U+001F và U+007F (DEL).
  const hasWhitespaceOrControl =
    /\s/.test(token) ||
    [...token].some((ch) => {
      const code = ch.charCodeAt(0);
      return code <= 0x1f || code === 0x7f;
    });
  if (!token || hasWhitespaceOrControl) return false;
  try {
    await baseApi().post(
      '/api/login/GetUserInfo',
      envelope({ access_token: token }),
      UserIdentitySchema,
    );
    return true;
  } catch {
    return false;
  }
}

/* ---- dot-160: token dịch vụ cho 5 endpoint trang chủ ---- */

/** Tổ chức demo — fallback envelope khi session thiếu TopOrganizeId (mẫu các BFF parity). */
const SVC_DEMO_ORGANIZE_ID = '6d5752a7-234a-403e-aa1c-df8b45d3469f';

export interface SvcOperatorContext {
  userId?: string | null;
  // Vòng 100 S1: mã người dùng kỳ vọng để đối chiếu payload
  // enrich cờ MustChangePassword (caller login/sso-adopt đều
  // trình) — xem resolveMustChangePasswordFlagWith ở dưới.
  userCode?: string | null;
  roleIdList?: string[] | null;
  isRoot?: boolean;
  isAdministrator?: boolean;
  organizeId?: string | null;
  topOrganizeId?: string | null;
}

function svcOrganizeId(operator?: SvcOperatorContext | null): string {
  // dot-3385: trim + trắng coi như thiếu (parity resolveOrganizeId/
  // resolveManageOrganizeId/resolveUserOrganizeId) — trước đây
  // topOrganizeId ' ' truthy nên OrganizeId trắng gửi upstream.
  return (
    operator?.topOrganizeId?.trim() ||
    operator?.organizeId?.trim() ||
    SVC_DEMO_ORGANIZE_ID
  );
}

/** Envelope BaseAPI khi gọi bằng JWT dịch vụ: AppId caller His.NextJS + OrganizeId của phiên. */
export function svcEnvelope<T>(data: T, operator?: SvcOperatorContext | null) {
  return {
    AppId: 'His.NextJS',
    OrganizeId: svcOrganizeId(operator),
    Timestamp: formatDotNetTimestamp(),
    Data: stripEnvelopeKeys(data),
  };
}

async function svcAuth(operator?: SvcOperatorContext | null) {
  const token = await getServiceToken(svcOrganizeId(operator));
  return { headers: { Authorization: `Bearer ${token}` } };
}

export async function getOrgList(operator?: SvcOperatorContext | null) {
  return baseApi().post('/api/organize/OrgList', svcEnvelope('', operator), SysOrgVoRowsSchema, await svcAuth(operator));
}

export async function getDepartList(operator?: SvcOperatorContext | null) {
  return baseApi().post('/api/organize/GetsysDepartList', svcEnvelope('', operator), SysDepartmentRowsSchema, await svcAuth(operator));
}

export async function getSysUserPage(page: number, rows: number, keyword?: string, operator?: SvcOperatorContext | null) {
  const req = OLPaginationSchema(QueryParamsBaseSchema).parse({
    order: 'asc',
    sort: 'Account',
    offset: (page - 1) * rows,
    limit: rows,
    search: keyword ?? '',
    queryParams: { keyword: keyword ?? '' },
  });
  // dot-2276: schema kiểm đúng cửa sổ offset/limit đã gửi vendor
  // (rows null/thiếu/slice lệch/danh tính trắng fail-closed).
  return baseApi().post('/api/sysuser/GetSysUserPage', svcEnvelope(req, operator), SysUserSvcPageSchema(req.offset, req.limit), await svcAuth(operator));
}

export async function getMenuList(operator: SvcOperatorContext) {
  const auth = await svcAuth(operator);
  // Session BFF chỉ có danh tính CheckPwd (không roleIdList): enrich vai trò
  // thật của người dùng đã đăng nhập qua BuildLoginStatusOpr bằng JWT dịch vụ
  // (mẫu web-sso dot-63), rồi mới xin menu theo vai trò — không menu giả.
  let full: SvcOperatorContext = operator;
  if (!(operator.roleIdList && operator.roleIdList.length > 0) && operator.userId) {
    const enriched = await baseApi().post('/api/login/BuildLoginStatusOpr', svcEnvelope(operator.userId, operator), BaseApiOperatorModelSchema, auth);
    // Vòng 61 S4: Data=null là "không thấy người dùng" thật
    // theo spec service — fail tường minh thay menu vai trò
    // rỗng giả; biến thể PascalCase đã typed ở schema nên đọc
    // cả hai biến thể cho vai trò/cờ/danh tính.
    if (!enriched) {
      throw new Error('Không tìm thấy thông tin người dùng để lấy danh mục');
    }
    // Vòng 64 S1: enrich phải chứng minh đúng người của phiên
    // và mọi biến thể hoa-thường của trường dùng tới phải nhất
    // quán — trước đây chỉ đọc `camel ?? Pascal` nên payload
    // của người khác vẫn cấp vai trò/cờ quyền của người kia
    // cho menu phiên hiện hành, hai biến thể lệch nhau thì
    // camel thắng lặng lẽ và biến thể passthrough viết hoa
    // toàn bộ (ISROOT) bị bỏ qua, trái chốt gom biến thể vòng
    // 55/56 (.NET bind không phân biệt hoa-thường). Lệch danh
    // tính/biến thể mơ hồ/sai kiểu -> fail tường minh như
    // Data=null, không xin menu bằng quyền không chứng minh
    // được là của phiên; [] thật, cờ false/0 thật, cờ vendor
    // 1 và payload Pascal toàn bộ nhất quán giữ nguyên.
    const record = enriched as Record<string, unknown>;
    const failEnrich = (): never => {
      throw new Error('Không tìm thấy thông tin người dùng để lấy danh mục');
    };
    const identityValues = foldedFieldValues(record, 'userid');
    if (identityValues.some((value) => typeof value !== 'string')) {
      failEnrich();
    }
    const identities = new Set(
      (identityValues as string[])
        .map((value) => value.trim())
        .filter(Boolean),
    );
    if (identities.size !== 1 || !identities.has(operator.userId.trim())) {
      failEnrich();
    }
    const roleValues = foldedFieldValues(record, 'roleidlist');
    for (const value of roleValues) {
      if (
        !Array.isArray(value) ||
        value.some(
          (item) => typeof item !== 'string' || item.trim().length === 0,
        )
      ) {
        failEnrich();
      }
    }
    if (
      new Set(roleValues.map((value) => JSON.stringify(value))).size > 1
    ) {
      failEnrich();
    }
    const flagOf = (field: string): boolean => {
      const flags = new Set<boolean>();
      for (const value of foldedFieldValues(record, field)) {
        if (value === true || value === 1) flags.add(true);
        else if (value === false || value === 0) flags.add(false);
        else failEnrich();
      }
      if (flags.size > 1) failEnrich();
      return [...flags][0] ?? false;
    };
    full = {
      userId: operator.userId.trim(),
      roleIdList: roleValues.length
        ? [...(roleValues[0] as string[])]
        : [],
      isRoot: flagOf('isroot'),
      isAdministrator: flagOf('isadministrator'),
    };
  }
  const req = MenuAuthRequestSchema.parse({
    RoleIdList: full.roleIdList ?? [],
    IsRoot: full.isRoot ?? false,
    IsAdministrator: full.isAdministrator ?? false,
    UserId: full.userId ?? operator.userId ?? undefined,
    ValidLimit: true,
  });
  return baseApi().post('/api/system/GetMenuList', svcEnvelope(req, operator), BaseApiMenuRowsSchema, auth);
}

/** Ứng dụng đã đăng ký (GetRegAppList) — JWT dịch vụ dot-160, schema typed AuthAppVO dot-2352. */
export async function getRegAppList(operator?: SvcOperatorContext | null) {
  return baseApi().post('/api/system/GetRegAppList', svcEnvelope('', operator), BaseApiRegAppRowsSchema, await svcAuth(operator));
}

/** Menu theo ứng dụng (GetAppMenuList) — JWT-gated, chỉ dùng để PROBE. */
export async function getAppMenuList(operator: { userId?: string | null; roleIdList?: string[] | null; isRoot?: boolean; isAdministrator?: boolean; menuAppId?: string }) {
  const req = MenuAuthRequestSchema.parse({
    RoleIdList: operator.roleIdList ?? [],
    IsRoot: operator.isRoot ?? false,
    IsAdministrator: operator.isAdministrator ?? false,
    UserId: operator.userId ?? undefined,
    ValidLimit: true,
  });
  return baseApi().post('/api/system/GetAppMenuList', envelope({ ...req, MenuAppId: operator.menuAppId ?? baseApiAppId() }), BaseApiMenuRowsSchema);
}

/**
 * Vòng 28 S2 (MustChangePassword, mẫu hosp dot-2887): cờ
 * must-change authoritative từ DB qua BuildLoginStatusOpr bằng JWT
 * dịch vụ (đường getMenuList đã dùng) — snapshot operator SSO
 * trong Redis có thể thiếu cờ (mint trước khi backend có cột) nên
 * nhận phiên/đăng nhập không được tin snapshot absent là không ép.
 * Chỉ tin khi userId enrich khớp phiên; backend thiếu cờ/lệch danh
 * tính/lỗi enrich -> undefined (caller giữ cờ snapshot/CheckPwd,
 * không khóa đăng nhập vì hạ tầng enrich). Fetcher tiêm được để
 * test.
 */
export type MustChangeFlagFetcher = (
  operator: SvcOperatorContext,
) => Promise<Record<string, unknown> | null>;

async function fetchOperatorForMustChangeFlag(
  operator: SvcOperatorContext,
): Promise<Record<string, unknown> | null> {
  const auth = await svcAuth(operator);
  const full = await baseApi().post(
    '/api/login/BuildLoginStatusOpr',
    svcEnvelope(operator.userId, operator),
    BaseApiOperatorModelSchema,
    auth,
  );
  // Vòng 61 S4: Data=null thật (không thấy người dùng) giữ
  // null để caller trả undefined, giữ cờ snapshot/CheckPwd.
  return full as Record<string, unknown> | null;
}

/**
 * Vòng 55 S1: giá trị của một trường trong payload enrich theo
 * mọi khóa fold trùng hoa-thường — OperatorModelSchema
 * passthrough giữ nguyên khóa lạ và .NET bind không phân biệt
 * hoa-thường nên `userId`/`UserId`/`USERID` là cùng một
 * trường, như normalizeOperator (vòng 28 S2) và
 * UserIdentitySchema (vòng 52 S4) đã gom. Trước đây hàm dưới
 * chỉ đọc `userId` và `mustChangePassword ??
 * MustChangePassword`: payload Pascal toàn bộ bị coi lệch
 * danh tính (enrich undefined, snapshot thiếu cờ là phiên
 * không bị hạn chế dù DB bật cờ), còn hai biến thể cờ lệch
 * nhau thì biến thể camel thắng lặng lẽ, authoritative false
 * gỡ cả hạn chế snapshot true ở sso-adopt. Nay biến thể phải
 * nhất quán mới tin; lệch nhau/sai kiểu trả undefined để
 * caller giữ cờ snapshot/CheckPwd, không tự đoán từ payload
 * mơ hồ. null/thiếu coi như vắng như hợp đồng bool? cũ; mã
 * danh tính trắng cũng vắng, cờ chuỗi trắng là rác.
 */
function foldedFieldValues(
  record: Record<string, unknown>,
  field: string,
): unknown[] {
  // Vòng 75 S4: gom khóa theo chuẩn hóa vòng 74 thay hạ
  // thường exact — cờ must_change_password/user_id biến thể
  // từng bị bỏ qua nên phiên không bị hạn chế dù DB bật cờ;
  // biến thể lệch nhau vẫn trả undefined ở caller như cũ.
  return Object.keys(record)
    // Vòng 76 S4: dạng gấp đầy đủ — mustChangePassw0rd/
    // user1d biến thể leet/dấu từng bị bỏ qua lặng.
    .filter((key) => foldSecretKey(normalizeScanKey(key)) === field)
    .map((key) => record[key])
    .filter((value) => value !== null && value !== undefined);
}

export async function resolveMustChangePasswordFlagWith(
  operator: SvcOperatorContext,
  fetchOperator: MustChangeFlagFetcher,
): Promise<boolean | undefined> {
  const userId = operator.userId?.trim() ?? '';
  if (!userId) return undefined;
  try {
    const full = await fetchOperator(operator);
    if (!full) return undefined;
    const identityValues = foldedFieldValues(full, 'userid');
    if (identityValues.some((value) => typeof value !== 'string')) {
      return undefined;
    }
    const identities = new Set(
      (identityValues as string[])
        .map((value) => value.trim())
        .filter(Boolean),
    );
    if (identities.size !== 1 || !identities.has(userId)) return undefined;
    // Vòng 100 S1: residual vòng 55/99 — userId khớp không
    // còn quyết định tuyệt đối khi caller trình userCode kỳ
    // vọng mà payload mang userCode của người khác: payload
    // mơ hồ hai danh tính, cờ false từ đó trước đây thành
    // authoritative false gỡ cả hạn chế snapshot ở
    // sso-adopt. Hai biến thể userCode lệch nhau hoặc sai
    // kiểu cũng là payload mơ hồ như biến thể userId ở
    // trên; payload vắng/trắng userCode và caller không
    // trình mã giữ nguyên hợp đồng vòng 55.
    const codeValues = foldedFieldValues(full, 'usercode');
    if (codeValues.some((value) => typeof value !== 'string')) {
      return undefined;
    }
    const codes = new Set(
      (codeValues as string[])
        .map((value) => value.trim())
        .filter(Boolean),
    );
    if (codes.size > 1) return undefined;
    const expectedCode = operator.userCode?.trim() ?? '';
    if (expectedCode && codes.size === 1 && !codes.has(expectedCode)) {
      return undefined;
    }
    const flags = new Set<boolean>();
    for (const rawFlag of foldedFieldValues(full, 'mustchangepassword')) {
      if (rawFlag === true || rawFlag === 1) flags.add(true);
      else if (rawFlag === false || rawFlag === 0) flags.add(false);
      else return undefined;
    }
    return flags.size === 1 ? [...flags][0] : undefined;
  } catch {
    return undefined;
  }
}

const MUST_CHANGE_FLAG_CACHE_MS = 60 * 1000;
const mustChangeFlagCache = new Map<
  string,
  { flag: boolean; expiresAt: number }
>();

/**
 * Bản production: cache 60 giây chỉ kết quả boolean theo
 * [userId, tổ chức]. Vòng 55 S1: khóa là bộ JSON không nhập
 * nhằng ranh giới `@` như lib/user-token vòng 20 S5 — khóa
 * ghép chuỗi cũ khiến userId `a@b` tổ chức `c` trùng khóa
 * userId `a` tổ chức `b@c` và cờ của người này áp cho người
 * kia; mục hết hạn dọn mỗi lần truy cập như vòng 24 S5 thay
 * vì nằm lại Map vô hạn theo số danh tính từng enrich.
 */
export async function resolveMustChangePasswordFlag(
  operator: SvcOperatorContext,
): Promise<boolean | undefined> {
  const userId = operator.userId?.trim() ?? '';
  if (!userId) return undefined;
  const now = Date.now();
  for (const [cacheKey, entry] of mustChangeFlagCache) {
    if (entry.expiresAt <= now) mustChangeFlagCache.delete(cacheKey);
  }
  // Vòng 100 S1: khóa gồm cả userCode kỳ vọng — cờ đệm từ
  // lần enrich thiếu mã không được áp cho lần trình mã xung
  // đột của cùng userId/cơ sở mà không xét lại payload.
  const key = JSON.stringify([
    userId,
    svcOrganizeId(operator),
    operator.userCode?.trim() ?? '',
  ]);
  const cached = mustChangeFlagCache.get(key);
  if (cached && cached.expiresAt > now) return cached.flag;
  const flag = await resolveMustChangePasswordFlagWith(
    operator,
    fetchOperatorForMustChangeFlag,
  );
  if (typeof flag === 'boolean') {
    mustChangeFlagCache.set(key, {
      flag,
      expiresAt: Date.now() + MUST_CHANGE_FLAG_CACHE_MS,
    });
  }
  return flag;
}

/** Tự đổi mật khẩu xong: bỏ cache true để lần enrich kế không hồi cờ. */
export function invalidateMustChangePasswordCache(
  operator: SvcOperatorContext,
): void {
  const userId = operator.userId?.trim() ?? '';
  if (!userId) return;
  for (const key of mustChangeFlagCache.keys()) {
    // Vòng 55 S1: khóa đệm là JSON [userId, tổ chức] — chỉ
    // xóa đúng phần tử đầu, tiền tố chuỗi cũ xóa oan cả
    // userId dài hơn bắt đầu bằng cùng đoạn trước `@`.
    try {
      const parsed: unknown = JSON.parse(key);
      if (Array.isArray(parsed) && parsed[0] === userId) {
        mustChangeFlagCache.delete(key);
      }
    } catch {
      // Khóa không phải JSON của vòng này: không đụng.
    }
  }
}
