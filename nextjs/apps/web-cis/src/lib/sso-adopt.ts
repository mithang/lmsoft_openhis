import Redis from 'ioredis';
import { OperatorModelSchema, type OperatorModel } from '@his-next/shared-types';
import { redisPassword, redisUrl } from './env';
import { firstNonBlank, normalizeOptBool, resolveSafeNextPath } from './text-normalize';

/**
 * Nhận phiên SSO .NET (dot-87, UALogin portal CIS — theo mẫu dot-84 đã
 * merge ở web-sso. CHỈ THÊM route nhận phiên, không đổi kiến trúc SSO:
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
 * Redis-trực-tiếp) và đúng hợp đồng UA OHIS:<guid>.
 *
 * Chỉ chạy ở Node runtime (route handler) — KHÔNG import từ middleware
 * (edge runtime không có node:net).
 */

/** TTL trượt của phiên SSO — OperatorProvider._LoginStatusKeepMinute = 30. */
export const SSO_SESSION_TTL_SECONDS = 1800;
/** Tiền tố key Redis của phiên — RedisKey.OriginKeyPrefix. */
export const REDIS_KEY_PREFIX = 'OHIS';

export function ssoRedisKey(token: string): string {
  // dot-1597: token cookie đệm trim — key Redis không mang đệm.
  return `${REDIS_KEY_PREFIX}:${token.trim()}`;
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
  // dot-1662: timer timeout không được xóa từng giữ event loop
  // thêm 5s sau mỗi adopt thành công.
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    p,
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('Redis timeout')), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}

/**
 * Map OperatorModel JSON PascalCase (Newtonsoft serialize từ C#) sang
 * camelCase theo OperatorModelSchema. Field nào không có thì null/undefined
 * (schema cho phép) — không bịa giá trị.
 */
export function normalizeOperator(raw: unknown): OperatorModel | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  // dot-1578: field đệm trim, chỉ-khoảng-trắng -> null; mảng mã bỏ
  // phần tử trắng (role đệm từng không khớp menu theo vai trò).
  // dot-1652: UserId/UserCode/role id số từ Redis từng thành null/
  // bị lọc mất nên adopt từ chối phiên thật/menu rỗng vai trò;
  // cờ admin dạng 1/'true' của serializer khác cũng là boolean thật.
  const asStr = (v: unknown): string | null => {
    if (typeof v === 'number') return Number.isFinite(v) ? String(v) : null;
    if (typeof v !== 'string') return null;
    const s = v.trim();
    return s === '' ? null : s;
  };
  const asStrArr = (v: unknown): string[] | null => {
    // dot-1662: roleIdList dạng 1 mã vô hướng (serializer khác)
    // từng thành null làm menu rỗng vai trò như mảng bị mất.
    const list = Array.isArray(v) ? v : v === null || v === undefined ? null : [v];
    return list
      ? [...new Set(list.map((x) => asStr(x)).filter((x): x is string => x !== null))]
      : null;
  };
  // dot-1756: cờ admin ' 01 '/'+1'/'1.0'/'-0' là boolean thật như
  // optBool dot-1756; lạ/thiếu -> undefined như cũ.
  const asBool = (v: unknown): boolean | undefined =>
    normalizeOptBool(v) ?? undefined;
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
  // dot-1989: token null/undefined (cookie thiếu) từng vỡ .trim() —
  // coi như không có token, không gọi Redis.
  const cleanToken = (token ?? '').trim();
  if (!cleanToken) return null;
  const redis = client ?? redisClient();
  let raw: string | null;
  try {
    raw = await withTimeout(redis.get(ssoRedisKey(cleanToken)), 5000);
  } catch {
    return null;
  }
  if (!raw || raw.trim() === 'SIDELINED') return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  const operator = normalizeOperator(parsed);
  // dot-1578: UserId/UserCode chỉ-khoảng-trắng coi như thiếu như rỗng.
  if (!operator || !firstNonBlank(operator.userId, operator.userCode)) return null;
  try {
    // dot-1640: expire treo từng treo cả adopt dù get đã có timeout.
    const refreshed = await withTimeout(
      redis.expire(ssoRedisKey(cleanToken), SSO_SESSION_TTL_SECONDS),
      5000,
    );
    // dot-1662: key bị xóa/đá (SIDELINED) giữa get và expire thì
    // expire trả 0 — phiên cũ không còn sống, không mint session.
    if (refreshed === 0) return null;
  } catch {
    // Refresh TTL là best-effort (đúng GetCurrent nhưng không chặn adopt).
  }
  return operator;
}

/**
 * Đích redirect sau adopt — CHỈ cho path tương đối cùng origin.
 * `/`, `/workspace`, `/quan-tri/menu?x=1` được; `https://...`, `//evil`,
 * backslash, chuỗi rỗng → `/`. (LoginForm dùng `?next=` sẵn có nên giữ
 * đúng luật này để không mở open-redirect qua route adopt.)
 */
export function resolveAdoptTarget(next: string | null | undefined): string {
  // dot-1578: luật dùng chung text-normalize (trim đệm quanh path
  // thật; LoginForm dùng cùng luật chống open-redirect).
  return resolveSafeNextPath(next);
}

/**
 * Dích adopt lấy từ request — theo thứ tự: query `next`, rồi `next` trong
 * URL thô, rồi header `x-adopt-next` do middleware đặt. Cả ba đều qua
 * resolveAdoptTarget (chống open-redirect).
 *
 * Bối cảnh (parent verify 2026-12-13): middleware rewrite sang
 * `/api/auth/sso-adopt?next=<đường gốc>` làm mất `next` ở
 * `req.nextUrl.searchParams` — deep link rơi về `/` trên cả web-sso
 * (/workspace) và web-cis (/dang-ky-kham), dù gọi thẳng adopt URL với
 * `?next=` thì giữ đúng. URL thô + header là hai kênh dự phòng độc lập
 * với cơ chế rewrite của Next.js.
 */
export function adoptTargetFromRequest(req: {
  nextUrl: { searchParams: URLSearchParams };
  url: string;
  headers: { get(name: string): string | null };
}): string {
  // dot-1607: next chỉ-khoảng-trắng ở kênh trước không chặn kênh dự
  // phòng phía sau (trước đây truthy nên deep-link thật ở header bị bỏ, về '/').
  // dot-1619: next không an toàn (URL ngoài, //evil, backslash, ký tự
  // điều khiển) ở kênh trước cũng không chặn deep-link hợp lệ ở kênh
  // dự phòng — mỗi kênh vẫn qua resolveAdoptTarget riêng, không nới guard.
  const channelTarget = (v: string | null | undefined): string | null => {
    const raw = firstNonBlank(v);
    if (!raw) return null;
    const resolved = resolveAdoptTarget(raw);
    return resolved === '/' && raw !== '/' ? null : resolved;
  };
  const fromNextUrl = channelTarget(req.nextUrl.searchParams.get('next'));
  if (fromNextUrl) return fromNextUrl;
  try {
    const fromRawUrl = channelTarget(new URL(req.url).searchParams.get('next'));
    if (fromRawUrl) return fromRawUrl;
  } catch {
    // URL thô không parse được — rơi xuống header.
  }
  return resolveAdoptTarget(req.headers.get('x-adopt-next'));
}
