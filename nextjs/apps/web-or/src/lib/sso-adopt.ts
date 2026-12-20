import Redis from 'ioredis';
import { OperatorModelSchema, type OperatorModel } from '@his-next/shared-types';
import { redisPassword, redisUrl } from './env';

/**
 * Nhận phiên SSO .NET (dot-91, UALogin cho portal OR — theo mẫu dot-84 đã
 * chốt và merge ở web-sso, đã áp dụng ở dot-87 CIS / dot-88 PDS / dot-89
 * Sett / dot-90 MRQC. CHỈ THÊM route nhận phiên, không đổi kiến trúc SSO:
 * SSO 5208 + CheckPwd + phiên Redis + cookie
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
 * Redis-trực-tiếp) và đúng hợp đồng UA OHIS:<guid> — và đúng cả UALogin
 * .NET thật của OR (`LoginController.cs:53`: `RedisHelper.GetString`,
 * từ chối `SIDELINED`, deserialize OperatorModel).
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
      setTimeout(() => reject(new Error('Redis timeout')), ms),
    ),
  ]);
}

/**
 * Map OperatorModel JSON PascalCase (Newtonsoft serialize từ C#) sang
 * camelCase theo OperatorModelSchema. Field nào không có thì null/undefined
 * (schema cho phép) — không bịa giá trị.
 */
export function normalizeOperator(raw: unknown): OperatorModel | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const asStr = (v: unknown): string | null => (typeof v === 'string' ? v : null);
  const asStrArr = (v: unknown): string[] | null =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : null;
  const asBool = (v: unknown): boolean | undefined =>
    typeof v === 'boolean' ? v : undefined;
  const candidate = {
    userId: asStr(o['UserId']),
    staffId: asStr(o['StaffId']),
    userCode: asStr(o['UserCode']),
    rygh: asStr(o['rygh']),
    userName: asStr(o['UserName']),
    departmentCode: asStr(o['DepartmentCode']),
    yfbmCodeList: asStrArr(o['yfbmCodeList']),
    roleIdList: asStrArr(o['RoleIdList']),
    roleCodeList: asStrArr(o['RoleCodeList']),
    isHospAdministrator: asBool(o['IsHospAdministrator']),
    isAdministrator: asBool(o['IsAdministrator']),
    isRoot: asBool(o['IsRoot']),
    loginIPAddress: asStr(o['LoginIPAddress']),
    loginIPAddressName: asStr(o['LoginIPAddressName']),
    topOrganizeId: asStr(o['TopOrganizeId']),
    organizeId: asStr(o['OrganizeId']),
    appId: asStr(o['AppId']),
    departmentName: asStr(o['DepartmentName']),
    token: asStr(o['token']),
    access_token: asStr(o['access_token']),
    needChooseOrgFlag: asBool(o['NeedChooseOrgFlag']),
  };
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
  // dot-1845: token cookie đệm khoảng trắng tra key OHIS:' <guid> '
  // trượt phiên sống; token toàn khoảng trắng vẫn gọi Redis oan.
  // GUID thật không chứa khoảng trắng -> trim trước khi tra/refresh.
  const cleanToken = token?.trim();
  if (!cleanToken) return null;
  const redis = client ?? redisClient();
  let raw: string | null;
  try {
    raw = await withTimeout(redis.get(ssoRedisKey(cleanToken)), 5000);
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
  // dot-1845: UserId/UserCode toàn khoảng trắng truthy qua guard cũ
  // -> mint session BFF danh tính trắng (downstream trim thành
  // undefined); cả hai trắng coi như thiếu như GetCurrent.
  if (!operator || (!operator.userId?.trim() && !operator.userCode?.trim())) return null;
  try {
    await redis.expire(ssoRedisKey(cleanToken), SSO_SESSION_TTL_SECONDS);
  } catch {
    // Refresh TTL là best-effort (đúng GetCurrent nhưng không chặn adopt).
  }
  return operator;
}

/**
 * Đích redirect sau adopt — CHỈ cho path tương đối cùng origin.
 * `/`, `/lich-mo`, `/phong-mo?x=1` được; `https://...`, `//evil`,
 * backslash, chuỗi rỗng → `/`. (LoginForm dùng `?next=` sẵn có nên giữ
 * đúng luật này để không mở open-redirect qua route adopt.)
 */
export function resolveAdoptTarget(next: string | null | undefined): string {
  if (!next) return '/';
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/';
  return next;
}
