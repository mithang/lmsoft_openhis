import { createHash } from 'node:crypto';
import Redis from 'ioredis';
import { OperatorModelSchema, type OperatorModel } from '@his-next/shared-types';
import { redisPassword, redisUrl } from './env';
import { resolveAdoptTarget } from './redirect-target';
import {
  edgeTrimmedIdentityFieldOrNull,
  normalizedIdentityCodeList,
  normalizedIdentityFieldOrNull,
} from './user-token';
import {
  createSession,
  destroySession,
  destroySessionsByOperatorIdentity,
  getSession,
  hasInvisibleIdentityCharMidString,
  hasOperatorIdentity,
  isBlankIdentityText,
  resolvePresentedSessionId,
} from './session';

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

let _client: { url: string; password: string; client: Redis } | null = null;

/**
 * Client Redis lười kết nối (singleton theo process BFF).
 * Vòng 52 S1 (residual vòng 42–43): singleton khóa theo cấu
 * hình Redis hiện tại như client AuthCenter/Manage/MRQC khóa
 * theo host — trước đây client tạo một lần rồi trả lại mãi nên
 * đổi REDIS_URL/REDIS_PASSWORD trong lúc tiến trình còn chạy
 * (chuyển máy Redis, xoay mật khẩu) thì validate/revoke vẫn
 * đọc và DEL trên Redis cũ (token ở Redis mới không thu hồi
 * được khi đăng xuất, phiên ở Redis cũ vẫn adopt được), gỡ
 * hẳn REDIS_URL cũng không fail-closed vì đường cache-hit
 * không đọc env. Nay đọc cấu hình trước khi xét client đã
 * tạo (thiếu REDIS_URL thì redisUrl() ném, validate/revoke
 * fail-closed như vòng 28); đổi URL/mật khẩu thì tạo client
 * mới rồi ngắt client cũ để không rò socket/kết nối lại Redis
 * cũ — lệnh đang bay trên client cũ bị từ chối và rơi vào
 * fail-closed sẵn có của validate/revoke. Constructor ném
 * (URL sai dạng) thì không ghi đè client đã tạo, lần gọi sau
 * vẫn lệch cấu hình và ném tiếp, không lùi về Redis cũ.
 */
export function redisClient(): Redis {
  const url = redisUrl();
  const password = redisPassword();
  if (_client?.url !== url || _client?.password !== password) {
    const previous = _client?.client;
    const client = new Redis(url, {
      password: password || undefined,
      lazyConnect: true,
      connectTimeout: 5000,
      maxRetriesPerRequest: 1,
    });
    // ioredis ném 'error' không có listener sẽ crash process — nuốt ở đây,
    // lỗi lệnh vẫn trả về qua promise để route xử lý (về form login).
    client.on('error', () => {});
    _client = { url, password, client };
    previous?.disconnect();
  }
  return _client.client;
}

/**
 * Vòng 82 S1: `mget`/`eval` tùy chọn trong type để fake Redis
 * cũ trong test (chỉ get/expire/del, gồm mock ioredis) vẫn
 * hợp lệ — client production là ioredis thật luôn có cả hai.
 * Thiếu `mget` thì chỉ mốc trong bộ nhớ vòng 81 áp dụng như
 * cũ; thiếu `eval` thì mốc đăng xuất vào hàng chờ ghi lại
 * vòng 83 thay vì bỏ qua hẳn. Client có `mget` mà đọc
 * lỗi/hỏng thì fail-closed ở
 * isSsoOperatorBlockedByPersistedLogout.
 */
type RedisMget = (...keys: string[]) => Promise<(string | null)[]>;
type RedisEval = (
  script: string,
  numKeys: number,
  ...args: (string | number)[]
) => Promise<unknown>;
/**
 * Vòng 85 S1: `set` tùy chọn cùng lý do như `mget`/`eval`
 * trên — ghi dấu thu hồi bền vững bằng một lệnh SET PX nguyên
 * tử (khóa theo vân tay duy nhất, không cần Lua so mốc như
 * mốc đăng xuất); client thiếu `set` thì dấu nằm trong hàng
 * chờ ghi lại thay vì bỏ qua hẳn.
 */
type RedisSet = (
  key: string,
  value: string,
  mode: 'PX',
  ttlMs: number,
) => Promise<unknown>;

type RedisReader = Pick<Redis, 'get' | 'expire'> & {
  mget?: RedisMget;
  // Vòng 83 S1: validate còn dùng `eval` của cùng client để
  // ghi lại mốc đăng xuất đang chờ bền vững (xem
  // flushPendingLogoutPersistence) trước chốt chặn mốc.
  // Vòng 85 S1: `set` ghi lại dấu thu hồi token đang chờ.
  eval?: RedisEval;
  set?: RedisSet;
};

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
  // Vòng 69 S1 (residual vòng 68): danh sách mã danh tính
  // chuẩn hóa ngay tại cửa nạp phiên — asStrArr cũ chỉ lọc
  // kiểu chuỗi nên mã trắng/vô hình/bẩn giữa chuỗi, mã kẹp
  // đệm và trùng lặp nằm nguyên trong snapshot; consumer
  // đầu tiên đọc roleCodeList/yfbmCodeList sẽ tin mã
  // trắng/lookalike như mã thật. Null/không phải mảng giữ
  // null như cũ, mảng toàn bẩn thành [] fail-closed.
  const asCodeList = (v: unknown): string[] | null =>
    Array.isArray(v) ? normalizedIdentityCodeList(v) : null;
  const asBool = (v: unknown): boolean | undefined =>
    typeof v === 'boolean' ? v : undefined;
  // Vòng 72 S1 (residual vòng 69): trường danh tính vô hướng
  // chuẩn hóa ngay tại cửa nạp như danh sách mã — asStr cũ giữ
  // nguyên đệm hai đầu/trắng/bẩn giữa chuỗi trong snapshot.
  // Trường chính userId/userCode/rygh chỉ bỏ đệm hai đầu (bẩn
  // giữa chuỗi giữ nguyên để hasOperatorIdentity vòng 15/17 từ
  // chối cả phiên), trường phụ trắng/bẩn giữa chuỗi thành null
  // fail-closed; sai kiểu vẫn null như asStr cũ.
  const asPrimaryField = (v: unknown): string | null =>
    edgeTrimmedIdentityFieldOrNull(asStr(v));
  const asScalarField = (v: unknown): string | null =>
    normalizedIdentityFieldOrNull(asStr(v));
  const candidate = {
    userId: asPrimaryField(o['UserId']),
    staffId: asScalarField(o['StaffId']),
    userCode: asPrimaryField(o['UserCode']),
    rygh: asPrimaryField(o['rygh']),
    userName: asScalarField(o['UserName']),
    departmentCode: asScalarField(o['DepartmentCode']),
    yfbmCodeList: asCodeList(o['yfbmCodeList']),
    roleIdList: asCodeList(o['RoleIdList']),
    roleCodeList: asCodeList(o['RoleCodeList']),
    isHospAdministrator: asBool(o['IsHospAdministrator']),
    isAdministrator: asBool(o['IsAdministrator']),
    isRoot: asBool(o['IsRoot']),
    loginIPAddress: asScalarField(o['LoginIPAddress']),
    loginIPAddressName: asScalarField(o['LoginIPAddressName']),
    // Vòng 81 S1b: LoginTime gốc (BuildLoginStatusOpr đặt
    // DateTime.Now lúc đăng nhập SSO) đi theo operator như
    // trường vô hướng khác — mốc cấp token này là căn cứ
    // phân biệt token cấp trước/sau đăng xuất ở chốt dưới.
    // OperatorModelSchema chưa khai trường này, passthrough
    // giữ nguyên; sai kiểu/trắng/bẩn giữa chuỗi thành null.
    loginTime: asScalarField(o['LoginTime']),
    topOrganizeId: asScalarField(o['TopOrganizeId']),
    organizeId: asScalarField(o['OrganizeId']),
    appId: asScalarField(o['AppId']),
    departmentName: asScalarField(o['DepartmentName']),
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
  // Vòng 84 S1 (residual vòng 45/81/82): dấu thu hồi trước
  // đây chỉ được kiểm ở resolveSsoAdoptSession sau khi hàm
  // này đã GET và EXPIRE gia hạn TTL khóa token, nên token
  // đã đăng xuất mà DEL lỗi (hay đọc danh tính lúc đăng xuất
  // lỗi nên không có mốc vòng 81, chỉ còn vân tay thu hồi)
  // vẫn được trả operator và sống thêm 30 phút mỗi lần
  // trình lại thay vì tự hết hạn, caller đăng nhập trực
  // tiếp vòng 79 còn thấy danh tính token đã thu hồi. Nay
  // token đã thu hồi fail-closed ngay tại đây, trước mọi
  // GET/EXPIRE khóa của nó; GUID không tái sử dụng nên
  // đăng nhập lại bằng token mới và người khác trùng
  // userCode không bị chạm. Vẫn ghi lại mốc đăng xuất đang
  // chờ vòng 83 trước khi trả null để trình token đã thu
  // hồi không làm mất cơ hội bền vững hóa mốc (hàng chờ
  // rỗng thì không chạm Redis như cũ). Vòng 85 S1: cùng lượt
  // ghi lại cả dấu thu hồi token đang chờ bền vững.
  if (isSsoTokenRevoked(token)) {
    await flushPendingLogoutPersistence(client);
    return null;
  }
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
  // Vòng 83 S1 (residual vòng 82): mốc đăng xuất ghi Redis
  // lỗi lúc đăng xuất nằm trong hàng chờ trong tiến trình —
  // danh tính token trình kèm đã chứng minh từ Redis nên đây
  // là cơ hội ghi lại mốc chờ thành bền vững TRƯỚC chốt chặn
  // dưới đây (kể cả khi chính token này bị mốc bộ nhớ chặn,
  // hay token đăng nhập lại/người khác trùng userCode không
  // bị chạm): Redis đã hồi phục thì mốc bền vững trước khi
  // tiến trình khởi động lại, ghi lại vẫn lỗi thì mốc bộ nhớ
  // + fail-closed đọc mốc vòng 81/82 vẫn quyết định như cũ.
  // Hàng chờ rỗng (thường trực) thì không chạm Redis thêm.
  // Vòng 85 S1: lượt này ghi lại cả dấu thu hồi token đang
  // chờ bền vững, trước chốt chặn dấu bền vững dưới đây.
  await flushPendingLogoutPersistence(redis);
  // Vòng 81 S1b (residual vòng 80): token của người vừa đăng
  // xuất ở cổng này mà chưa từng validate tại đây không có
  // vân tay để ghi dấu thu hồi, nhưng LoginTime của operator
  // không sau mốc đăng xuất đã chứng minh thì token cấp
  // trước đăng xuất — từ chối trước khi gia hạn TTL Redis,
  // không giữ khóa token cũ sống thêm vì lần trình này.
  // Vòng 84 S1: dấu thu hồi cũng kiểm lại tại đây — đăng
  // xuất thu hồi token trong lúc validate chờ GET/ghi lại
  // mốc chờ thì không gia hạn TTL cho token vừa bị thu hồi.
  if (isSsoTokenRevoked(token) || isSsoOperatorBlockedByLogout(operator)) {
    return null;
  }
  // Vòng 82 S1: mốc đăng xuất bền vững trong Redis chặn cả
  // sau khi tiến trình khởi động lại (mốc trong bộ nhớ vòng
  // 81 mất theo tiến trình) — kiểm trước khi gia hạn TTL
  // token như mốc trong bộ nhớ, Redis không đọc được mốc
  // thì fail-closed tại đây.
  if (await isSsoOperatorBlockedByPersistedLogout(operator, redis)) {
    return null;
  }
  // Vòng 85 S1 (residual vòng 84): dấu thu hồi bền vững
  // trong Redis chặn đúng token đã thu hồi kể cả sau khi
  // tiến trình khởi động lại mất dấu trong bộ nhớ, khi mốc
  // đăng xuất không chặn được nó (không đọc được danh tính
  // lúc đăng xuất nên không có mốc, hay LoginTime không
  // chứng minh được cấp trước mốc) và DEL khóa token đã
  // lỗi để khóa còn sống. Kiểm tại điểm quyết định này,
  // trước khi gia hạn TTL, như mốc bền vững trên: token đã
  // thu hồi không được sống thêm 30 phút vì lần trình này.
  if (await isSsoTokenPersistedRevoked(token, redis)) {
    return null;
  }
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
  // Vòng 82 S1: kiểm lại mốc bền vững tại điểm quyết định —
  // đăng xuất ở tiến trình khác ghi mốc vào Redis trong lúc
  // validate đang chờ GET/EXPIRE thì token cấp trước đăng
  // xuất đó vẫn không mint được phiên ở đây (mốc trong bộ
  // nhớ chỉ thấy đăng xuất cùng tiến trình).
  if (await isSsoOperatorBlockedByPersistedLogout(operator, redis)) {
    return null;
  }
  // Vòng 85 S1: kiểm lại dấu thu hồi bền vững tại chính
  // điểm quyết định như mốc bền vững trên — đăng xuất ở
  // tiến trình khác ghi dấu vào Redis trong lúc validate
  // đang chờ GET/EXPIRE thì token vừa bị thu hồi vẫn không
  // mint được phiên ở đây.
  if (await isSsoTokenPersistedRevoked(token, redis)) {
    return null;
  }
  // Vòng 84 S1: kiểm lại dấu thu hồi + mốc trong bộ nhớ tại
  // chính điểm quyết định như mốc bền vững trên — đăng xuất
  // cùng tiến trình ghi dấu/mốc trong lúc validate chờ
  // EXPIRE/đọc lại/mget thì validate không trả operator của
  // token vừa bị thu hồi cho bất kỳ caller nào, không chỉ
  // resolveSsoAdoptSession tự kiểm lại sau đó.
  if (isSsoTokenRevoked(token) || isSsoOperatorBlockedByLogout(operator)) {
    return null;
  }
  // Vòng 50 S1: ghi nhớ danh tính đã chứng minh theo vân
  // tay token để đăng xuất còn quét được phiên cùng người
  // khi token đã mất khỏi Redis — xem revokeSsoToken.
  rememberProvenSsoIdentity(token, operator);
  return operator;
}

/**
 * Vòng 49 S1: `get` tùy chọn để đọc danh tính chủ token
 * trước khi DEL (quét phiên cùng người trong cổng này);
 * client chỉ có `del` (fake test cũ) vẫn hợp lệ và bỏ qua
 * bước quét, production luôn có cả hai.
 */
type RedisRevoker = Pick<Redis, 'del'> &
  Partial<Pick<Redis, 'get'>> & { eval?: RedisEval; set?: RedisSet };

/**
 * Vòng 45 S1 (residual vòng 41): liên kết token SSO -> các
 * phiên BFF đã mint từ token đó, hoặc phiên trực tiếp đã được
 * adopt-keep đối chiếu cùng người với token đó, trong tiến
 * trình cổng này. Trước đây đăng xuất chỉ hủy khóa Redis +
 * phiên BFF trình kèm nên phiên anh em mint từ cùng token
 * (bản sao cookie SSO ở máy/tab khác adopt trước) vẫn sống
 * theo trượt tới trần tuyệt đối 12 giờ dù token đã thu hồi;
 * adopt đua với đăng xuất (validate đọc Redis xong trước DEL)
 * còn mint được phiên mới sau thu hồi. Nay revokeSsoToken hủy
 * mọi phiên liên kết ngay tại chỗ và ghi dấu thu hồi để adopt
 * trình lại token đó không mint thêm, không keep phiên liên
 * kết (đã bị hủy) nữa.
 * - Chỉ lưu vân tay SHA-256 của token (chuẩn hóa hoa-thường:
 *   GUID viết khác hoa vẫn là cùng một credential), không giữ
 *   token thô trong bộ nhớ thêm một bản.
 * - Chỉ gắn liên kết khi token đã validate thành công (mint
 *   mới hoặc keep cùng người): gắn theo token chưa validate
 *   (SSO chết/garbage trình kèm phiên người khác) sẽ cho chủ
 *   token đó hủy phiên người khác khi họ đăng xuất.
 * - Trần 10.000 token cho cả hai bảng, loại mục cũ nhất khi
 *   chạm trần như trần store phiên — GUID không tái sử dụng
 *   nên dấu thu hồi không cần hạn thời gian, chỉ cần trần bộ
 *   nhớ. (Vòng 48 S1 sửa residual mục bị loại theo trần ở
 *   bảng liên kết — xem đoạn vòng 48 dưới đây.)
 * - Residual còn lại: phiên BFF ở cổng khác là store/tiến
 *   trình riêng, không chạm được từ đây, sống tới hết
 *   idle/trần của cổng đó như ghi ở vòng 41. (Vòng 49 S1
 *   quét thêm phiên cùng người không gắn token trong chính
 *   cổng này khi đăng xuất — xem revokeSsoToken.)
 *
 * Vòng 47 S1 (residual vòng 45–46): trần 10.000 token chưa
 * đủ — tập phiên của một token không có trần và id phiên
 * chết/hết hạn không bao giờ được dọn, nên cùng một token
 * adopt lặp lại không kèm cookie phiên mint phiên mới mỗi
 * lần làm tập liên kết phình vô hạn (store phiên có trần LRU
 * nhưng id chết vẫn nằm mãi ở đây) tới khi tiến trình chết
 * vì bộ nhớ. Nay mỗi token giữ tối đa
 * SSO_TOKEN_LINKED_SESSION_MAX phiên liên kết; vượt trần thì
 * hủy phiên lâu không được gắn lại nhất như LRU của store
 * phiên, KHÔNG chỉ bỏ liên kết — bỏ liên kết lặng lẽ để
 * phiên đó sống sót qua revoke, mở lại lỗ vòng 45. Gắn lại
 * phiên đã có (adopt-keep) tính là mới hoạt động. Tab/máy
 * dùng chung một token thật chỉ có vài phiên; phiên bị loại
 * đăng nhập/adopt lại như hết hạn.
 *
 * Vòng 48 S1 (residual vòng 45–47): trần 10.000 token của
 * chính bảng liên kết vẫn loại mục cũ nhất bằng cách xóa
 * liên kết lặng lẽ — phiên của token bị loại vẫn sống (phiên
 * trực tiếp đang hoạt động được adopt-keep gắn từ lâu, store
 * phiên giữ nó theo LRU riêng) nên đăng xuất thu hồi token
 * sau đó không hủy được phiên đó nữa, đúng lỗ vòng 45 quay
 * lại qua đường trần và trái nguyên tắc vòng 47. Thứ tự loại
 * bỏ cũng chưa phải LRU: token được gắn lại (adopt-keep) vẫn
 * nằm theo vị trí gắn đầu tiên nên bị loại trước token lâu
 * không hoạt động. Nay gắn lại đưa token về cuối bảng, và
 * mục bị loại theo trần bị hủy mọi phiên liên kết như khi
 * thu hồi — phiên bị loại đăng nhập/adopt lại như hết hạn,
 * không sống sót qua đăng xuất. Bảng dấu thu hồi giữ nguyên
 * loại mục cũ nhất: token đã DEL khỏi Redis nên trình lại
 * không validate được nữa, chỉ còn đua validate-trước-DEL
 * xuyên 10.000 lần thu hồi mới chạm residual đó.
 */
const SSO_TOKEN_LINK_MAX = 10_000;
/** Trần phiên BFF liên kết với một token SSO (vòng 47 S1). */
export const SSO_TOKEN_LINKED_SESSION_MAX = 32;
const ssoTokenSessions = new Map<string, Set<string>>();
const revokedSsoTokenFingerprints = new Set<string>();

/**
 * Vòng 85 S1 (residual vòng 84): dấu thu hồi trên chỉ trong
 * bộ nhớ tiến trình nên khởi động lại là mất dấu. Mốc đăng
 * xuất bền vững vòng 82/83 là lớp chính nhưng không phủ hết:
 * token đã thu hồi mà DEL khóa Redis lỗi vẫn còn sống, và
 * mốc không chặn được nó khi đọc danh tính lúc đăng xuất
 * lỗi nên không ghi được mốc, hay LoginTime của token không
 * chứng minh được cấp trước mốc (lệch đồng hồ, token đã
 * biết bị chặn theo danh tính vòng 80) — sau khởi động lại
 * token đó validate/adopt hồi sinh và còn được gia hạn TTL.
 * Nay mỗi vân tay token bị ghi dấu thu hồi còn được bền
 * vững hóa vào Redis dùng chung với phiên SSO, khóa
 * `OHIS:MRQC:RevokedToken:<vân tay SHA-256>` (chỉ hash của
 * token đã chuẩn hóa hoa-thường, không token thô trong khóa
 * hay giá trị; tiền tố riêng của cổng này như khóa mốc đăng
 * xuất để không đụng khóa phiên .NET `OHIS:<guid>`), giá
 * trị JSON chỉ chứa thời điểm thu hồi. TTL 30 ngày như mốc
 * đăng xuất vòng 82: GUID token không tái sử dụng nên dấu
 * dài không chạm token đăng nhập lại/người khác, còn token
 * đã thu hồi muốn sống qua dấu phải được gia hạn trượt liên
 * tục ở nơi khác suốt 30 ngày. Ghi dấu là best-effort không
 * bao giờ kẹt đăng xuất (xem persistRevokedSsoToken): ghi
 * lỗi/client thiếu `set`/cấu hình Redis hỏng thì dấu nằm
 * trong hàng chờ pendingRevokedSsoTokenByFingerprint và
 * được ghi lại ở lần validate/đăng xuất kế tiếp cùng lượt
 * với mốc chờ vòng 83, dấu trong bộ nhớ vẫn chặn ngay cùng
 * tiến trình. validateSsoToken fail-closed khi dấu bền
 * vững khớp (kiểm trước gia hạn TTL và tại điểm quyết
 * định), không đọc được dấu cũng fail-closed như mốc vòng
 * 82. Residual còn lại: khởi động lại trước khi Redis hồi
 * phục và có lần validate/đăng xuất kế tiếp ghi lại hàng
 * chờ, mục chờ bị loại theo trần 10.000, hay dấu hết TTL
 * 30 ngày thì quay về residual vòng 84; phiên BFF cổng
 * khác vẫn là store riêng vòng 41/49 (dấu bền vững chỉ cổng
 * này đọc).
 */
export const REVOKED_SSO_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function revokedSsoTokenRedisKey(fingerprint: string): string {
  return `${REDIS_KEY_PREFIX}:MRQC:RevokedToken:${fingerprint}`;
}

/**
 * Hàng chờ dấu thu hồi chưa ghi được lên Redis (vòng 85
 * S1), khóa theo vân tay, thời điểm thu hồi mới nhất thắng,
 * trần 10.000 như các bảng trên. Xếp hàng đồng bộ ngay khi
 * ghi dấu trong bộ nhớ để ghi Redis lỗi không làm mất dấu.
 */
const pendingRevokedSsoTokenByFingerprint = new Map<string, number>();

function queuePendingRevokedSsoToken(fingerprint: string): void {
  pendingRevokedSsoTokenByFingerprint.delete(fingerprint);
  pendingRevokedSsoTokenByFingerprint.set(fingerprint, Date.now());
  while (pendingRevokedSsoTokenByFingerprint.size > SSO_TOKEN_LINK_MAX) {
    const oldest = pendingRevokedSsoTokenByFingerprint.keys().next().value;
    if (oldest === undefined) break;
    pendingRevokedSsoTokenByFingerprint.delete(oldest);
  }
}

/**
 * Vòng 50 S1 (residual vòng 49): danh tính đã chứng minh
 * của token từng validate thành công trong tiến trình này,
 * theo vân tay token như bảng liên kết — chỉ userId/
 * userCode, không giữ operator/token thô. Vòng 49 quét
 * phiên cùng người bằng operator đọc từ Redis trước DEL,
 * nhưng token đã mất khỏi Redis trước đăng xuất (hết hạn
 * trượt khi chỉ thao tác ở phiên trực tiếp, bị đá
 * SIDELINED, Redis lỗi đọc) thì không còn danh tính để
 * quét và phiên trực tiếp cùng người sống sót tới trần
 * 12 giờ. Nay revoke không đọc được operator từ Redis thì
 * quét theo danh tính đã chứng minh này; token chưa từng
 * validate ở cổng này không có mục nên giữ nguyên vòng 49
 * (không đá oan). Mục bị tiêu thụ ngay lần revoke đầu để
 * trình lại token chết không giết phiên đăng nhập lại hợp
 * lệ sau đăng xuất. Trần như hai bảng trên, gắn lại tính
 * là mới hoạt động; mục bị loại theo trần chỉ mất khả năng
 * quét dự phòng này, phiên liên kết vẫn bị hủy như cũ.
 * Residual: tiến trình khởi động lại hay token chỉ từng
 * validate ở cổng khác thì không có mục, quay về hành vi
 * vòng 49; phiên cổng khác vẫn là store riêng.
 */
const provenSsoIdentityByToken = new Map<
  string,
  { userId: string | null; userCode: string | null }
>();

function rememberProvenSsoIdentity(
  token: string,
  operator: OperatorModel,
): void {
  const fingerprint = ssoTokenFingerprint(token);
  // Token đã thu hồi trong lúc validate (đua đăng xuất) thì
  // không ghi nhớ: danh tính của nó đã bị quét ở lần revoke
  // đó, ghi lại chỉ để lần trình sau giết oan phiên mới.
  if (revokedSsoTokenFingerprints.has(fingerprint)) return;
  provenSsoIdentityByToken.delete(fingerprint);
  provenSsoIdentityByToken.set(fingerprint, {
    userId: operator.userId ?? null,
    userCode: operator.userCode ?? null,
  });
  while (provenSsoIdentityByToken.size > SSO_TOKEN_LINK_MAX) {
    const oldest = provenSsoIdentityByToken.keys().next().value;
    if (oldest === undefined) break;
    provenSsoIdentityByToken.delete(oldest);
  }
}

function ssoTokenFingerprint(token: string): string {
  return createHash('sha256').update(token.toLowerCase()).digest('hex');
}

/**
 * Vòng 46 S1 (residual vòng 45): id phiên trần dạng UUID là
 * id nội bộ do createSession mint — signed-only (secret mạnh/
 * production) từ chối id trần ở resolvePresentedSessionId nên
 * gắn liên kết bằng hàm đó làm phiên adopt không bao giờ được
 * ghi ở production và revoke không hủy được phiên anh em.
 * Đường nội bộ này nhận id trần dạng UUID như destroySession/
 * sessionCookieHeader: chỉ gắn/hủy phiên đã validate, biết id
 * trần vẫn không giả danh được (getSession giữ signed-only).
 * Cookie đã ký trình kèm (adopt-keep) vẫn qua
 * resolvePresentedSessionId như cũ.
 */
const BARE_SESSION_ID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function linkSessionToSsoToken(
  token: string,
  sessionId: string | undefined | null,
): void {
  const bareId =
    sessionId && BARE_SESSION_ID_RE.test(sessionId)
      ? sessionId
      : resolvePresentedSessionId(sessionId);
  if (!bareId) return;
  const fingerprint = ssoTokenFingerprint(token);
  if (revokedSsoTokenFingerprints.has(fingerprint)) return;
  let linked = ssoTokenSessions.get(fingerprint);
  if (linked) {
    // Vòng 48 S1: gắn lại tính là mới hoạt động ở cấp token
    // như cấp phiên vòng 47 — đưa mục về cuối bảng để trần
    // 10.000 token loại token lâu không gắn lại nhất.
    ssoTokenSessions.delete(fingerprint);
    ssoTokenSessions.set(fingerprint, linked);
  } else {
    if (ssoTokenSessions.size >= SSO_TOKEN_LINK_MAX) {
      const oldest = ssoTokenSessions.keys().next().value;
      if (oldest !== undefined) {
        // Vòng 48 S1: loại theo trần phải hủy phiên liên kết
        // của token bị loại, không xóa liên kết lặng lẽ để
        // phiên sống sót qua thu hồi token (lỗ vòng 45).
        const evicted = ssoTokenSessions.get(oldest);
        ssoTokenSessions.delete(oldest);
        if (evicted) {
          for (const sessionId of evicted) destroySession(sessionId);
        }
      }
    }
    linked = new Set<string>();
    ssoTokenSessions.set(fingerprint, linked);
  }
  // Vòng 47 S1: gắn lại phiên đã có đưa nó về cuối (mới hoạt
  // động nhất); vượt trần mỗi token thì hủy phiên ở đầu tập
  // thay vì bỏ liên kết lặng lẽ (phiên bỏ liên kết sẽ sống
  // sót qua revoke). Id chết nằm ở đầu bị loại trước.
  linked.delete(bareId);
  linked.add(bareId);
  while (linked.size > SSO_TOKEN_LINKED_SESSION_MAX) {
    const oldest = linked.values().next().value;
    if (oldest === undefined) break;
    linked.delete(oldest);
    destroySession(oldest);
  }
}

function isSsoTokenRevoked(token: string): boolean {
  return revokedSsoTokenFingerprints.has(ssoTokenFingerprint(token));
}

/**
 * Hủy mọi phiên BFF liên kết với token + ghi dấu thu hồi
 * (vòng 45 S1). Vòng 85 S1: xếp dấu vào hàng chờ bền vững
 * đồng bộ cùng dấu trong bộ nhớ — caller (revoke/block
 * theo danh tính) ghi hàng chờ lên Redis trước khi trả về,
 * ghi lỗi thì dấu chờ ghi lại ở cơ hội kế tiếp.
 */
function destroySessionsLinkedToFingerprint(fingerprint: string): void {
  revokedSsoTokenFingerprints.add(fingerprint);
  queuePendingRevokedSsoToken(fingerprint);
  while (revokedSsoTokenFingerprints.size > SSO_TOKEN_LINK_MAX) {
    const oldest = revokedSsoTokenFingerprints.values().next().value;
    if (oldest === undefined) break;
    revokedSsoTokenFingerprints.delete(oldest);
  }
  const linked = ssoTokenSessions.get(fingerprint);
  if (linked) {
    for (const sessionId of linked) destroySession(sessionId);
    ssoTokenSessions.delete(fingerprint);
  }
}

function destroySessionsLinkedToSsoToken(token: string): void {
  destroySessionsLinkedToFingerprint(ssoTokenFingerprint(token));
}

/**
 * Vòng 80 S1 (residual họ vòng 45/49/50/78): đăng xuất quét
 * mọi phiên BFF cùng người trong cổng này nhưng chỉ token
 * SSO trình kèm mới bị ghi dấu thu hồi — cùng một người còn
 * token SSO khác đã từng validate ở cổng này (trình duyệt/
 * hồ sơ khác adopt trước đó) thì phiên của token đó bị quét,
 * nhưng cookie token vẫn còn sống trong Redis nên điều hướng
 * kế tiếp sso-adopt mint lại phiên cho đúng người vừa đăng
 * xuất, không cần mật khẩu. Nay khi danh tính đã chứng minh
 * (phiên trình kèm còn sống ở route đăng xuất, operator đọc
 * từ Redis hay danh tính đã chứng minh trong revokeSsoToken),
 * mọi token đã chứng minh của đúng người đó trong tiến trình
 * này đều bị ghi dấu thu hồi theo vân tay + hủy phiên liên
 * kết như token trình kèm vòng 45, và mục danh tính đã chứng
 * minh bị tiêu thụ để trình lại không giết phiên đăng nhập
 * lại hợp lệ. Không giữ token thô nên không DEL được khóa
 * Redis của token khác: dấu thu hồi chỉ chặn adopt trong
 * chính cổng này. Cùng người theo đúng luật
 * sameSsoIdentity vòng 32 — khác userId kể cả trùng
 * userCode là người khác, không bị chạm. Trả số token đã
 * chặn.
 *
 * Vòng 81 S1b (residual vòng 80): token của cùng người chưa
 * từng validate ở cổng này không có vân tay trong bảng trên
 * nên vẫn adopt hồi sinh được sau đăng xuất. Nay mỗi lần
 * danh tính đã chứng minh đăng xuất còn ghi mốc đăng xuất
 * theo danh tính đó; validateSsoToken từ chối token của
 * đúng người mà LoginTime của operator (BuildLoginStatusOpr
 * luôn đặt DateTime.Now khi cấp) không sau mốc này, kể cả
 * thiếu/không đọc được LoginTime vì không chứng minh được
 * token cấp sau đăng xuất — và không gia hạn TTL Redis cho
 * token bị chặn. Đăng nhập lại sau đăng xuất cấp token
 * LoginTime mới hơn mốc nên adopt bình thường; chưa từng
 * đăng xuất ở cổng này thì không có mốc, hành vi cũ giữ
 * nguyên. Trần 10.000 danh tính như các bảng trên, mốc mới
 * nhất thắng và tính là mới hoạt động; mục bị loại theo
 * trần thì token chưa từng validate quay về residual vòng
 * 80, phiên/token ở cổng khác vẫn là residual liên cổng
 * vòng 41/49.
 *
 * Vòng 82 S1 (residual vòng 81): mốc trên chỉ trong bộ nhớ
 * tiến trình nên cổng khởi động lại là mất mốc và token cấp
 * trước đăng xuất adopt hồi sinh được. Nay cùng mốc đó còn
 * ghi bền vững vào Redis dùng chung với phiên SSO (khóa
 * băm danh tính, TTL 30 ngày — token đăng nhập lại có
 * LoginTime sau mốc không bị chạm bất kể TTL, token cũ
 * muốn sống lâu hơn phải được gia hạn trượt liên tục ở nơi
 * khác suốt 30 ngày) và validateSsoToken đọc mốc bền vững
 * trước khi gia hạn TTL token, kiểm lại tại điểm quyết
 * định. Redis không đọc được mốc (lỗi/timeout) hay mốc
 * lưu hỏng không parse được đều fail-closed không adopt:
 * token SSO cũng nằm trong Redis nên Redis hỏng vốn đã
 * không adopt được, Redis hồi phục thì đăng nhập lại hợp
 * lệ adopt bình thường — không khóa vĩnh viễn, đăng nhập
 * trực tiếp bằng mật khẩu không qua chốt này. Ghi mốc lỗi
 * là best-effort như DEL token: mốc trong bộ nhớ vẫn chặn
 * cùng tiến trình, đăng xuất không kẹt vì Redis. Cùng
 * người vẫn theo sameSsoIdentity vòng 32 trên chính danh
 * tính lưu trong mốc — người khác trùng userCode đọc thấy
 * mốc của người kia ở khóa userCode nhưng không khớp danh
 * tính nên không bị chạm. Residual còn lại: ghi Redis lỗi
 * đúng lúc đăng xuất rồi tiến trình khởi động lại trước
 * lần đăng xuất kế tiếp thì quay về residual vòng 81; mốc
 * hết TTL 30 ngày; phiên BFF cổng khác vẫn là store riêng
 * vòng 41/49 (mốc bền vững chỉ cổng này đọc).
 *
 * Vòng 83 S1 (residual vòng 82): ghi mốc Redis lỗi đúng lúc
 * đăng xuất trước đây bị quên hẳn — Redis hồi phục rồi mà
 * không ai ghi lại, khởi động lại là token cũ hồi sinh. Nay
 * mốc chưa ghi được (eval lỗi/timeout/trả sai dạng, client
 * thiếu eval, cấu hình Redis hỏng) nằm trong hàng chờ
 * pendingLogoutCutoffByIdentity trong tiến trình, song song
 * fallback bộ nhớ logoutCutoffByIdentity vẫn ghi đồng bộ
 * ngay lúc đăng xuất kể cả khi Redis lỗi. Hàng chờ được ghi
 * lại ở cơ hội kế tiếp đã chứng minh danh tính — validate
 * token SSO (trước chốt chặn mốc, kể cả token bị chặn/token
 * đăng nhập lại/người khác trùng userCode) hoặc lần đăng
 * xuất kế tiếp — nên Redis hồi phục là mốc thành bền vững
 * trước lần khởi động lại sau đó. Ghi lại vẫn lỗi thì mốc
 * bộ nhớ + fail-closed vòng 81/82 quyết định như cũ, đăng
 * nhập lại/người khác trùng mã không bị chạm. Residual còn
 * lại: khởi động lại trước khi Redis hồi phục và có lần
 * validate/đăng xuất kế tiếp, mục chờ bị loại theo trần
 * 10.000, hay mốc hết TTL 30 ngày thì quay về residual vòng
 * 81; phiên cổng khác vẫn là store riêng vòng 41/49.
 */
interface LogoutCutoffEntry {
  userId: string | null;
  userCode: string | null;
  cutoffMs: number;
}

const logoutCutoffByIdentity = new Map<string, LogoutCutoffEntry>();

function recordLogoutCutoff(identity: {
  userId?: string | null;
  userCode?: string | null;
}): LogoutCutoffEntry | null {
  const userId = normalizedSsoIdentityText(identity.userId) || null;
  const userCode = normalizedSsoIdentityText(identity.userCode) || null;
  if (!userId && !userCode) return null;
  const key = JSON.stringify([userId, userCode]);
  const previous = logoutCutoffByIdentity.get(key);
  logoutCutoffByIdentity.delete(key);
  const entry: LogoutCutoffEntry = {
    userId,
    userCode,
    cutoffMs: Math.max(previous?.cutoffMs ?? 0, Date.now()),
  };
  logoutCutoffByIdentity.set(key, entry);
  while (logoutCutoffByIdentity.size > SSO_TOKEN_LINK_MAX) {
    const oldest = logoutCutoffByIdentity.keys().next().value;
    if (oldest === undefined) break;
    logoutCutoffByIdentity.delete(oldest);
  }
  return entry;
}

/**
 * Vòng 82 S1: TTL mốc đăng xuất bền vững trong Redis — 30
 * ngày. Mốc chỉ chặn token LoginTime không sau mốc nên TTL
 * dài không khóa đăng nhập lại hợp lệ; token cấp trước
 * đăng xuất muốn qua được mốc phải sống trượt liên tục ở
 * nơi khác suốt 30 ngày, quá xa vòng đời phiên SSO 30 phút
 * không hoạt động.
 */
export const LOGOUT_CUTOFF_TTL_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Khóa Redis của mốc theo từng trường danh tính: băm
 * SHA-256 danh tính đã chuẩn hóa (không lộ userId/userCode
 * thô trong tên khóa, không injection khóa bằng ký tự lạ),
 * tiền tố riêng của cổng này trong namespace OHIS dùng
 * chung để không đụng khóa phiên .NET `OHIS:<guid>` hay
 * khóa nghiệp vụ khác. Ghi cả hai khóa khi có cả hai
 * trường: operator chỉ còn một trường lúc adopt vẫn tra
 * được mốc, danh tính lưu trong giá trị quyết định cùng
 * người hay không (khóa userCode chứa mốc người khác
 * trùng mã không chặn oan).
 */
function logoutCutoffRedisKey(kind: 'Id' | 'Code', value: string): string {
  const hash = createHash('sha256')
    .update(`ohis-mrqc-logout-cutoff:${kind.toLowerCase()}:${value}`)
    .digest('hex');
  return `${REDIS_KEY_PREFIX}:MRQC:LogoutCutoff:${kind}:${hash}`;
}

function logoutCutoffRedisKeys(identity: {
  userId: string | null;
  userCode: string | null;
}): string[] {
  const keys: string[] = [];
  if (identity.userId) keys.push(logoutCutoffRedisKey('Id', identity.userId));
  if (identity.userCode) {
    keys.push(logoutCutoffRedisKey('Code', identity.userCode));
  }
  return keys;
}

/**
 * Ghi mốc bền vững bằng Lua một lượt: từng khóa chỉ ghi khi
 * mốc đã lưu không mới hơn mốc này (đăng xuất song song ở
 * hai tiến trình không ghi đè lùi mốc của nhau), giá trị
 * hỏng không parse được coi như chưa có mốc và bị ghi đè
 * bản lành (tự lành ở lần đăng xuất kế tiếp). ARGV: giá
 * trị JSON, cutoffMs, TTL mili giây.
 */
const LOGOUT_CUTOFF_WRITE_LUA =
  'for i = 1, #KEYS do ' +
  "local cur = redis.call('GET', KEYS[i]) " +
  'local curCutoff = -1 ' +
  'if cur then local ok, decoded = pcall(cjson.decode, cur) ' +
  "if ok and type(decoded) == 'table' and type(decoded.cutoffMs) == 'number' " +
  'then curCutoff = decoded.cutoffMs end end ' +
  'if curCutoff <= tonumber(ARGV[2]) then ' +
  "redis.call('SET', KEYS[i], ARGV[1], 'PX', ARGV[3]) end end " +
  'return #KEYS';

/**
 * Ghi mốc vào Redis, best-effort không bao giờ ném như DEL
 * token ở revokeSsoToken: mốc trong bộ nhớ đã ghi đồng bộ
 * trước đó vẫn chặn adopt cùng tiến trình, Redis lỗi ghi
 * không được kẹt đăng xuất. `client` chỉ để test chích fake
 * Redis. Vòng 83 S1: trả true chỉ khi script xác nhận đã xử
 * lý đủ số khóa (Lua trả #KEYS) — eval lỗi/timeout/ném đồng
 * bộ, client thiếu `eval`, cấu hình Redis hỏng hay kết quả
 * trả sai dạng đều là chưa ghi được (false) để caller giữ
 * mốc trong hàng chờ ghi lại, không coi như đã bền vững.
 */
async function persistLogoutCutoff(
  entry: LogoutCutoffEntry,
  client?: { eval?: RedisEval },
): Promise<boolean> {
  try {
    const redis = client ?? redisClient();
    if (typeof redis.eval !== 'function') return false;
    const keys = logoutCutoffRedisKeys(entry);
    const written = await withTimeout(
      redis.eval(
        LOGOUT_CUTOFF_WRITE_LUA,
        keys.length,
        ...keys,
        JSON.stringify(entry),
        String(entry.cutoffMs),
        String(LOGOUT_CUTOFF_TTL_MS),
      ),
      5000,
    );
    return written === keys.length;
  } catch {
    // Ghi mốc lỗi: giữ mốc trong bộ nhớ + hàng chờ, đăng
    // xuất vẫn xong.
    return false;
  }
}

/**
 * Vòng 83 S1: hàng chờ mốc đăng xuất chưa ghi được lên
 * Redis, khóa theo cùng cặp danh tính đã chuẩn hóa như mốc
 * bộ nhớ, mốc mới nhất thắng, trần 10.000 như các bảng trên
 * (mục bị loại theo trần quay về residual vòng 81). Chỉ
 * chứa mốc của danh tính đã chứng minh lúc đăng xuất; ghi
 * lại dùng đúng Lua mốc-mới-nhất-thắng nên không ghi đè lùi
 * mốc bền vững của lần đăng xuất khác.
 */
const pendingLogoutCutoffByIdentity = new Map<string, LogoutCutoffEntry>();

function queuePendingLogoutCutoff(entry: LogoutCutoffEntry): void {
  const key = JSON.stringify([entry.userId, entry.userCode]);
  const previous = pendingLogoutCutoffByIdentity.get(key);
  pendingLogoutCutoffByIdentity.delete(key);
  pendingLogoutCutoffByIdentity.set(key, {
    ...entry,
    cutoffMs: Math.max(previous?.cutoffMs ?? 0, entry.cutoffMs),
  });
  while (pendingLogoutCutoffByIdentity.size > SSO_TOKEN_LINK_MAX) {
    const oldest = pendingLogoutCutoffByIdentity.keys().next().value;
    if (oldest === undefined) break;
    pendingLogoutCutoffByIdentity.delete(oldest);
  }
}

/**
 * Vòng 85 S1: ghi dấu thu hồi bền vững bằng một lệnh SET PX
 * nguyên tử, best-effort không bao giờ ném như ghi mốc vòng
 * 82: dấu trong bộ nhớ đã ghi đồng bộ trước đó vẫn chặn
 * adopt cùng tiến trình, Redis lỗi ghi không được kẹt đăng
 * xuất. Trả true chỉ khi Redis xác nhận `OK` — lỗi/timeout/
 * ném đồng bộ, client thiếu `set`, cấu hình Redis hỏng hay
 * kết quả trả sai dạng đều là chưa ghi được (false) để dấu
 * ở lại hàng chờ ghi lại. Khóa theo vân tay duy nhất của
 * token nên ghi lại chỉ làm mới TTL, không cần Lua so mốc.
 */
async function persistRevokedSsoToken(
  fingerprint: string,
  revokedMs: number,
  client?: { set?: RedisSet },
): Promise<boolean> {
  try {
    const redis = client ?? redisClient();
    if (typeof redis.set !== 'function') return false;
    const written = await withTimeout(
      redis.set(
        revokedSsoTokenRedisKey(fingerprint),
        JSON.stringify({ revokedMs }),
        'PX',
        REVOKED_SSO_TOKEN_TTL_MS,
      ),
      5000,
    );
    return written === 'OK';
  } catch {
    // Ghi dấu lỗi: giữ dấu trong bộ nhớ + hàng chờ, đăng
    // xuất vẫn xong.
    return false;
  }
}

/** Lượt ghi lại hàng chờ đang chạy, để các caller cùng chờ một lượt. */
let pendingLogoutPersistenceFlush: Promise<void> | null = null;

/**
 * Vòng 83 S1: ghi lại mọi mốc đang chờ lên Redis, best-effort
 * không bao giờ ném. Mỗi mốc thử tối đa một lần trong một
 * lượt (ghi lỗi giữ nguyên trong hàng chờ cho cơ hội kế
 * tiếp, không vòng lặp nóng khi Redis vẫn hỏng); mốc mới
 * xếp hàng trong lúc lượt đang chạy (đăng xuất song song)
 * được thử ngay trong cùng lượt. Ghi thành công chỉ gỡ mốc
 * chờ không mới hơn mốc vừa ghi — mốc đăng xuất mới hơn xếp
 * hàng giữa lượt vẫn ở lại chờ lượt sau. Caller đến trong
 * lúc lượt đang chạy chờ chung lượt đó (client của lượt đầu
 * quyết định; lượt đó lỗi thì cơ hội kế tiếp thử lại bằng
 * client của nó). Hàng chờ rỗng thì không chạm Redis.
 * Vòng 85 S1: cùng một lượt ghi lại cả dấu thu hồi token
 * đang chờ bền vững theo đúng luật trên (thử một lần mỗi
 * lượt, dấu mới xếp hàng giữa lượt được thử ngay, ghi thành
 * công chỉ gỡ dấu chờ không mới hơn dấu vừa ghi).
 */
async function flushPendingLogoutPersistence(client?: {
  eval?: RedisEval;
  set?: RedisSet;
}): Promise<void> {
  if (
    pendingLogoutCutoffByIdentity.size === 0 &&
    pendingRevokedSsoTokenByFingerprint.size === 0
  ) {
    return;
  }
  if (pendingLogoutPersistenceFlush) return pendingLogoutPersistenceFlush;
  const run = (async () => {
    const attemptedCutoffs = new Map<string, number>();
    const attemptedRevoked = new Map<string, number>();
    for (;;) {
      const cutoffBatch = [...pendingLogoutCutoffByIdentity.entries()].filter(
        ([key, entry]) =>
          (attemptedCutoffs.get(key) ?? -1) < entry.cutoffMs,
      );
      const revokedBatch = [
        ...pendingRevokedSsoTokenByFingerprint.entries(),
      ].filter(
        ([fingerprint, revokedMs]) =>
          (attemptedRevoked.get(fingerprint) ?? -1) < revokedMs,
      );
      if (cutoffBatch.length === 0 && revokedBatch.length === 0) break;
      for (const [key, entry] of cutoffBatch) {
        attemptedCutoffs.set(key, entry.cutoffMs);
      }
      for (const [fingerprint, revokedMs] of revokedBatch) {
        attemptedRevoked.set(fingerprint, revokedMs);
      }
      // Ghi theo đợt nhỏ song song: hàng chờ phình sau sự cố
      // Redis dài không dồn nghìn lệnh cùng lúc khi hồi phục.
      for (let i = 0; i < cutoffBatch.length; i += 32) {
        await Promise.all(
          cutoffBatch.slice(i, i + 32).map(async ([key, entry]) => {
            if (await persistLogoutCutoff(entry, client)) {
              const current = pendingLogoutCutoffByIdentity.get(key);
              if (current && current.cutoffMs <= entry.cutoffMs) {
                pendingLogoutCutoffByIdentity.delete(key);
              }
            }
          }),
        );
      }
      for (let i = 0; i < revokedBatch.length; i += 32) {
        await Promise.all(
          revokedBatch
            .slice(i, i + 32)
            .map(async ([fingerprint, revokedMs]) => {
              if (await persistRevokedSsoToken(fingerprint, revokedMs, client)) {
                const current =
                  pendingRevokedSsoTokenByFingerprint.get(fingerprint);
                if (current !== undefined && current <= revokedMs) {
                  pendingRevokedSsoTokenByFingerprint.delete(fingerprint);
                }
              }
            }),
        );
      }
    }
  })().catch(() => {
    // persistLogoutCutoff/persistRevokedSsoToken đã nuốt lỗi
    // Redis; chốt này chỉ để lượt ghi lại không bao giờ vỡ
    // hợp đồng caller.
  });
  pendingLogoutPersistenceFlush = run;
  try {
    await run;
  } finally {
    if (pendingLogoutPersistenceFlush === run) {
      pendingLogoutPersistenceFlush = null;
    }
  }
}

/** Parse mốc lưu trong Redis; sai dạng trả null (hỏng). */
function parseLogoutCutoffEntry(raw: string): LogoutCutoffEntry | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null;
  }
  const { userId, userCode, cutoffMs } = parsed as Record<string, unknown>;
  const fieldOk = (value: unknown): value is string | null | undefined =>
    value === null || value === undefined || typeof value === 'string';
  if (!fieldOk(userId) || !fieldOk(userCode)) return null;
  if (typeof cutoffMs !== 'number' || !Number.isFinite(cutoffMs) || cutoffMs <= 0) {
    return null;
  }
  const entry: LogoutCutoffEntry = {
    userId: normalizedSsoIdentityText(userId) || null,
    userCode: normalizedSsoIdentityText(userCode) || null,
    cutoffMs,
  };
  // Mốc không mang danh tính thật nào là hỏng, không phải
  // mốc của người khác — caller fail-closed thay vì bỏ qua.
  if (!entry.userId && !entry.userCode) return null;
  return entry;
}

function operatorLoginMs(operator: OperatorModel): number {
  const loginTime = (operator as Record<string, unknown>)['loginTime'];
  return typeof loginTime === 'string' ? Date.parse(loginTime) : Number.NaN;
}

/**
 * Vòng 82 S1: operator có bị mốc đăng xuất bền vững trong
 * Redis chặn không, cùng luật LoginTime như mốc trong bộ
 * nhớ vòng 81. Không đọc được mốc (mget lỗi/timeout, kết
 * quả sai dạng) hoặc mốc lưu hỏng đều trả true
 * fail-closed: không chứng minh được token cấp sau đăng
 * xuất thì không adopt, Redis hồi phục/mốc được ghi lại
 * lành ở lần đăng xuất kế tiếp thì đăng nhập lại adopt
 * bình thường. Mốc của người khác trùng userCode không
 * khớp sameSsoIdentity nên bỏ qua, không chặn oan. Client
 * thiếu `mget` (test double cũ) thì chỉ mốc trong bộ nhớ
 * áp dụng như vòng 81; production ioredis luôn có mget.
 */
async function isSsoOperatorBlockedByPersistedLogout(
  operator: OperatorModel,
  redis: RedisReader,
): Promise<boolean> {
  if (typeof redis.mget !== 'function') return false;
  const keys = logoutCutoffRedisKeys({
    userId: normalizedSsoIdentityText(operator.userId) || null,
    userCode: normalizedSsoIdentityText(operator.userCode) || null,
  });
  if (keys.length === 0) return false;
  let values: (string | null)[];
  try {
    values = await withTimeout(redis.mget(...keys), 5000);
  } catch {
    return true;
  }
  if (!Array.isArray(values) || values.length !== keys.length) return true;
  let cutoffMs: number | null = null;
  for (const value of values) {
    if (value === null || value === undefined) continue;
    if (typeof value !== 'string') return true;
    const entry = parseLogoutCutoffEntry(value);
    if (!entry) return true;
    if (sameSsoIdentity(entry, operator)) {
      cutoffMs = Math.max(cutoffMs ?? 0, entry.cutoffMs);
    }
  }
  if (cutoffMs === null) return false;
  const loginMs = operatorLoginMs(operator);
  return !Number.isFinite(loginMs) || loginMs <= cutoffMs;
}

/**
 * Vòng 85 S1: token có dấu thu hồi bền vững trong Redis
 * không — đọc bằng `mget` như mốc vòng 82 (client thiếu
 * `mget`, tức test double cũ, thì chỉ dấu trong bộ nhớ áp
 * dụng; production ioredis luôn có mget). Khóa dấu hiện
 * diện là đã thu hồi bất kể giá trị đọc được hay hỏng:
 * chính sự hiện diện của khóa theo vân tay là dấu, không
 * cần parse. Không đọc được dấu (mget lỗi/timeout, kết quả
 * sai dạng) trả true fail-closed như mốc bền vững: không
 * chứng minh được token chưa bị thu hồi thì không adopt,
 * Redis hồi phục thì token đăng nhập lại hợp lệ adopt bình
 * thường — không khóa vĩnh viễn.
 */
async function isSsoTokenPersistedRevoked(
  token: string,
  redis: RedisReader,
): Promise<boolean> {
  if (typeof redis.mget !== 'function') return false;
  let values: (string | null)[];
  try {
    values = await withTimeout(
      redis.mget(revokedSsoTokenRedisKey(ssoTokenFingerprint(token))),
      5000,
    );
  } catch {
    return true;
  }
  if (!Array.isArray(values) || values.length !== 1) return true;
  return values[0] !== null && values[0] !== undefined;
}

/**
 * Vòng 81 S1b: operator SSO có bị mốc đăng xuất đã chứng
 * minh của đúng người đó chặn không — LoginTime phải đọc
 * được và sau mốc đăng xuất mới chứng minh được token cấp
 * sau đăng xuất; còn lại fail-closed. Không có mốc của
 * người này thì không chặn (hành vi cũ).
 */
function isSsoOperatorBlockedByLogout(operator: OperatorModel): boolean {
  let cutoffMs: number | null = null;
  for (const entry of logoutCutoffByIdentity.values()) {
    if (sameSsoIdentity(entry, operator)) {
      cutoffMs = Math.max(cutoffMs ?? 0, entry.cutoffMs);
    }
  }
  if (cutoffMs === null) return false;
  const loginMs = operatorLoginMs(operator);
  return !Number.isFinite(loginMs) || loginMs <= cutoffMs;
}

export async function blockKnownSsoTokensByIdentity(
  identity: {
    userId?: string | null;
    userCode?: string | null;
  },
  client?: { eval?: RedisEval; set?: RedisSet },
): Promise<number> {
  // Vòng 81 S1b: ghi mốc đăng xuất đồng bộ cùng dấu thu hồi
  // để token chưa từng validate ở cổng này cũng bị chặn
  // theo LoginTime, không chỉ token đã biết vân tay. Phần
  // đồng bộ (mốc trong bộ nhớ + dấu thu hồi) chạy ngay khi
  // gọi, trước mọi await, nên adopt đua cùng tiến trình
  // không lọt trong lúc chờ ghi Redis.
  const entry = recordLogoutCutoff(identity);
  // Vòng 83 S1: xếp mốc vào hàng chờ bền vững ngay cùng
  // lượt đồng bộ với fallback bộ nhớ — Redis lỗi ở bước ghi
  // dưới đây không làm mất mốc, hàng chờ ghi lại ở lần
  // validate/đăng xuất kế tiếp khi Redis hồi phục.
  if (entry) queuePendingLogoutCutoff(entry);
  let blocked = 0;
  for (const [fingerprint, proven] of provenSsoIdentityByToken) {
    if (!sameSsoIdentity(proven, identity)) continue;
    provenSsoIdentityByToken.delete(fingerprint);
    destroySessionsLinkedToFingerprint(fingerprint);
    blocked++;
  }
  // Vòng 82 S1: bền vững hóa mốc vào Redis trước khi trả
  // về để caller (route đăng xuất/revoke) await xong mới
  // trả 200 — tiến trình khởi động lại ngay sau đăng xuất
  // vẫn còn mốc chặn token cũ. Vòng 83 S1: ghi cả hàng chờ
  // của các lần đăng xuất trước ghi lỗi, không chỉ mốc này.
  // Ghi lỗi best-effort, không ném ra caller. Vòng 85 S1:
  // cùng lượt bền vững hóa dấu thu hồi của mọi token đã biết
  // vừa chặn ở vòng lặp trên (xếp hàng đồng bộ trong
  // destroySessionsLinkedToFingerprint).
  await flushPendingLogoutPersistence(client);
  return blocked;
}

/**
 * Vòng 41 S1 (residual vòng 39–40): hủy token SSO phía máy chủ
 * khi đăng xuất — đúng gốc .NET OperatorProvider.RemoveCurrent()
 * (xóa cookie + RedisHelper.Remove(token)). Trước đây logout chỉ
 * hủy phiên BFF + xóa cookie SSO trong trình duyệt này (vòng 39),
 * khóa `OHIS:<token>` vẫn sống trong Redis tới hết hạn trượt nên
 * bản sao token ở máy/tab khác vẫn adopt lại được đúng người vừa
 * đăng xuất, không cần mật khẩu. Nay route logout gọi hàm này
 * trước khi trả 200: DEL đúng khóa của token trình kèm.
 * - Cổng dạng GUID vòng 27 áp dụng như validate: token sai dạng
 *   không chạm Redis, cookie tự chế không xóa được khóa OHIS
 *   ngoài họ phiên (Clinic:Token...) trong namespace dùng chung.
 * - Best-effort, không bao giờ ném: DEL=0 (khóa đã mất/hết hạn)
 *   là đã hủy; lỗi cấu hình/kết nối/timeout 5 giây (cùng mốc
 *   validate) trả false để route vẫn đăng xuất cục bộ + xóa
 *   cookie — Redis hỏng không được kẹt người dùng trong phiên,
 *   token sót tự hết hạn trượt 30 phút nếu không ai dùng tiếp.
 * - Chỉ hủy đúng token trình kèm; phiên BFF đã mint ở cổng khác
 *   là store riêng từng cổng, không bị chạm ở đây (residual:
 *   sống tới hết idle/trần tuyệt đối của cổng đó).
 * - Vòng 45 S1: hủy thêm mọi phiên BFF liên kết với token
 *   trong chính cổng này + ghi dấu thu hồi, làm ngay tại chỗ
 *   TRƯỚC khi await DEL — DEL lỗi/timeout vẫn không để phiên
 *   anh em sống tiếp, và adopt đang validate song song không
 *   mint được phiên mới từ token vừa thu hồi.
 * - Vòng 49 S1 (residual vòng 48, phần làm được trong một
 *   cổng): phiên của cùng người nhưng không gắn token này
 *   (đăng nhập trực tiếp ở máy/tab khác, adopt từ token SSO
 *   khác của cùng người) trước đây sống sót qua đăng xuất
 *   tới trần 12 giờ. Nay trước khi DEL còn đọc được operator
 *   của token trong Redis — danh tính đã chứng minh bằng
 *   token còn sống — và hủy mọi phiên của đúng người đó
 *   trong cổng này (destroySessionsByOperatorIdentity, cùng
 *   luật cùng-người vòng 32). Dấu thu hồi đã ghi đồng bộ
 *   trước lần đọc này nên adopt đua không mint thêm được
 *   trong lúc chờ; phiên mint xong trước đó đã nằm trong
 *   bảng liên kết hoặc bị quét theo người. Token không còn
 *   trong Redis/SIDELINED/đọc lỗi thì không có danh tính đã
 *   chứng minh: giữ nguyên hành vi cũ, chỉ hủy phiên liên
 *   kết, không đá oan phiên trực tiếp (vòng 32/45), và vẫn
 *   DEL như cũ — đọc lỗi không kẹt đăng xuất. Đọc thêm một
 *   GET có timeout 5 giây trước DEL nên đăng xuất chờ tối
 *   đa hai mốc timeout khi Redis treo.
 * - Vòng 50 S1 (residual vòng 49): token đã mất khỏi Redis
 *   trước đăng xuất (hết hạn/SIDELINED/lỗi đọc) thì quét
 *   theo danh tính đã chứng minh lúc validate thành công
 *   trong tiến trình này (provenSsoIdentityByToken), tiêu
 *   thụ ngay lần revoke đầu. Residual còn lại: phiên BFF ở
 *   cổng khác là store/tiến trình riêng, vẫn sống tới hết
 *   idle/trần của cổng đó; token chưa từng validate ở cổng
 *   này (hay sau khởi động lại) mà đã mất khỏi Redis thì
 *   phiên trực tiếp cùng người vẫn không quét được.
 * - Vòng 80 S1: danh tính đã chứng minh còn chặn mọi token
 *   SSO đã biết khác của cùng người trong cổng này
 *   (blockKnownSsoTokensByIdentity) để adopt không hồi sinh
 *   phiên vừa quét; khóa Redis của token khác không DEL
 *   được vì chỉ giữ vân tay.
 * - Vòng 81 S1b: cùng đường đó ghi mốc đăng xuất theo danh
 *   tính nên token chưa từng validate ở cổng này, cấp trước
 *   đăng xuất (LoginTime không sau mốc), cũng không adopt
 *   hồi sinh được; cổng khác vẫn là residual.
 * - Vòng 82 S1: mốc đăng xuất còn ghi bền vững vào Redis
 *   (await trong blockKnownSsoTokensByIdentity, ghi lỗi
 *   best-effort) nên khởi động lại tiến trình không mất
 *   mốc; token chết không chứng minh được danh tính thì
 *   không ghi mốc nào, chỉ DEL/xóa cookie như cũ.
 * - Vòng 83 S1: ghi mốc bền vững lỗi thì mốc nằm trong hàng
 *   chờ trong tiến trình (fallback bộ nhớ vẫn ghi đồng bộ)
 *   và được ghi lại ở lần validate/đăng xuất kế tiếp khi
 *   Redis hồi phục, thay vì bị quên hẳn tới lúc khởi động
 *   lại làm token cũ hồi sinh.
 * - Vòng 85 S1: dấu thu hồi của chính token trình kèm còn
 *   ghi bền vững vào Redis (chỉ vân tay hash, TTL 30 ngày)
 *   trước DEL ở mọi đường revoke, kể cả không chứng minh
 *   được danh tính nên không có mốc đăng xuất — DEL lỗi rồi
 *   khởi động lại tiến trình vẫn không hồi sinh được token.
 *   Ghi dấu lỗi best-effort như DEL, dấu chờ ghi lại ở lần
 *   validate/đăng xuất kế tiếp, không kẹt đăng xuất.
 * `client` chỉ để test chích fake Redis như validateSsoToken.
 */
export async function revokeSsoToken(
  token: string | undefined | null,
  client?: RedisRevoker,
): Promise<boolean> {
  if (!token || !SSO_TOKEN_GUID_RE.test(token)) return false;
  destroySessionsLinkedToSsoToken(token);
  // Vòng 50 S1: tiêu thụ danh tính đã chứng minh ngay tại
  // chỗ, đồng bộ cùng dấu thu hồi — revoke song song/trình
  // lại token chết không dùng lại được để giết phiên đăng
  // nhập lại sau đăng xuất.
  const fingerprint = ssoTokenFingerprint(token);
  const provenIdentity = provenSsoIdentityByToken.get(fingerprint);
  provenSsoIdentityByToken.delete(fingerprint);
  let redis: RedisRevoker;
  try {
    redis = client ?? redisClient();
  } catch {
    // Không lấy được client Redis vẫn quét dự phòng theo
    // danh tính đã chứng minh như khi đọc lỗi ở dưới.
    if (provenIdentity) {
      destroySessionsByOperatorIdentity(provenIdentity);
      // Vòng 80 S1: chặn adopt lại bằng token đã biết khác
      // của cùng người, không chỉ quét phiên hiện có.
      // Vòng 82 S1: await ghi mốc bền vững (best-effort,
      // cấu hình Redis hỏng thì chỉ còn mốc trong bộ nhớ).
      await blockKnownSsoTokensByIdentity(provenIdentity, client);
    } else {
      // Vòng 85 S1: không có danh tính đã chứng minh vẫn thử
      // bền vững hóa dấu thu hồi của token trình kèm (best-
      // effort; cấu hình Redis hỏng thì dấu ở lại hàng chờ).
      await flushPendingLogoutPersistence(client);
    }
    return false;
  }
  // Vòng 49 S1: đọc danh tính chủ token trước khi DEL xóa
  // mất bản ghi; best-effort như refresh TTL ở validate.
  // Vòng 50 S1: không đọc được operator (token đã mất khỏi
  // Redis/SIDELINED/lỗi đọc/client không có get) thì quét
  // theo danh tính đã chứng minh lúc validate thay vì bỏ
  // qua như vòng 49.
  let sweptByRedisIdentity = false;
  if (typeof redis.get === 'function') {
    try {
      const raw = await withTimeout(redis.get(ssoRedisKey(token)), 5000);
      if (raw && raw !== 'SIDELINED') {
        const operator = normalizeOperator(JSON.parse(raw) as unknown);
        if (operator && hasOperatorIdentity(operator)) {
          destroySessionsByOperatorIdentity(operator);
          // Vòng 80 S1: token đã biết khác của cùng người
          // cũng bị ghi dấu thu hồi, adopt không hồi sinh
          // được phiên vừa quét trong cổng này. Vòng 82 S1:
          // await ghi mốc bền vững vào cùng Redis trước DEL.
          await blockKnownSsoTokensByIdentity(operator, client);
          sweptByRedisIdentity = true;
        }
      }
    } catch {
      // Đọc/parse lỗi: rơi xuống quét dự phòng, vẫn DEL ở dưới.
    }
  }
  if (!sweptByRedisIdentity && provenIdentity) {
    destroySessionsByOperatorIdentity(provenIdentity);
    await blockKnownSsoTokensByIdentity(provenIdentity, client);
  }
  if (!sweptByRedisIdentity && !provenIdentity) {
    // Vòng 85 S1: không chứng minh được danh tính nên không
    // có mốc đăng xuất, nhưng dấu thu hồi của chính token
    // này vẫn phải bền vững trước DEL — DEL lỗi rồi khởi
    // động lại là token hồi sinh nếu chỉ còn dấu bộ nhớ.
    // (Đường có danh tính đã ghi hàng chờ trong
    // blockKnownSsoTokensByIdentity ở trên, gồm cả dấu của
    // token trình kèm xếp hàng đồng bộ lúc bắt đầu revoke.)
    await flushPendingLogoutPersistence(client);
  }
  try {
    await withTimeout(redis.del(ssoRedisKey(token)), 5000);
    return true;
  } catch {
    return false;
  }
}

/**
 * Vòng 32 S1 (gợi ý vòng 31, mẫu web-base-web vòng 31 S5 /
 * web-base-hosp dot-2515): đối chiếu danh tính SSO hiện tại
 * trước khi giữ phiên BFF cũ. Trước đây route sso-adopt thấy
 * phiên BFF còn sống là về đích ngay, không đọc cookie SSO —
 * đổi người ở SSO trên máy dùng chung (đăng xuất/đăng nhập
 * tài khoản khác ở cổng SSO) mà cookie BFF cũ còn sống thì
 * portal giữ danh tính cũ theo trượt tới trần tuyệt đối
 * 12 giờ, dữ liệu/chức năng của người cũ hiện cho người mới.
 * Chốt quyết định nằm ở lib này (phạm vi vòng 32 chỉ lib):
 * route nối resolveSsoAdoptSession thay nhánh tắt
 * "có phiên là về đích" thì hành vi production mới đổi.
 *
 * Cùng một người? userId quyết định khi cả hai phía có mã
 * thật (khác userId là người khác dù trùng userCode), thiếu
 * userId một phía mới đối chiếu userCode. Chuẩn hóa hai đầu
 * + không phân biệt hoa-thường như updateSessionOperator
 * vòng 19 (GUID/tài khoản backend có thể khác hoa); mã
 * trắng/toàn ký tự vô hình coi như vắng, mã bẩn ký tự vô
 * hình giữa chuỗi coi như vắng chứ không strip-gộp lookalike
 * thành tài khoản sạch (luật vòng 15). Không đủ cặp trường
 * để chứng minh cùng người thì false — fail-closed thay
 * phiên theo danh tính SSO đã validate.
 */
function normalizedSsoIdentityText(value: unknown): string {
  if (isBlankIdentityText(value)) return '';
  if (hasInvisibleIdentityCharMidString(value)) return '';
  return (value as string)
    .replace(
      /^[\s\p{Cc}\p{Cf}\p{Cs}\uFE00-\uFE0F\u{E0100}-\u{E01EF}]+|[\s\p{Cc}\p{Cf}\p{Cs}\uFE00-\uFE0F\u{E0100}-\u{E01EF}]+$/gu,
      '',
    )
    .toLowerCase();
}

export function sameSsoIdentity(
  a: { userId?: string | null; userCode?: string | null },
  b: { userId?: string | null; userCode?: string | null },
): boolean {
  const aId = normalizedSsoIdentityText(a.userId);
  const bId = normalizedSsoIdentityText(b.userId);
  if (aId && bId) return aId === bId;
  const aCode = normalizedSsoIdentityText(a.userCode);
  const bCode = normalizedSsoIdentityText(b.userCode);
  return Boolean(aCode && bCode && aCode === bCode);
}

/**
 * Quyết định adopt vòng 32 S1 cho route sso-adopt:
 * - `keep`: giữ nguyên phiên BFF hiện tại (cùng người với
 *   SSO, hoặc không có cookie SSO/SSO hết hạn-bị đá-lỗi Redis
 *   mà phiên trực tiếp còn sống — không đá oan đăng nhập
 *   trực tiếp vì cookie SSO cũ). Route về đích kèm
 *   refreshSessionCookieHeader(sessionId) như nhánh cũ.
 * - `adopted`: đã hủy phiên cũ (nếu có) và mint phiên mới
 *   đúng operator SSO — người khác, không chứng minh được
 *   cùng người, chưa có phiên, hoặc phiên cũ chết song song
 *   trong lúc validate. Route về đích kèm
 *   sessionCookieHeader(sessionId, expiresAt).
 * - `login`: không phiên BFF dùng được và SSO không
 *   validate được. Route về /login?next=... như cũ.
 * Mint lỗi (production thiếu secret mạnh) ném ra cho route
 * catch về login; phiên cũ khác người đã hủy trước mint nên
 * không giữ lại danh tính đã biết là khác người SSO.
 * `client` chỉ để test chích fake Redis như validateSsoToken.
 */
export type SsoAdoptResolution =
  | { kind: 'keep'; operator: OperatorModel }
  | {
      kind: 'adopted';
      operator: OperatorModel;
      sessionId: string;
      expiresAt: number;
    }
  | { kind: 'login' };

export async function resolveSsoAdoptSession(input: {
  sessionId: string | undefined | null;
  ssoToken: string | undefined | null;
  client?: RedisReader;
}): Promise<SsoAdoptResolution> {
  const current = getSession(input.sessionId);
  // Token toàn khoảng trắng tính như thiếu cookie SSO —
  // không chạm Redis, giữ phiên trực tiếp như cũ.
  if (!input.ssoToken?.trim()) {
    return current ? { kind: 'keep', operator: current } : { kind: 'login' };
  }
  const ssoOperator = await validateSsoToken(input.ssoToken, input.client);
  // Vòng 45 S1: token đã bị thu hồi ở cổng này (đăng xuất song
  // song trong lúc validate, validate đọc Redis xong trước DEL)
  // thì không mint phiên mới từ nó nữa; xử như SSO chết ở dưới
  // — phiên liên kết đã bị revoke hủy nên alive rỗng -> login,
  // phiên trực tiếp chưa từng gắn token này vẫn keep như cũ.
  // Vòng 81 S1b: kiểm lại mốc đăng xuất tại điểm quyết định
  // như dấu thu hồi — đăng xuất ghi mốc trong lúc validate
  // đang chờ Redis thì token cấp trước đăng xuất, kể cả chưa
  // từng validate ở cổng này, cũng không mint/keep theo nó.
  // Vòng 85 S1: kiểm lại cả dấu thu hồi bền vững tại điểm
  // mint này — đăng xuất ở tiến trình khác ghi dấu vào Redis
  // ngay sau khi validate trả operator thì vẫn không mint/
  // keep theo token vừa bị thu hồi. Không lấy được client
  // để kiểm (cấu hình Redis hỏng giữa chừng) thì fail-closed
  // như SSO chết ở dưới.
  let persistedRevoked = false;
  if (ssoOperator) {
    try {
      persistedRevoked = await isSsoTokenPersistedRevoked(
        input.ssoToken,
        input.client ?? redisClient(),
      );
    } catch {
      persistedRevoked = true;
    }
  }
  if (
    !ssoOperator ||
    persistedRevoked ||
    isSsoTokenRevoked(input.ssoToken) ||
    isSsoOperatorBlockedByLogout(ssoOperator)
  ) {
    // SSO chết/bị đá/lỗi: chỉ keep khi record còn sống tại
    // thời điểm trả quyết định (bị hủy song song trong lúc
    // validate thì về login, không keep cookie chết).
    const alive = current ? getSession(input.sessionId) : null;
    return alive ? { kind: 'keep', operator: alive } : { kind: 'login' };
  }
  if (current && sameSsoIdentity(current, ssoOperator)) {
    // Cùng một người: giữ nguyên phiên cũ, kể cả cơ sở đã
    // chuyển bằng switch-org (operator SSO mang cơ sở gốc,
    // ghi đè sẽ mất lựa chọn). Record chết song song thì rơi
    // xuống mint lại từ token SSO đã trình, không keep chết.
    const alive = getSession(input.sessionId);
    if (alive) {
      // Vòng 45 S1: token đã validate + cùng người nên phiên
      // này thuộc về token đó — đăng xuất thu hồi token sau
      // này hủy cả phiên trực tiếp đã keep theo token.
      linkSessionToSsoToken(input.ssoToken, input.sessionId);
      return { kind: 'keep', operator: alive };
    }
  }
  // Người khác / không chứng minh được cùng người / chưa có
  // phiên: hủy phiên cũ TRƯỚC khi mint để id cũ không sống
  // song song với danh tính mới.
  if (current) destroySession(input.sessionId);
  const session = createSession(ssoOperator);
  // Vòng 45 S1: gắn phiên mới với token đã mint ra nó ngay
  // trong cùng lượt đồng bộ, không để khoảng đua với revoke.
  linkSessionToSsoToken(input.ssoToken, session.id);
  return {
    kind: 'adopted',
    operator: ssoOperator,
    sessionId: session.id,
    expiresAt: session.expiresAt,
  };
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
