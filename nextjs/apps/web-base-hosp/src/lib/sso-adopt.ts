import Redis from 'ioredis';
import { OperatorModelSchema, type OperatorModel } from '@his-next/shared-types';
import { redisPassword, redisUrl } from './env';
import { foldUaCaseKey } from './legacy-route-redirects';
// Đích adopt dùng chung với LoginForm (client) — helper thuần ở
// login-target.ts (file này server-only vì ioredis); re-export giữ
// nguyên đường import cũ của route/test.
export { adoptTargetFromRequest, resolveAdoptTarget } from './login-target';

/**
 * Nhận phiên SSO .NET (dot-95, UALogin — CHỈ THÊM route nhận phiên,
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
 * HOSP .NET CÓ UALogin thật — `Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/
 * Controllers/LoginController.cs:67` (`UALogin(string access_token,
 * string returnUrl)`, NX2-002): `access_token` CHÍNH LÀ khóa phiên SSO
 * trong Redis Db 0 — đọc `RedisHelper.GetString(access_token)`, từ chối
 * `SIDELINED`, deserialize `OperatorModel`, kiểm tra `UserId`/`UserCode`
 * (chỉ cần một trong hai non-empty) rồi `AddCurrent`, returnUrl chỉ qua
 * `Url.IsLocalUrl`. Khác CIS/EMR/OR (đổi token qua UAUserInfoGetAPI ngoài
 * không cấu hình nên nhánh đó chết) — giống MRMS: mint trực tiếp từ Redis.
 * Ghi chú cũ trong ROUTE-INVENTORY.md ("nhận phiên SSO cần GetUserInfo
 * JWT, BLOCKED-JWT") là sai — đã sửa trong vòng này.
 *
 * Chỉ chạy ở Node runtime (route handler) — KHÔNG import từ middleware
 * (edge runtime không có node:net).
 */

/** TTL trượt của phiên SSO — OperatorProvider._LoginStatusKeepMinute = 30. */
export const SSO_SESSION_TTL_SECONDS = 1800;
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

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    p,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Hết thời gian chờ Redis')), ms),
    ),
  ]);
}

/**
 * Map OperatorModel JSON PascalCase (Newtonsoft serialize từ C#) sang
 * camelCase theo OperatorModelSchema. Field thiếu/null thì null/undefined
 * (schema cho phép) — không bịa giá trị; field có mặt sai kiểu thì
 * reject cả operator (dot-2475, xem trong hàm).
 */
export function normalizeOperator(raw: unknown): OperatorModel | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  // dot-2475 typed fail-closed: field CÓ MẶT (khác null/undefined) mà
  // sai kiểu Newtonsoft (string/bool/List<string>) là payload hỏng ->
  // reject cả operator, không drop âm thầm từng field (trước đây
  // UserId:number bị thành null, IsRoot:"true"/1 thành undefined,
  // RoleIdList trộn số bị lọc mất phần tử — phiên vẫn được mint từ
  // danh tính đã bị sửa). Chuỗi toàn khoảng trắng coi như trống -> null
  // (đúng IsNullOrWhiteSpace của UALogin/GetCurrent gốc; field trắng
  // như TopOrganizeId không được lọt xuống envelope OrganizeId).
  let malformed = false;
  // dot-2976 (r170 UALogin case-variant): Newtonsoft gốc
  // DeserializeObject<OperatorModel> khớp tên property
  // OrdinalIgnoreCase — payload field khác hoa/thường (userid,
  // isroot, mustchangepassword) vẫn bind ở gốc, Next trước đây
  // đọc exact PascalCase nên identity variant mất oan và cờ
  // quyền variant sai kiểu bị lờ thay vì reject. Nay khớp fold
  // như gốc, chặt hơn ở trùng lặp: cùng field khác case mà giá
  // trị KHÁC nhau là mơ hồ -> malformed reject cả operator,
  // không chọn bừa theo thứ tự khóa như Newtonsoft.
  const byFoldedKey = new Map<string, unknown[]>();
  for (const [key, value] of Object.entries(o)) {
    const folded = foldUaCaseKey(key);
    const list = byFoldedKey.get(folded);
    if (list) list.push(value);
    else byFoldedKey.set(folded, [value]);
  }
  const field = (name: string): unknown => {
    const values = byFoldedKey.get(foldUaCaseKey(name));
    if (!values || values.length === 0) return undefined;
    const first = values[0];
    const same = values.every(
      (v) => v === first || JSON.stringify(v) === JSON.stringify(first),
    );
    if (!same) {
      malformed = true;
      return undefined;
    }
    return first;
  };
  const asStr = (v: unknown): string | null => {
    if (v === null || v === undefined) return null;
    if (typeof v !== 'string') { malformed = true; return null; }
    return v.trim() ? v : null;
  };
  const asStrArr = (v: unknown): string[] | null => {
    if (v === null || v === undefined) return null;
    if (!Array.isArray(v) || v.some((x) => typeof x !== 'string' || !x.trim())) {
      malformed = true;
      return null;
    }
    return v as string[];
  };
  const asBool = (v: unknown): boolean | undefined => {
    if (v === null || v === undefined) return undefined;
    if (typeof v !== 'boolean') { malformed = true; return undefined; }
    return v;
  };
  const candidate = {
    userId: asStr(field('UserId')),
    staffId: asStr(field('StaffId')),
    userCode: asStr(field('UserCode')),
    rygh: asStr(field('rygh')),
    userName: asStr(field('UserName')),
    departmentCode: asStr(field('DepartmentCode')),
    yfbmCodeList: asStrArr(field('yfbmCodeList')),
    roleIdList: asStrArr(field('RoleIdList')),
    roleCodeList: asStrArr(field('RoleCodeList')),
    isHospAdministrator: asBool(field('IsHospAdministrator')),
    isAdministrator: asBool(field('IsAdministrator')),
    isRoot: asBool(field('IsRoot')),
    loginIPAddress: asStr(field('LoginIPAddress')),
    loginIPAddressName: asStr(field('LoginIPAddressName')),
    // dot-2515: LoginTime (DateTime? trong OperatorModel.cs) là field
    // 22/22 còn thiếu — trước đây có mặt sai kiểu (số/object) bị bỏ
    // qua âm thầm, phiên vẫn mint; nay typed fail-closed như các
    // field khác, chuỗi ISO giữ nguyên qua passthrough của schema.
    loginTime: asStr(field('LoginTime')),
    topOrganizeId: asStr(field('TopOrganizeId')),
    organizeId: asStr(field('OrganizeId')),
    appId: asStr(field('AppId')),
    departmentName: asStr(field('DepartmentName')),
    token: asStr(field('token')),
    access_token: asStr(field('access_token')),
    needChooseOrgFlag: asBool(field('NeedChooseOrgFlag')),
    // dot-2865 (X-26): cờ phiên hạn chế buộc đổi mật khẩu từ
    // OperatorModel.MustChangePassword; sai kiểu -> malformed
    // fail-closed như các cờ quyền (không đoán 'true'/1).
    mustChangePassword: asBool(field('MustChangePassword')),
  };
  if (malformed) return null;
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
  if (!token || !token.trim()) return null;
  // dot-2691: khởi tạo client cũng trong try — thiếu/sai REDIS_URL
  // (redisUrl throw) phải trả null đúng hợp đồng "null khi lỗi",
  // không throw làm caller không bọc try (return-sso-home) 500 thay
  // vì hủy session BFF + redirect như A096.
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
  if (!operator || (!operator.userId && !operator.userCode)) return null;
  try {
    // dot-2515: expire cũng phải có timeout như get — Redis treo ở
    // lệnh expire trước đây treo adopt vô hạn dù danh tính đã validate.
    const refreshed = await withTimeout(
      redis.expire(ssoRedisKey(token), SSO_SESSION_TTL_SECONDS),
      5000,
    );
    // dot-2701: expire trả 0 = key đã bị xóa giữa get và expire
    // (SSO logout/đá phiên song song) — token đã chết chắc chắn,
    // không mint/giữ phiên BFF từ danh tính vừa đọc. Khác throw/
    // timeout (không biết key còn hay mất) vẫn best-effort ở dưới.
    if (refreshed === 0) return null;
  } catch {
    // Refresh TTL là best-effort (đúng GetCurrent nhưng không chặn adopt).
  }
  // dot-2707: expire=1 chưa đủ — key bị GHI ĐÈ giữa get và expire
  // (SSO đá phiên ghi SIDELINED, hoặc operator khác ghi lại cùng key)
  // thì expire vẫn 1 và danh tính vừa đọc đã chết/bị thay, mint/giữ
  // grace từ nó lệch GetCurrent gốc. GET lại sau expire: raw phải
  // nguyên vẹn mới tin; đổi/mất/lỗi đọc lại đều fail-closed null
  // (request sau validate lại từ đầu, phiên gốc-SSO còn grace
  // dot-2670 nên Redis chớp tắt không đá oan ngay). Expire throw vẫn
  // best-effort như cũ NẾU raw còn nguyên ở lần đọc lại này.
  let confirm: string | null;
  try {
    confirm = await withTimeout(redis.get(ssoRedisKey(token)), 5000);
  } catch {
    return null;
  }
  if (confirm !== raw) return null;
  return operator;
}

type RedisClearClient = Pick<Redis, 'get' | 'eval'>;

/**
 * dot-2865 (X-26): tự đổi mật khẩu thành công đã xóa cờ DB; operator
 * SSO trong Redis vẫn mang MustChangePassword=true chụp lúc login,
 * revalidate/adopt kế tiếp sẽ hồi sinh phiên hạn chế dù DB đã 0.
 * Xóa cờ ngay trên bản Redis bằng Lua compare-and-set: chỉ ghi khi
 * raw hiện tại đúng bản vừa đọc (SSO logout/đá phiên ghi SIDELINED
 * hoặc operator khác ghi đè giữa chừng thì không ghi — tuyệt đối
 * không hồi sinh phiên đã chết), KEEPTTL giữ nguyên hạn trượt.
 * Best-effort: lỗi/race trả false, cờ DB vẫn là nguồn thật và lần
 * login SSO kế tiếp operator sạch; BFF session local đã xóa riêng.
 */
export async function clearSsoMustChangePassword(
  token: string,
  client?: RedisClearClient,
): Promise<boolean> {
  if (!token || !token.trim()) return false;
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
  // dot-2986 (r171 residual): normalizeOperator dot2976 bind field
  // case-variant như Newtonsoft gốc, nhưng hàm này trước đây chỉ
  // đọc/ghi khóa PascalCase — payload mustchangepassword:true
  // không được xóa cờ (phiên hạn chế hồi sinh sau đổi mật khẩu),
  // trùng hai case cùng true bị ghi false một khóa để lại true
  // khóa kia làm normalizeOperator reject cả operator. Chỉ xóa
  // khi MỌI khóa fold trùng đều đúng true (xóa hết variant, ghi
  // canonical false); giá trị lệch nhau/sai kiểu/thiếu cờ giữ
  // nguyên fail-closed như normalizeOperator, không tự sửa payload
  // mơ hồ thành operator hợp lệ.
  const flagKeys = Object.keys(operator).filter(
    (key) => foldUaCaseKey(key) === 'mustchangepassword',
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
