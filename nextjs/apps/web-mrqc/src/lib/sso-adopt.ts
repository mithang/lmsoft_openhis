import Redis from 'ioredis';
import { OperatorModelSchema, type OperatorModel } from '@his-next/shared-types';
import { redisPassword, redisUrl } from './env';
import { resolveAdoptTarget } from './redirect-target';
import { hasOperatorIdentity } from './session';

export { resolveAdoptTarget } from './redirect-target';

/**
 * Nhận phiên SSO .NET (dot-90, UALogin thí điểm — CHỈ THÊM route nhận phiên,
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
 * Chỉ chạy ở Node runtime (route handler) — KHÔNG import từ middleware
 * (edge runtime không có node:net).
 */

/** TTL trượt của phiên SSO — OperatorProvider._LoginStatusKeepMinute = 30. */
export const SSO_SESSION_TTL_SECONDS = 1800;
/**
 * Vòng 27 S1 (mẫu web-base-web vòng 30 S5): token SSO thật luôn
 * là GUID có gạch nối (OperatorProvider.AddCurrent:
 * Guid.NewGuid().ToString()). Trước đây mọi chuỗi cookie không
 * rỗng đều thành hậu tố khóa `OHIS:<token>` nên cookie tự chế ở
 * endpoint nhận phiên không cần xác thực trỏ được tới khóa OHIS
 * ngoài họ phiên trong cùng namespace Redis dùng chung
 * (Clinic:Token, list:Token_WithUser_..., TreatedRoom:<org>,
 * Org_<org>:SSOAuthUser...): khóa chứa JSON giống operator là
 * được nhận phiên, expire() còn gia hạn TTL của khóa lạ. Nay
 * token sai dạng GUID bị từ chối như hết hạn trước khi chạm
 * Redis; GUID hoa/thường đều qua cổng dạng nhưng tra khóa
 * nguyên văn (khóa Redis phân biệt hoa-thường nên bản viết khác
 * tự trượt như phía .NET). Không trim/gỡ ngoặc — GUID thật
 * không chứa khoảng trắng hay ngoặc nhọn.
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

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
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
    // KHÔNG giữ `token`/`access_token` của phiên SSO vào operator lưu trong
    // session store BFF (dot-513 carry 2, dot-529): rg toàn web-mrqc không
    // nơi nào đọc operator.token/access_token — JWT upstream do user-token/
    // mrqc-api tự mint/cache riêng, validateSsoToken dùng token cookie SSO
    // trực tiếp. Strip ngay khi adopt, tránh credential sống thêm trong store.
    needChooseOrgFlag: asBool(o['NeedChooseOrgFlag']),
  };
  const parsed = OperatorModelSchema.safeParse(candidate);
  return parsed.success ? parsed.data : null;
}

/**
 * Validate token SSO: đọc `OHIS:<token>` từ Redis, kiểm tra SIDELINED +
 * UserId/UserCode (đúng GetCurrent), refresh TTL 30 phút rồi đọc lại
 * xác nhận khóa chưa bị xóa/ghi đè trong lúc refresh (vòng 29 S1).
 * Trả OperatorModel đầy đủ khi hợp lệ, null khi không có/hết hạn/bị đá/lỗi.
 * `client` chỉ để test chích fake Redis — production dùng client thật.
 */
export async function validateSsoToken(
  token: string | undefined | null,
  client?: RedisReader,
): Promise<OperatorModel | null> {
  // Vòng 27 S1: cổng dạng GUID trước mọi truy cập Redis —
  // token sai dạng không được GET/EXPIRE khóa OHIS lạ.
  if (!token || !SSO_TOKEN_GUID_RE.test(token)) return null;
  let redis: RedisReader;
  let raw: string | null;
  try {
    // Vòng 28 S1: lấy client thật cũng phải nằm trong try —
    // thiếu REDIS_URL thì redisUrl() ném, REDIS_URL sai dạng
    // thì constructor ioredis ném Invalid URL, đều đồng bộ
    // trước GET. Ngoài try, hai lỗi cấu hình này vỡ hợp đồng
    // "null khi lỗi" của hàm (route về form login) và chỉ còn
    // try/catch của route đỡ; nay adopt thất bại êm như Redis
    // lỗi lệnh. Client chích vào (test) không chạm cấu hình.
    redis = client ?? redisClient();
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
  // Vòng 7 S1: UserId/UserCode toàn khoảng trắng/ký tự vô hình là
  // trắng danh tính như vắng mặt — kiểm falsy cũ cho qua rồi còn
  // refresh TTL Redis giữ bản ghi trắng sống; dùng chung luật
  // hasOperatorIdentity với chốt mint phiên (session.ts).
  if (!operator || !hasOperatorIdentity(operator)) return null;
  try {
    // Vòng 25 S1: refresh TTL phải chịu cùng timeout 5 giây
    // như GET — trước đây await trần nên Redis treo ở EXPIRE
    // (kết nối nửa sống sau khi GET đã xong) làm adopt treo
    // vô hạn dù ghi là best-effort; quá hạn thì bỏ qua refresh.
    const refreshed = await withTimeout(
      redis.expire(ssoRedisKey(token), SSO_SESSION_TTL_SECONDS),
      5000,
    );
    // Vòng 29 S1 (mẫu web-base-web vòng 47 S1, web-base-hosp
    // dot-2701): EXPIRE trả 0 = khóa đã bị xóa giữa GET và
    // EXPIRE (đăng xuất/đá phiên SSO song song) — token đã
    // chết chắc chắn, không mint phiên BFF từ danh tính vừa
    // đọc. Khác throw/timeout (chưa biết khóa còn hay mất)
    // vẫn best-effort ở dưới, chốt bằng lần đọc lại.
    if (refreshed === 0) return null;
  } catch {
    // Refresh TTL là best-effort (đúng GetCurrent nhưng không chặn adopt).
  }
  // Vòng 29 S1 (mẫu web-base-hosp dot-2707): EXPIRE=1 chưa
  // đủ — khóa bị ghi đè giữa GET và EXPIRE (SSO đá phiên ghi
  // SIDELINED, hoặc operator khác ghi lại cùng khóa) thì
  // EXPIRE vẫn 1 và danh tính vừa đọc đã chết/bị thay, mint
  // từ nó lệch GetCurrent gốc, còn gia hạn TTL cho bản ghi
  // SIDELINED. Đọc lại sau EXPIRE (cùng timeout 5 giây): raw
  // phải nguyên vẹn mới tin; đổi/mất/lỗi đọc lại đều
  // fail-closed null, route về form login thay vì mint.
  // EXPIRE throw/timeout vẫn best-effort như vòng 25 nếu raw
  // còn nguyên ở lần đọc lại này.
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
