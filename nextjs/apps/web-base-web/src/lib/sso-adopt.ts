import Redis from 'ioredis';
import { OperatorModelSchema, type OperatorModel } from '@his-next/shared-types';
import { redisPassword, redisUrl } from './env';
import { resolveSafeNextPath } from './safe-next';

/**
 * Nhận phiên SSO .NET (dot-96, UALogin — CHỈ THÊM route nhận phiên,
 * không đổi kiến trúc SSO: SSO 5208 + CheckPwd + phiên Redis + cookie
 * `His.SSO_newtouch_loginuserkey_2016` vẫn là nguồn xác thực duy nhất).
 *
 * Cách đọc phiên — đúng hợp đồng UA đã chốt + đúng code .NET gốc:
 * - Cookie SSO giữ token GUID (bare); key Redis là `OHIS:<token>`
 *   (RedisKey.OriginKeyPrefix="OHIS", AddPrefixOfKey = `${prefix}:${key}` —
 *   đúng như GetUserDataCache/GetCurrent/TokenStore tra).
 * - Giá trị là OperatorModel JSON (PascalCase) — BFF map tường minh sang
 *   camelCase theo OperatorModelSchema (không đoán field).
 * - Giá trị `SIDELINED` (phiên bị đá do đa phiên) → từ chối, như GetCurrent.
 * - Đọc xong refresh TTL 30 phút (1800s) như OperatorProvider.GetCurrent
 *   (KeyExpire 30 phút) — giữ phiên SSO sống trong lúc dùng portal.
 *
 * Vì sao KHÔNG qua BaseAPI GetUserInfo (đường đã thử ở Phase 0):
 * `SysCacheDmnService.GetUserDataCache` chỉ SUCCESS khi UserCode VÀ
 * OrganizeId đều trống (điều kiện ngược — lỗi vendor), nên token sống cũng
 * trả 40001 "Không tìm thấy thông tin người dùng" (probe live dot-84:
 * token SSO vừa login xong → 40001). Sửa nó là sửa code .NET — ngoài phạm
 * vi vòng này. Đọc Redis trực tiếp là đúng mẫu HOSP NX2-002 (UALogin mint
 * Redis-trực-tiếp) và đúng hợp đồng UA OHIS:<guid>.
 *
 * Base Web .NET CÓ UALogin thật — `Newtouch.HIS.Base/Newtouch.HIS.Base.Web/
 * Controllers/LoginController.cs:62` (`UALogin(string access_token,
 * string returnUrl)`, NX16-001 — port mẫu HOSP NX2-002): `access_token` CHÍNH
 * LÀ khóa phiên SSO trong Redis Db 0 — đọc `RedisHelper.GetString(access_token)`,
 * từ chối `SIDELINED`, deserialize `OperatorModel`, kiểm tra `UserId`/`UserCode`
 * (chỉ cần một trong hai non-empty) rồi `AddCurrent`, returnUrl chỉ qua
 * `Url.IsLocalUrl`. Khác CIS/EMR/OR (đổi token qua UAUserInfoGetAPI ngoài
 * không cấu hình nên nhánh đó chết) — giống MRMS/HOSP: mint trực tiếp từ Redis.
 * Ghi chú cũ trong ROUTE-INVENTORY.md ("nhận phiên SSO cần GetUserInfo
 * JWT, BLOCKED-JWT") là sai — đã sửa trong vòng này (như dot-87..95).
 *
 * Chỉ chạy ở Node runtime (route handler) — KHÔNG import từ middleware
 * (edge runtime không có node:net).
 */

/** TTL trượt của phiên SSO — OperatorProvider._LoginStatusKeepMinute = 30. */
export const SSO_SESSION_TTL_SECONDS = 1800;
/**
 * Vòng 30 S5: token SSO thật luôn là GUID có gạch nối
 * (OperatorProvider.AddCurrent: Guid.NewGuid().ToString()).
 * Chuỗi khác dạng không được tra/gia hạn khóa Redis
 * `OHIS:<token>` — cookie tự chế trỏ tới khóa OHIS ngoài họ
 * phiên (cache/danh sách token) chứa JSON giống operator
 * trước đây vẫn được nhận phiên và expire() còn gia hạn TTL
 * của khóa đó. Sai dạng -> null như token hết hạn, không gọi
 * Redis; GUID hoa/thường đều qua cổng dạng nhưng tra khóa
 * vẫn nguyên văn (khóa Redis phân biệt hoa-thường nên bản
 * viết khác tự trượt như phía .NET).
 */
const SSO_TOKEN_GUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Tiền tố key Redis của phiên — RedisKey.OriginKeyPrefix. */
export const REDIS_KEY_PREFIX = 'OHIS';

export function ssoRedisKey(token: string): string {
  return `${REDIS_KEY_PREFIX}:${token}`;
}

let _client: Redis | null = null;

/** Client Redis lười kết nối (singleton theo process BFF). */
export function redisClient(): Redis {
  if (!_client) {
    _client = new Redis(redisUrl(), {
      password: redisPassword() || undefined,
      lazyConnect: true,
      connectTimeout: 5000,
      maxRetriesPerRequest: 1,
    });
    // ioredis ném 'error' không có listener sẽ crash process — nuốt ở đây,
    // lỗi lệnh vẫn trả về qua promise để route xử lý (về form login).
    _client.on('error', () => {});
  }
  return _client;
}

type RedisReader = Pick<Redis, 'get' | 'expire'>;

/**
 * Vòng 75 S1: chuẩn hóa khóa trường đã biết vượt fold
 * hoa-thường — NFKC (toàn chiều), hạ hoa-thường, bỏ ký tự
 * định dạng vô hình/biến thể và dấu phân cách _- khoảng
 * trắng . Cùng chính sách biên store session vòng 73 và
 * LoginTime vòng 74, nay áp cho mọi trường đã map/cờ
 * MustChangePassword/danh tính ở đầu nhận/xóa cờ SSO:
 * trước đây chỉ LoginTime gom biến thể mở rộng, còn
 * {MustChangePassword:false,'must-change-password':true}
 * bị nuốt lặng thành phiên không hạn chế (fail-open) và
 * {UserId:'u1','user-id':'u2'} danh tính mơ hồ vẫn được
 * nhận một phía vì candidate dựng tường minh bỏ biến thể.
 */
// Vòng 77 S1: gấp ký tự đồng dạng Cyrillic/Hy Lạp về Latin
// như chuẩn hóa đầy đủ vòng 74 S4 (envelope-strip/baseapi) —
// NFKC không gấp các dạng này (mustCh\u0430ngePassword,
// t\u043eken) nên trước đây chúng lọt mọi chốt phiên trong
// khi đầu đọc S4 đã coi là cùng trường.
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
function foldOperatorKey(key: string): string {
  // Vòng 77 S1: chuẩn hóa đầy đủ như foldSecretKey(
  // normalizeScanKey) vòng 74/76 S4 — thêm gấp đồng dạng,
  // bỏ dấu tổ hợp (mustChangeP\u00e1ssword), gấp leet
  // (mustChangePassw0rd, user1d, isR00t) và bỏ mọi dấu phân
  // cách còn lại (mustChange/password). Tên trường canonical
  // không chứa chữ số/@/$ nên fold của chính nó không đổi;
  // passthrough không gấp trùng trường đã biết giữ nguyên.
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
function operatorKeyMatches(key: string, fold: string): boolean {
  const folded = foldOperatorKey(key);
  return (
    folded.length === fold.length &&
    [...folded].every(
      (ch, index) =>
        ch === fold[index] ||
        (ch === '\u0001' && (fold[index] === 'i' || fold[index] === 'l')),
    )
  );
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    p,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Redis phản hồi quá thời gian chờ')), ms),
    ),
  ]);
}

/**
 * Vòng 88 S1: mã danh tính trắng gồm cả mã chỉ còn ký tự
 * điều khiển/định dạng vô hình, biến thể hoặc dấu tổ hợp
 * đứng một mình (ZWSP, word joiner, NUL, dấu sắc tổ hợp),
 * cùng chốt vòng 85 S1 ở biên store session — trim() không
 * xóa các ký tự này nên trước đây đầu nhận phiên SSO coi
 * chúng là mã thật: payload Redis trắng danh tính vẫn được
 * nhận và gia hạn TTL, một trường vô hình cạnh mã thật sống
 * nguyên trong operator, và đối chiếu xóa cờ MustChange-
 * Password khớp bằng mã vô hình của người khác. Mã chứa ký
 * tự vô hình kèm ký tự thật không trắng và giữ nguyên văn
 * khi đối chiếu (khác mã sạch, fail-closed như cũ).
 */
function isBlankIdentityText(value: unknown): boolean {
  return (
    typeof value !== 'string' ||
    value
      .replace(
        /[\p{Cc}\p{Cf}\p{Cs}\p{Mn}\p{Me}\uFE00-\uFE0F\u{E0100}-\u{E01EF}]+/gu,
        '',
      )
      .trim() === ''
  );
}

/**
 * Map OperatorModel JSON PascalCase (Newtonsoft serialize từ C#) sang
 * camelCase theo OperatorModelSchema. Field nào không có thì null/undefined
 * (schema cho phép) — không bịa giá trị.
 */
export function normalizeOperator(raw: unknown): OperatorModel | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  // dot-3372: field có mặt mà sai kiểu trước đây bị nuốt thành
  // null/undefined hoặc lọc phần tử (roleIdList trộn số -> danh
  // sách vai trò thiếu lặng, cờ quyền chuỗi -> undefined) rồi phiên
  // vẫn được nhận với danh tính/quyền không đúng payload Redis.
  // Nay sai kiểu ở bất kỳ field đã map -> null (từ chối phiên, lỗi
  // rõ ở route adopt); null/thiếu thật, [] thật và false thật giữ.
  const INVALID = Symbol('invalid-operator-field');
  type Invalid = typeof INVALID;
  const asStr = (v: unknown): string | null | Invalid =>
    v === null || v === undefined ? null : typeof v === 'string' ? v : INVALID;
  const asStrArr = (v: unknown): string[] | null | Invalid =>
    v === null || v === undefined
      ? null
      : Array.isArray(v) && v.every((x) => typeof x === 'string')
        ? [...v]
        : INVALID;
  const asBool = (v: unknown): boolean | undefined | Invalid =>
    v === null || v === undefined ? undefined : typeof v === 'boolean' ? v : INVALID;
  // Vòng 28 S2 (MustChangePassword, mẫu hosp dot-2865/2986):
  // OperatorModel.MustChangePassword trong Redis buộc phiên adopt
  // vào hạn chế đổi mật khẩu. Newtonsoft bind không phân biệt
  // hoa-thường nên gom mọi khóa fold trùng: một khóa -> asBool
  // (sai kiểu -> INVALID từ chối phiên, fail-closed như field
  // khác); nhiều khóa cùng giá trị boolean -> giá trị đó; lệch
  // nhau/sai kiểu -> INVALID, không tự đoán cờ từ payload mơ hồ.
  // Thiếu hẳn (snapshot mint trước khi backend có cờ) -> undefined,
  // caller enrich authoritative từ DB thay vì tin absent là không
  // ép.
  // Vòng 75 S1: gom cả biến thể fold mở rộng của cờ (xem
  // foldOperatorKey) — lệch nhau vẫn INVALID như trên.
  const flagKeys = Object.keys(o).filter(
    (key) => operatorKeyMatches(key, 'mustchangepassword'),
  );
  const flagValues = flagKeys.map((key) => o[key]);
  const mustChangePassword: boolean | undefined | Invalid =
    flagKeys.length === 0
      ? undefined
      : flagValues.every((v) => v === true)
        ? true
        : flagValues.every((v) => v === false)
          ? false
          : INVALID;
  // Vòng 56 S1: gom biến thể hoa-thường cho MỌI trường đã
  // map, không chỉ cờ MustChangePassword ở trên — Newtonsoft
  // phía .NET bind không phân biệt hoa-thường nên payload
  // {UserId:'u1', userid:'u2'}, {IsAdministrator:false,
  // isadministrator:true} hay {OrganizeId:'org1',
  // organizeid:'org2'} trước đây BFF hiểu một đằng (chỉ đọc
  // khóa PascalCase), phiên SSO gốc hiểu một nẻo (biến thể
  // ghi sau thắng), và payload chỉ có biến thể thường bị BFF
  // coi trắng danh tính. Biến thể nhất quán mới tin (danh
  // sách so từng phần tử), lệch nhau/null cạnh giá trị thật
  // là payload mơ hồ -> INVALID từ chối phiên, không tự đoán
  // phía nào đúng. Payload PascalCase chuẩn không đổi.
  const sameValue = (a: unknown, b: unknown): boolean =>
    a === b ||
    (Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((item, index) => item === b[index]));
  // Vòng 75 S1: folded so khóa qua foldOperatorKey mở rộng
  // như LoginTime vòng 74, không chỉ hoa-thường vòng 56.
  const folded = (canonical: string): unknown => {
    const fold = foldOperatorKey(canonical);
    const values = Object.keys(o)
      .filter((key) => operatorKeyMatches(key, fold))
      .map((key) => o[key]);
    if (values.length === 0) return undefined;
    return values.every((value) => sameValue(value, values[0]))
      ? values[0]
      : INVALID;
  };
  // Vòng 74 S1 (residual vòng 73, mẫu web-base-hosp
  // dot-2515): LoginTime (DateTime? trong OperatorModel.cs)
  // trước đây chưa được map — mốc đăng nhập trong payload
  // Redis bị bỏ lặng, sai kiểu/lệch biến thể cũng lọt thay vì
  // fail-closed như trường đã map vòng 56. Nay gom mọi biến
  // thể fold của LoginTime/loginTime về canonical loginTime:
  // hoa-thường như vòng 56, mở rộng dấu phân cách/ký tự vô
  // hình/toàn chiều (login-time, login_time,
  // login\u200bTime, ｌｏｇｉｎＴｉｍｅ) cùng chính sách
  // chuẩn hóa khóa vòng 73 ở biên store session, nơi
  // loginTime đã là trường chuỗi đã biết. Biến thể nhất quán
  // mới tin; lệch nhau (kể cả null cạnh giá trị thật) ->
  // INVALID từ chối phiên, sai kiểu qua asStr cũng INVALID.
  // Null/thiếu thật -> loginTime null như trường chuỗi khác,
  // không đụng cờ MustChangePassword ở trên.
  const loginTimeValues = Object.keys(o)
    .filter((key) => operatorKeyMatches(key, 'logintime'))
    .map((key) => o[key]);
  const loginTimeRaw: unknown =
    loginTimeValues.length === 0
      ? undefined
      : loginTimeValues.every((value) =>
            sameValue(value, loginTimeValues[0]),
          )
        ? loginTimeValues[0]
        : INVALID;
  // Vòng 88 S1: mã danh tính trắng (kể cả toàn ký tự vô
  // hình) chuẩn hóa thành null vắng mặt ngay ở đầu nhận
  // phiên như biên store vòng 85, để route adopt/đối chiếu
  // cùng người không hiểu mã vô hình là tài khoản thật.
  const asIdentityStr = (v: unknown): string | null | Invalid => {
    const s = asStr(v);
    return typeof s === 'string' && isBlankIdentityText(s) ? null : s;
  };
  const candidate = {
    userId: asIdentityStr(folded('UserId')),
    staffId: asStr(folded('StaffId')),
    userCode: asIdentityStr(folded('UserCode')),
    rygh: asStr(folded('rygh')),
    userName: asStr(folded('UserName')),
    departmentCode: asStr(folded('DepartmentCode')),
    yfbmCodeList: asStrArr(folded('yfbmCodeList')),
    roleIdList: asStrArr(folded('RoleIdList')),
    roleCodeList: asStrArr(folded('RoleCodeList')),
    isHospAdministrator: asBool(folded('IsHospAdministrator')),
    isAdministrator: asBool(folded('IsAdministrator')),
    isRoot: asBool(folded('IsRoot')),
    loginIPAddress: asStr(folded('LoginIPAddress')),
    loginIPAddressName: asStr(folded('LoginIPAddressName')),
    // Vòng 74 S1: chuỗi ISO LoginTime giữ nguyên qua
    // passthrough của OperatorModelSchema (schema chưa khai
    // loginTime tường minh, như mustChangePassword vòng 28).
    loginTime: asStr(loginTimeRaw),
    topOrganizeId: asStr(folded('TopOrganizeId')),
    organizeId: asStr(folded('OrganizeId')),
    appId: asStr(folded('AppId')),
    departmentName: asStr(folded('DepartmentName')),
    // Vòng 20 S5: không giữ token/access_token của payload
    // Redis trong operator phiên BFF — không caller nào dùng
    // hai trường này, giữ lại chỉ mở bề mặt rò khóa phiên SSO
    // nếu một route sau này trả operator nguyên khối. Sai kiểu
    // ở hai trường này cũng không còn chặn phiên hợp lệ.
    token: null,
    access_token: null,
    needChooseOrgFlag: asBool(folded('NeedChooseOrgFlag')),
    // Vòng 28 S2: cờ hạn chế đi theo operator vào session BFF
    // (OperatorModelSchema passthrough giữ field này).
    mustChangePassword,
  };
  if (Object.values(candidate).some((v) => v === INVALID)) return null;
  const parsed = OperatorModelSchema.safeParse(candidate);
  return parsed.success ? parsed.data : null;
}

/**
 * Validate token SSO: đọc `OHIS:<token>` từ Redis, kiểm tra SIDELINED +
 * UserId/UserCode (đúng GetCurrent), refresh TTL 30 phút.
 * Trả OperatorModel đầy đủ khi hợp lệ, null khi không có/hết hạn/bị đá/lỗi.
 * `client` chỉ để test chích fake Redis — production dùng client thật.
 */
export async function validateSsoToken(
  token: string | undefined | null,
  client?: RedisReader,
): Promise<OperatorModel | null> {
  if (!token || !SSO_TOKEN_GUID_RE.test(token)) return null;
  // Vòng 47 S1 (mẫu web-base-hosp dot-2691): khởi tạo client
  // cũng trong try — thiếu/sai REDIS_URL (redisUrl throw) phải
  // trả null đúng hợp đồng "null khi lỗi" ở trên, không ném
  // lỗi ra caller; hai caller hiện tại đều bọc catch nhưng
  // hợp đồng của hàm không được phụ thuộc caller nhớ bọc.
  let redis: RedisReader;
  try {
    redis = client ?? redisClient();
  } catch {
    return null;
  }
  let raw: string | null;
  try {
    raw = await withTimeout(redis.get(ssoRedisKey(token)), 5000);
  } catch {
    return null;
  }
  if (!raw || raw === 'SIDELINED') return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  const operator = normalizeOperator(parsed);
  // Vòng 20 S5: UserId/UserCode chỉ khoảng trắng là danh tính
  // trống (truthy nên lọt kiểm tra cũ) — từ chối như thiếu cả
  // hai, không mint phiên không danh tính và không refresh TTL.
  // Vòng 88 S1: mã toàn ký tự vô hình cũng là trắng như trên
  // (normalizeOperator đã chuẩn hóa thành null, chốt này giữ
  // fail-closed kể cả khi operator đến từ đường khác).
  if (
    !operator ||
    (isBlankIdentityText(operator.userId) &&
      isBlankIdentityText(operator.userCode))
  ) {
    return null;
  }
  try {
    // Vòng 47 S1 (mẫu web-base-hosp dot-2515, web-cis
    // dot-1640): expire cũng phải có timeout như get — Redis
    // treo ở lệnh expire trước đây treo adopt/return-sso-home
    // vô hạn dù danh tính đã validate xong.
    const refreshed = await withTimeout(
      redis.expire(ssoRedisKey(token), SSO_SESSION_TTL_SECONDS),
      5000,
    );
    // Vòng 47 S1 (mẫu web-base-hosp dot-2701, web-cis
    // dot-1662): expire trả 0 = khóa đã bị xóa giữa get và
    // expire (đăng xuất/đá phiên SSO song song) — token đã
    // chết chắc chắn, không mint phiên BFF từ danh tính vừa
    // đọc. Khác throw/timeout (không biết khóa còn hay mất)
    // vẫn best-effort ở dưới, chốt bằng lần đọc lại.
    if (refreshed === 0) return null;
  } catch {
    // Refresh TTL là best-effort (đúng GetCurrent nhưng không chặn adopt).
  }
  // Vòng 47 S1 (mẫu web-base-hosp dot-2707): expire=1 chưa
  // đủ — khóa bị ghi đè giữa get và expire (SSO đá phiên ghi
  // SIDELINED, hoặc operator khác ghi lại cùng khóa) thì
  // expire vẫn 1 và danh tính vừa đọc đã chết/bị thay, mint
  // từ nó lệch GetCurrent gốc. Đọc lại sau expire: raw phải
  // nguyên vẹn mới tin; đổi/mất/lỗi đọc lại đều fail-closed
  // null (điều hướng sau validate lại từ đầu). Expire
  // throw/timeout vẫn best-effort như cũ nếu raw còn nguyên
  // ở lần đọc lại này.
  let confirm: string | null;
  try {
    confirm = await withTimeout(redis.get(ssoRedisKey(token)), 5000);
  } catch {
    return null;
  }
  if (confirm !== raw) return null;
  return operator;
}

/**
 * Đích redirect sau adopt — luật chung ở lib/safe-next (dot-3395):
 * chỉ path tương đối cùng origin, loại CRLF/khoảng trắng, `/login`
 * vòng lặp và `/api/...`. LoginForm dùng cùng helper này; trước
 * dot-3395 LoginForm đẩy thẳng `?next=` vào router.push nên liên
 * kết đăng nhập vẫn open-redirect được dù route adopt đã chặn.
 */
export const resolveAdoptTarget = resolveSafeNextPath;

/**
 * Dích adopt lấy từ request — theo thứ tự: query `next`, rồi `next` trong
 * URL thô, rồi header `x-adopt-next` do middleware đặt. Cả ba đều qua
 * resolveAdoptTarget (chống open-redirect).
 *
 * Bối cảnh (fix deep link dot-91, đã verify live ở web-or; đã áp cùng
 * fix cho web-pds/web-sett/web-mrqc/web-mrms/web-herp/web-emr/web-base-hosp): middleware rewrite sang
 * `/api/auth/sso-adopt?next=<đường gốc>` làm mất `next` ở
 * `req.nextUrl.searchParams` — deep link rơi về `/` (route handler đọc
 * `req.nextUrl` là URL gốc pre-rewrite). URL thô + header là hai kênh dự
 * phòng độc lập với cơ chế rewrite của Next.js.
 */
export function adoptTargetFromRequest(req: {
  nextUrl: { searchParams: URLSearchParams };
  url: string;
  headers: { get(name: string): string | null };
}): string {
  const fromNextUrl = req.nextUrl.searchParams.get('next');
  if (fromNextUrl) return resolveAdoptTarget(fromNextUrl);
  try {
    const fromRawUrl = new URL(req.url).searchParams.get('next');
    if (fromRawUrl) return resolveAdoptTarget(fromRawUrl);
  } catch {
    // URL thô không parse được — rơi xuống header.
  }
  return resolveAdoptTarget(req.headers.get('x-adopt-next'));
}

type RedisClearClient = Pick<Redis, 'get' | 'eval'>;

/** Danh tính kỳ vọng của người vừa tự đổi mật khẩu thành công. */
export interface SsoOperatorIdentity {
  userId?: string | null;
  userCode?: string | null;
}

/**
 * Vòng 50 S1: giá trị danh tính trong bản Redis theo một trường,
 * gom mọi khóa fold trùng hoa-thường như cờ MustChangePassword —
 * Newtonsoft bind không phân biệt hoa-thường nên hai biến thể lệch
 * nhau là payload mơ hồ. Trả tập mã không trắng đã cắt khoảng
 * trắng bao; giá trị có mặt mà sai kiểu (không phải chuỗi/null)
 * trả null để caller fail-closed, không đoán danh tính.
 */
function redisIdentityValues(
  operator: Record<string, unknown>,
  field: 'userid' | 'usercode',
): Set<string> | null {
  const values = new Set<string>();
  for (const key of Object.keys(operator)) {
    // Vòng 75 S1: biến thể fold mở rộng của danh tính cũng
    // tính — 'user-id' của người khác cạnh UserId khớp là
    // payload mơ hồ, không chứng minh được cùng người.
    if (!operatorKeyMatches(key, field)) continue;
    const value = operator[key];
    if (value === null || value === undefined) continue;
    if (typeof value !== 'string') return null;
    // Vòng 88 S1: mã toàn ký tự vô hình là trắng, không
    // tính là danh tính để khớp xóa cờ của người khác.
    if (!isBlankIdentityText(value)) values.add(value.trim());
  }
  return values;
}

/**
 * Vòng 50 S1: bản Redis có thuộc đúng người kỳ vọng không — cùng
 * luật sameIdentity ở route sso-adopt (vòng 31 S5): userId quyết
 * định khi cả hai phía có, thiếu một phía mới đối chiếu userCode.
 * Danh tính kỳ vọng trắng, bản Redis mơ hồ (hai biến thể hoa-thường
 * lệch nhau) hoặc không đủ cặp trường để chứng minh cùng người đều
 * false: không xóa cờ của người không chứng minh được là chính
 * người vừa đổi mật khẩu.
 *
 * Vòng 99 S1: residual vòng 50 — userId khớp không còn quyết
 * định tuyệt đối khi cả hai phía cùng trình userCode mà hai mã
 * xung đột: snapshot mang userId của người vừa đổi mật khẩu
 * cạnh userCode của người khác là payload mơ hồ hai danh tính,
 * đúng dạng chốt chứng minh cùng người vòng 60/62 ở biên store
 * session từ chối (khớp một trường, không xung đột trường còn
 * lại). Trước đây cờ hạn chế trên snapshot mơ hồ đó vẫn bị xóa
 * qua CAS; nay xung đột userCode fail-closed như xung đột
 * userId, còn khớp một trường khi phía còn lại vắng/trắng giữ
 * nguyên.
 */
function redisOperatorMatchesIdentity(
  operator: Record<string, unknown>,
  expected: SsoOperatorIdentity,
): boolean {
  // Vòng 88 S1: danh tính kỳ vọng toàn ký tự vô hình là
  // trắng như phía Redis ở trên, không tự khớp với nhau.
  const expectedId = isBlankIdentityText(expected.userId)
    ? ''
    : (expected.userId as string).trim();
  const expectedCode = isBlankIdentityText(expected.userCode)
    ? ''
    : (expected.userCode as string).trim();
  if (!expectedId && !expectedCode) return false;
  const redisIds = redisIdentityValues(operator, 'userid');
  const redisCodes = redisIdentityValues(operator, 'usercode');
  if (!redisIds || !redisCodes) return false;
  if (redisIds.size > 1 || redisCodes.size > 1) return false;
  const redisId = [...redisIds][0] ?? '';
  const redisCode = [...redisCodes][0] ?? '';
  if (expectedId && redisId) {
    if (expectedId !== redisId) return false;
    // Vòng 99 S1: userId khớp nhưng userCode cả hai phía
    // cùng trình mà xung đột là snapshot mơ hồ hai danh
    // tính — không chứng minh được cùng người, không xóa cờ.
    return !(expectedCode && redisCode && expectedCode !== redisCode);
  }
  return Boolean(expectedCode && redisCode && expectedCode === redisCode);
}

/**
 * Vòng 28 S2 (MustChangePassword, mẫu hosp dot-2865/2986): tự đổi
 * mật khẩu thành công đã xóa cờ DB; operator SSO trong Redis vẫn
 * mang MustChangePassword=true chụp lúc đăng nhập, lần nhận phiên
 * kế tiếp sẽ hồi sinh phiên hạn chế dù DB đã 0. Xóa cờ ngay trên
 * bản Redis bằng Lua compare-and-set: chỉ ghi khi raw hiện tại
 * đúng bản vừa đọc (đăng xuất/đá phiên ghi SIDELINED hoặc operator
 * khác ghi đè giữa chừng thì không ghi — tuyệt đối không hồi sinh
 * phiên đã chết), KEEPTTL giữ nguyên hạn trượt. Chỉ xóa khi MỌI
 * khóa fold trùng mustchangepassword đều đúng true (xóa hết biến
 * thể hoa-thường, ghi canonical false); giá trị lệch nhau/sai
 * kiểu/thiếu cờ giữ nguyên fail-closed như normalizeOperator.
 * Best-effort: lỗi/race trả false, cờ DB vẫn là nguồn thật và lần
 * đăng nhập SSO kế tiếp operator sạch; session BFF đã xóa riêng.
 *
 * Vòng 50 S1: caller sản xuất (clearMustChangeSession) truyền
 * danh tính kỳ vọng của người vừa đổi mật khẩu — cookie SSO trình
 * kèm có thể thuộc người khác trên máy dùng chung (phiên BFF và
 * phiên SSO độc lập, vòng 31 S5), trước đây cờ của người kia bị
 * xóa oan trong snapshot Redis dù cột DB của họ vẫn bật và lần
 * nhận phiên kế tiếp chỉ được cứu khi enrich authoritative còn
 * hoạt động. Không khớp/không chứng minh được cùng người thì
 * không ghi CAS. Caller trực tiếp không truyền danh tính kỳ vọng
 * giữ hợp đồng vòng 28 S2.
 */
export async function clearSsoMustChangePassword(
  token: string | undefined | null,
  client?: RedisClearClient,
  expectedIdentity?: SsoOperatorIdentity,
): Promise<boolean> {
  // Vòng 30 S5: cùng cổng dạng GUID như validateSsoToken —
  // đường ghi CAS này cũng không được chạm khóa OHIS ngoài họ
  // phiên SSO dù giá trị khóa đó giống operator.
  if (!token || !SSO_TOKEN_GUID_RE.test(token)) return false;
  let redis: RedisClearClient;
  try {
    redis = client ?? redisClient();
  } catch {
    return false;
  }
  let raw: string | null;
  try {
    raw = await withTimeout(redis.get(ssoRedisKey(token)), 5000);
  } catch {
    return false;
  }
  if (!raw || raw === 'SIDELINED') return false;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return false;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false;
  const operator = parsed as Record<string, unknown>;
  // Vòng 50 S1: đối chiếu danh tính trước khi xét cờ/ghi CAS —
  // bản Redis của người khác giữ nguyên cờ hạn chế của họ.
  if (
    expectedIdentity !== undefined &&
    !redisOperatorMatchesIdentity(operator, expectedIdentity)
  ) {
    return false;
  }
  // Vòng 75 S1: xóa hết biến thể fold mở rộng của cờ —
  // biến thể true còn sót cạnh canonical false vừa ghi sẽ
  // làm lần nhận phiên kế tiếp mơ hồ/hạn chế trở lại.
  const flagKeys = Object.keys(operator).filter(
    (key) => operatorKeyMatches(key, 'mustchangepassword'),
  );
  if (
    flagKeys.length === 0 ||
    !flagKeys.every((key) => operator[key] === true)
  ) {
    return false;
  }
  const cleaned: Record<string, unknown> = { ...operator };
  for (const key of flagKeys) delete cleaned[key];
  const next = JSON.stringify({ ...cleaned, MustChangePassword: false });
  try {
    const result = await withTimeout(
      redis.eval(
        "local raw = redis.call('GET', KEYS[1]) " +
          "if raw ~= ARGV[1] then return 0 end " +
          "redis.call('SET', KEYS[1], ARGV[2], 'KEEPTTL') return 1",
        1,
        ssoRedisKey(token),
        raw,
        next,
      ),
      5000,
    );
    return result === 1;
  } catch {
    return false;
  }
}
