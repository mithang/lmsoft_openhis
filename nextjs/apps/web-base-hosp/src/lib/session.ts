import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import Redis from 'ioredis';
import {
  OperatorModelSchema,
  type OperatorModel,
} from '@his-next/shared-types';
import {
  BFF_SESSION_SECRET_MIN_LENGTH,
  identitySigningSecret,
  productionIdentitySecretError,
  redisPassword,
  redisUrl,
} from './env';

/**
 * Session BFF — Redis store bền + cache in-memory, server-only (dot-2767).
 * - Tạo sau khi BFF verify qua BaseAPI CheckPwd (AllowAnonymous).
 *   BuildLoginStatusOpr (OperatorModel đầy đủ) CẦN JWT nên BLOCKED — session
 *   chỉ chứa danh tính đã verify (UserId/UserCode/TopOrganizeId), không bịa vai trò.
 *   (Session nhận từ SSO qua /api/auth/sso-adopt thì CÓ OperatorModel đầy đủ
 *   từ Redis — xem src/lib/sso-adopt.ts, dot-95 theo mẫu dot-84.)
 * - Sliding 30 phút, giống SSO .NET (OperatorProvider._LoginStatusKeepMinute=30).
 *   dot-2767 (quyết định docs/decisions-vn-group34.md mục 4): thêm
 *   absolute cap 12 giờ từ lúc mint — slide không vượt cap, adopt lại
 *   cùng danh tính kế thừa mốc cap của predecessor (không lách cap),
 *   login trực tiếp/đổi danh tính (xác thực mới) reset cap tường minh.
 * - Cookie httpOnly `ohis_next_session_base_hosp`, SameSite=Lax, Path=/.
 *   dot-2792 (X-04/X-09, quyết định mục 4): Secure khi production
 *   hoặc NEXT_PUBLIC_APP_URL https (không có
 *   công tắc hạ Secure ở production) — trước đây chỉ
 *   NODE_ENV=production nên deploy https staging/custom-server cấp
 *   cookie phiên không Secure. Ký HMAC giá trị cookie: dot-2813
 *   làm sweep migration này — signed `id.sig` khi secret hợp lệ,
 *   normalize tại mọi entry public nên helper test bare-id ngoài
 *   production không vỡ, cookie live bare tự lành qua adopt/login
 *   (chi tiết ở resolvePresentedSessionId).
 *   dot-2390 (D1 vòng review 1): Max-Age cookie phải refresh theo hoạt động
 *   qua refreshSessionCookieHeader/withSessionRefresh ở response BFF sau
 *   guard; trước đây Max-Age cố định lúc login nên browser xóa cookie sau
 *   30 phút dù server session đã slide -> logout cứng khi đang dùng.
 * - Đây là session BFF-LOCAL, không phải token Redis của SSO. Nhận phiên SSO
 *   .NET qua /api/auth/sso-adopt (dot-95): đọc Redis `OHIS:<token>` theo đúng
 *   hợp đồng UA + mẫu HOSP NX2-002 — xem src/lib/sso-adopt.ts (vì sao không
 *   qua BaseAPI GetUserInfo: lỗi điều kiện ngược trong GetUserDataCache).
 *   Ghi chú cũ "cần GetUserInfo (JWT), BLOCKED-JWT" là sai — đã đính chính
 *   trong vòng này (như dot-87..94).
 * - dot-2767 (X-06, quyết định mục 4): Redis là store bền (bền qua
 *   restart, share multi-instance), cache in-memory giữ API sync cho
 *   caller rộng (applySessionCookie ~299 điểm gọi — async hoá toàn bộ
 *   là đổi kiến trúc không cần thiết). Mọi mutation write-through Redis
 *   qua hàng đợi tuần tự hoá trong process; đường async tối thiểu
 *   (guard getOrAdoptSession + 4 auth route) await hydrateSession
 *   trước khi tin phiên và create/destroySessionPersisted khi
 *   mint/hủy. Restart: cache trống, guard hydrate record từ Redis —
 *   cả phiên login trực tiếp không cookie SSO cũng sống tiếp, hết
 *   residual X-06 cũ. Tombstone/lineage/dead-registry cũng persist
 *   Redis (family index theo tổ tiên UUID) nên logout/rotation ở
 *   instance này chặn adopt/hậu duệ ở instance khác.
 * - Fail-closed khi Redis lỗi (không fail-open về in-memory): mint
 *   không ghi được Redis thì không cấp cookie, hydrate lỗi + cache
 *   miss thì null, production thiếu REDIS_URL thì không mint. Cache
 *   hit khi Redis chớp tắt vẫn theo grace dot-2670 đã duyệt (idle/
 *   cap/grace vẫn chặn; store lỗi quá SESSION_STORE_GRACE_MS thì
 *   getSession fail-closed tới khi Redis hồi phục). Ngoài production
 *   thiếu REDIS_URL là chế độ memory cho dev/test (demo in-memory
 *   được phép theo quyết định mục 4, X-06 chỉ promote khi Redis live
 *   PASS restart không logout — residual live-check parent).
 */
import { SESSION_COOKIE } from './cookies';
export { SESSION_COOKIE };
const SESSION_TTL_MS = 30 * 60 * 1000;

/**
 * dot-2789: dung sai lệch đồng hồ giữa instance khi validate timestamp
 * payload Redis (snapshot/dead) — mốc tương lai xa hơn dung sai này là
 * payload sửa tay/hỏng, fail-closed như tiền lệ dot-2767 chặn
 * createdAt/expiresAt tương lai.
 */
const SESSION_CLOCK_SKEW_MS = 60 * 1000;

/** dot-2789: trần độ dài identityKey trong dead-entry phía Redis. */
const SESSION_IDENTITY_KEY_MAX = 256;

/** dot-2767: absolute cap 12 giờ (quyết định mục 4), slide không vượt. */
export const SESSION_ABSOLUTE_CAP_MS = 12 * 60 * 60 * 1000;

/**
 * dot-2767: cache hit được sống tiếp khi Redis store lỗi trong grace
 * này (khớp grace revalidate SSO dot-2670 — cùng một Redis); quá
 * grace mà store chưa hồi phục thì fail-closed, không sliding vô hạn
 * trên cache khi store bền không ghi/đọc được.
 */
export const SESSION_STORE_GRACE_MS = 5 * 60 * 1000;

/** Tiền tố key Redis của session BFF — tách khỏi phiên SSO `OHIS:<token>`. */
export const SESSION_REDIS_KEY_PREFIX = 'OHIS:BFFSESS:base-hosp';

/**
 * dot-2390: khoảng tối thiểu giữa hai lần cấp lại Set-Cookie refresh.
 * 60 giây đủ thưa để không gắn header vào mọi response, đủ dày để cookie
 * browser không bao giờ tụt quá ~1 phút so với mốc slide server (idle thật
 * vẫn hết hạn ở 30 phút phía server như SSO).
 */
export const SESSION_COOKIE_REFRESH_INTERVAL_MS = 60 * 1000;

interface SessionRecord {
  operator: OperatorModel;
  expiresAt: number;
  /** dot-2767: mốc mint (kế thừa khi adopt cùng danh tính) cho cap 12h. */
  createdAt: number;
  /** dot-2767: expiresAt đã persist Redis gần nhất, throttle ghi slide. */
  persistedExpiresAt: number;
  /** dot-2767: family index Redis đã đăng ký chưa (chỉ ghi lần đầu). */
  familyPersisted: boolean;
  /** Mốc cấp cookie gần nhất (login/adopt/refresh) để throttle refresh. */
  cookieIssuedAt: number;
  /**
   * dot-2639: nguồn mint session. 'sso' = adopt từ phiên SSO (cookie SSO
   * là nguồn danh tính, revalidate định kỳ ở session-adopt); 'direct' =
   * login form trực tiếp (danh tính tường minh, cookie SSO cũ/khác người
   * không được giành phiên). Mặc định 'direct' để caller cũ an toàn.
   */
  origin: 'sso' | 'direct';
  /** Mốc validate SSO gần nhất (mint adopt/revalidate) để throttle 60s. */
  ssoCheckedAt: number;
  /**
   * dot-2670: mốc validate SSO THÀNH CÔNG gần nhất (mint adopt hoặc
   * revalidate cùng/khác người hợp lệ). Khác ssoCheckedAt (ghi cả khi
   * SSO chết/lỗi để throttle): grace fail-closed ở session-adopt tính
   * từ mốc này, nên SSO chết/SIDELINED kéo dài không sliding vô hạn.
   */
  ssoLastOkAt: number;
  /**
   * dot-2750: lineage id tổ tiên mà phiên này mint thay (adopt từ id
   * chết/rotation/login trình id cũ), mới nhất trước, cap
   * SESSION_LINEAGE_MAX. Destroy tường minh (tombstone) một id tổ
   * tiên hủy + tombstone cả hậu duệ: browser chưa nhận id mới nên
   * logout song song trình id CŨ, không trình id mới để cổng
   * tombstone dot-2738 chặn Set-Cookie đang bay.
   */
  ancestors: string[];
}

/**
 * dot-2670: operator lưu trong store và trả ra đều là bản clone sâu.
 * Trước đây getSession trả thẳng reference trong Map: caller mutate
 * (isRoot/roleIdList/userCode) là leo thang danh tính cho mọi request
 * sau của session đó; mutate object đã truyền vào create/update cũng
 * đổi record. OperatorModel là dữ liệu phẳng (string/bool/string[])
 * nên structuredClone an toàn và rẻ ở nhịp guard.
 */
function cloneOperator(operator: OperatorModel): OperatorModel {
  return structuredClone(operator);
}
const store = new Map<string, SessionRecord>();

/**
 * Id session do createSession mint là UUID (randomUUID); header chỉ
 * nhận token cookie-safe (chữ/số/._~- , tối đa 128) — đủ chứa UUID,
 * chặn ';'/CRLF/khoảng trắng/'=' của injection.
 */
const SESSION_ID_RE = /^[A-Za-z0-9._~-]{1,128}$/;

/**
 * dot-2756: id thật createSession mint là UUID (randomUUID) nên chỉ
 * tổ tiên dạng UUID mới mở rộng hủy theo họ / vào lineage registry
 * dot-2762: id rác ngắn trình kèm lúc adopt/login (vd "x") có thể
 * trùng giữa các cookie jar không liên quan, logout một phiên
 * không được đá phiên lạ cùng id rác. Destroy trực tiếp id rác đó
 * vẫn hủy hậu duệ của nó như dot-2750 (phải trình đúng id đó mới
 * gọi được đường này).
 */
const SESSION_UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * dot-2813 (X-04/X-09, residual ký cookie dot-2792): cookie session
 * ký HMAC-SHA256 `id.sig` bằng BFF_SESSION_SECRET (domain riêng,
 * cùng tiêu chí secret hợp lệ với identitySig) khi secret đặt
 * tường minh — staging đã đặt secret nên cookie cấp ra là signed.
 * Store/Redis/tombstone/lineage nội bộ giữ id trần; mọi entry
 * public normalize giá trị trình kèm qua resolvePresentedSessionId:
 * - signed hợp lệ -> id trần.
 * - signed sai/thiếu secret để verify -> null fail-closed mọi môi
 *   trường (không lùi về tin id trần trong signed).
 * - bare-id: production + secret hợp lệ -> null (ai lấy được id
 *   trần từ log/cache không trình thẳng được; cookie cũ bare
 *   trước migration tự lành qua adopt SSO/login mint signed,
 *   không khóa cứng); ngoài production hoặc chưa có secret giữ
 *   bare cho dev/test/demo staged như cũ (helper test bare-id
 *   không vỡ, production thiếu secret đã bị launcher/dispatch/
 *   callBase chặn riêng).
 * dot-2817 (review147, X-04/X-09): đặt secret MẠNH (>=32) là bật
 * signed-only bất kể NODE_ENV — staging đã đặt secret mà chạy
 * NODE_ENV khác production trước đây vẫn nhận bare-id, HMAC vô
 * nghĩa. Production thiếu secret hợp lệ cũng từ chối bare (không
 * chỉ dựa launcher/callBase: BFF route ngoài callBase vẫn tin
 * phiên) và createSessionPersisted không mint phiên bare. Chỉ
 * ký bằng secret mạnh: secret ngắn ngoài production trước đây
 * vẫn ký, chữ ký trong cookie là oracle brute-force offline.
 * Ngoại lệ hướng an toàn ở resolveDestroyableSessionId.
 */
const SESSION_COOKIE_SIG_DOMAIN = 'ohis-next-session-cookie:base-hosp:v1';

/** Secret đủ mạnh để ký cookie / bật signed-only (>=32, không dev). */
function strongSessionSecret(): string | null {
  const secret = identitySigningSecret();
  return secret && secret.length >= BFF_SESSION_SECRET_MIN_LENGTH
    ? secret
    : null;
}

function sessionCookieSignature(id: string): string | null {
  const secret = strongSessionSecret();
  if (!secret) return null;
  return createHmac('sha256', secret)
    .update(`${SESSION_COOKIE_SIG_DOMAIN}|${id.length}:${id}`)
    .digest('base64url');
}

/** Giá trị cookie cho id trần: signed khi có secret hợp lệ, else bare. */
export function sessionCookieValue(id: string): string {
  const sig = sessionCookieSignature(id);
  return sig ? `${id}.${sig}` : id;
}

/** Normalize giá trị cookie trình kèm -> id trần nội bộ hoặc null. */
export function resolvePresentedSessionId(
  presented: string | undefined | null,
): string | null {
  if (!presented || !SESSION_ID_RE.test(presented)) return null;
  const dot = presented.lastIndexOf('.');
  if (dot > 0) {
    const id = presented.slice(0, dot);
    const sig = presented.slice(dot + 1);
    if (!SESSION_UUID_RE.test(id) || !sig) return null;
    const expected = sessionCookieSignature(id);
    if (!expected) return null;
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    return a.length === b.length && timingSafeEqual(a, b) ? id : null;
  }
  if (process.env.NODE_ENV === 'production' || strongSessionSecret()) {
    return null;
  }
  return presented;
}

/**
 * dot-2817: resolve cho đường HỦY phiên/tombstone-check — bare
 * UUID vẫn hủy được kể cả signed-only/production. Logout/login
 * rotation trình cookie bare cũ (trước migration) phải hủy được
 * record + tombstone chặn adopt đang bay; biết id trần chỉ hủy
 * được phiên (DoS tự thân) chứ không giả danh được, nên ngoại lệ
 * này không mở đường tin danh tính. Signed sai vẫn null như cũ
 * (không lùi về id trần trong signed để hủy phiên người khác
 * bằng sig giả). Id rác không UUID giữ luật resolve thường
 * (dev/test destroy id helper như cũ).
 */
function resolveDestroyableSessionId(
  presented: string | undefined | null,
): string | null {
  if (presented && SESSION_UUID_RE.test(presented)) return presented;
  return resolvePresentedSessionId(presented);
}

/**
 * dot-2416: adopt từ SSO có thể mint session mà cookie không tới được
 * browser ngay (RSC requireOperator không Set-Cookie khi render; client
 * API không lưu cookie) — các record mồ côi đó không ai chạm tới để
 * getSession xóa. Khi store lớn, createSession quét xóa record đã hết
 * hạn để Map in-memory không phình vô hạn; record còn sống giữ nguyên.
 */
const SESSION_STORE_PRUNE_THRESHOLD = 1000;

const SESSION_LINEAGE_MAX = 16;

/**
 * dot-2762: lineage registry ngắn hạn cho id đã chết. Record bị
 * xóa (destroy grace/thường, hết hạn idle, prune store, destroy
 * tường minh/hậu duệ) trước đây mang ancestors đi theo: logout/
 * login trình id đó không truy được anh-em chia sẻ tổ tiên UUID
 * (residual report dot-2756), adopt trình id đã chết mint phiên
 * mới mất chuỗi tổ tiên cũ. Registry nhớ ancestors UUID của
 * record trong TTL session (30 phút — đủ phủ tuổi thọ anh-em mồ
 * côi chưa slide; anh-em đã slide thì cookie jar đã giữ id đó),
 * trần cứng + quét hết hạn như tombstone để không phình bộ nhớ.
 * Chỉ ancestors UUID: id rác không vào registry. dot-2767: entry
 * còn mang createdAt/origin/identityKey để adopt cùng danh tính kế
 * thừa absolute cap của predecessor đã chết và persist sang Redis
 * (dead key) — restart/instance khác vẫn truy được họ + mốc cap.
 * Entry ghi cả khi ancestors rỗng (phiên đầu tiên chết vì cap vẫn
 * phải chặn re-adopt lách cap), trần cứng vẫn chặn phình bộ nhớ.
 */
const SESSION_DEAD_LINEAGE_MAX = 10000;
interface DeadLineageEntry {
  ancestors: string[];
  createdAt: number;
  origin: 'sso' | 'direct';
  identityKey: string;
  expiresAt: number;
}
const deadLineage = new Map<string, DeadLineageEntry>();

/** Khóa danh tính so cùng-người cho kế thừa cap (UserId ưu tiên). */
function identityKey(operator: OperatorModel): string {
  return operator.userId?.trim() || operator.userCode?.trim() || '';
}

/**
 * dot-2789: nạp dead-entry vào registry với trần cứng dùng chung cho
 * rememberDeadLineage (local) và hydrateSession (phía Redis) — registry
 * đầy thì quét entry hết hạn trước, vẫn đầy thì evict cũ nhất. Trước
 * đây hydrate rớt entry Redis khi đầy: restart adopt mất lineage + mốc
 * cap của predecessor đã chết.
 */
function setDeadLineageEntry(id: string, entry: DeadLineageEntry): void {
  const now = Date.now();
  if (deadLineage.size >= SESSION_STORE_PRUNE_THRESHOLD) {
    for (const [key, existing] of deadLineage) {
      if (existing.expiresAt < now) deadLineage.delete(key);
    }
  }
  deadLineage.delete(id);
  while (deadLineage.size >= SESSION_DEAD_LINEAGE_MAX) {
    const oldest = deadLineage.keys().next().value;
    if (oldest === undefined) break;
    deadLineage.delete(oldest);
  }
  deadLineage.set(id, entry);
}

function rememberDeadLineage(
  id: string,
  rec: SessionRecord,
): DeadLineageEntry | null {
  if (!SESSION_ID_RE.test(id)) return null;
  const uuidAncestors = rec.ancestors.filter((ancestor) =>
    SESSION_UUID_RE.test(ancestor),
  );
  const entry: DeadLineageEntry = {
    ancestors: uuidAncestors,
    createdAt: rec.createdAt,
    origin: rec.origin,
    identityKey: identityKey(rec.operator),
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
  setDeadLineageEntry(id, entry);
  return entry;
}

function deadLineageEntry(
  id: string | undefined | null,
): DeadLineageEntry | null {
  if (!id) return null;
  const entry = deadLineage.get(id);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    deadLineage.delete(id);
    return null;
  }
  return entry;
}

function deadLineageAncestors(id: string | undefined | null): string[] {
  const entry = deadLineageEntry(id);
  return entry ? [...entry.ancestors] : [];
}

/**
 * Xóa record + nhớ lineage vào registry dot-2762 + write-through
 * Redis (del record, set dead key) dot-2767. Mọi đường xóa record
 * qua đây; đường async cần chắc chắn bền thì await bản persisted.
 */
function removeRecord(id: string): SessionRecord | undefined {
  const rec = store.get(id);
  if (!rec) return undefined;
  store.delete(id);
  const entry = rememberDeadLineage(id, rec);
  scheduleRemoveRecord(id, entry);
  return rec;
}

/**
 * dot-2767: hạ tầng Redis store. Client riêng của session (1 kết nối
 * lười/process, như health-probe) tách khỏi client sso-adopt để
 * session.ts không phụ thuộc vòng vào sso-adopt; cùng REDIS_URL/
 * REDIS_PASSWORD server-only, không log/in giá trị. Lệnh Redis có
 * timeout 3s (client thật) để guard không treo khi Redis đứng hình;
 * client chích từ test không race timeout (fake timers).
 */
export interface SessionStoreClient {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, px: 'PX', ttlMs: number): Promise<unknown>;
  del(...keys: string[]): Promise<number>;
  sadd(key: string, ...members: string[]): Promise<number>;
  smembers(key: string): Promise<string[]>;
  pexpire(key: string, ttlMs: number): Promise<number>;
  pttl(key: string): Promise<number>;
}

export type SessionStoreMode = 'redis' | 'memory' | 'unavailable';

let injectedClient: SessionStoreClient | null | undefined;
let envClient: Redis | null = null;

/**
 * Chích fake Redis cho test (null/undefined = quay về env). Production
 * không gọi hàm này; nó chỉ đổi client, không nới bất kỳ cổng nào.
 */
export function setSessionStoreClientForTests(
  client: SessionStoreClient | null | undefined,
): void {
  injectedClient = client;
  storeDownSince = 0;
  storeSeq = 0;
  lastFailedSeq = 0;
}

/**
 * Chế độ store: có client chích/REDIS_URL -> redis; production thiếu
 * REDIS_URL -> unavailable (fail-closed, không fail-open in-memory);
 * ngoài production thiếu -> memory (dev/test/demo theo quyết định).
 */
export function sessionStoreMode(): SessionStoreMode {
  if (injectedClient) return 'redis';
  if (process.env.REDIS_URL?.trim()) return 'redis';
  return process.env.NODE_ENV === 'production' ? 'unavailable' : 'memory';
}

function storeClient(): { client: SessionStoreClient; timeoutMs: number } {
  if (injectedClient) return { client: injectedClient, timeoutMs: 0 };
  if (!envClient) {
    envClient = new Redis(redisUrl(), {
      password: redisPassword() || undefined,
      lazyConnect: true,
      connectTimeout: 5000,
      maxRetriesPerRequest: 1,
    });
    // ioredis ném 'error' không listener sẽ crash process — nuốt ở
    // đây, lỗi lệnh vẫn trả qua promise để fail-closed xử lý.
    envClient.on('error', () => {});
  }
  return { client: envClient as unknown as SessionStoreClient, timeoutMs: 3000 };
}

async function storeCmd<T>(fn: (client: SessionStoreClient) => Promise<T>): Promise<T> {
  const { client, timeoutMs } = storeClient();
  const run = fn(client);
  if (!timeoutMs) return run;
  return Promise.race([
    run,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Hết thời gian chờ kho phiên đăng nhập')), timeoutMs),
    ),
  ]);
}

const sessKey = (id: string) => `${SESSION_REDIS_KEY_PREFIX}:sess:${id}`;
const tombKey = (id: string) => `${SESSION_REDIS_KEY_PREFIX}:tomb:${id}`;
const deadKey = (id: string) => `${SESSION_REDIS_KEY_PREFIX}:dead:${id}`;
const famKey = (ancestorId: string) =>
  `${SESSION_REDIS_KEY_PREFIX}:fam:${ancestorId}`;

/**
 * Hàng đợi write-through tuần tự hoá trong process: thứ tự lệnh Redis
 * khớp thứ tự mutation local (create -> destroy không bị ghi đè hồi
 * sinh), caller async await đúng promise của mutation của mình.
 * Task lỗi ghi storeDownSince cho grace fail-closed ở getSession;
 * task thành công xóa mốc lỗi.
 */
let storeQueue: Promise<void> = Promise.resolve();
let storeDownSince = 0;
let storeSeq = 0;
let lastFailedSeq = 0;

/** Mốc seq write-through hiện tại, chụp trước mutation cần kiểm bền. */
export function sessionStoreWriteSeq(): number {
  return storeSeq;
}

function scheduleStore(task: () => Promise<void>): Promise<void> {
  if (sessionStoreMode() === 'memory') return Promise.resolve();
  const seq = ++storeSeq;
  const run = storeQueue.then(async () => {
    try {
      await task();
      storeDownSince = 0;
    } catch (e) {
      if (!storeDownSince) storeDownSince = Date.now();
      lastFailedSeq = Math.max(lastFailedSeq, seq);
      throw e;
    }
  });
  storeQueue = run.catch(() => {});
  return run;
}

/**
 * Chờ hàng đợi write-through xả hết; false nếu có task lỗi sau mốc
 * sinceSeq (mặc định: bất kỳ task lỗi nào từ đầu process).
 */
export async function flushSessionStore(sinceSeq = 0): Promise<boolean> {
  await storeQueue;
  return lastFailedSeq <= sinceSeq;
}

interface SessionSnapshot {
  operator: OperatorModel;
  expiresAt: number;
  createdAt: number;
  cookieIssuedAt: number;
  origin: 'sso' | 'direct';
  ssoCheckedAt: number;
  ssoLastOkAt: number;
  ancestors: string[];
}

function snapshotOf(rec: SessionRecord): SessionSnapshot {
  return {
    operator: cloneOperator(rec.operator),
    expiresAt: rec.expiresAt,
    createdAt: rec.createdAt,
    cookieIssuedAt: rec.cookieIssuedAt,
    origin: rec.origin,
    ssoCheckedAt: rec.ssoCheckedAt,
    ssoLastOkAt: rec.ssoLastOkAt,
    ancestors: [...rec.ancestors],
  };
}

async function persistSnapshotNow(
  id: string,
  snapshot: SessionSnapshot,
  includeFamily: boolean,
): Promise<void> {
  const now = Date.now();
  const ttlMs = snapshot.expiresAt - now;
  if (ttlMs <= 0) return;
  await storeCmd((c) => c.set(sessKey(id), JSON.stringify(snapshot), 'PX', ttlMs));
  // Family index: hậu duệ đăng ký dưới mỗi tổ tiên UUID để destroy
  // tường minh tổ tiên ở instance khác tìm được hậu duệ/anh-em.
  const famTtlMs =
    snapshot.createdAt + SESSION_ABSOLUTE_CAP_MS + SESSION_TOMBSTONE_TTL_MS - now;
  for (const ancestor of includeFamily ? snapshot.ancestors : []) {
    if (!SESSION_UUID_RE.test(ancestor)) continue;
    await storeCmd((c) => c.sadd(famKey(ancestor), id));
    if (famTtlMs > 0) {
      await storeCmd((c) => c.pexpire(famKey(ancestor), famTtlMs));
    }
  }
  const rec = store.get(id);
  if (rec) {
    if (rec.persistedExpiresAt < snapshot.expiresAt) {
      rec.persistedExpiresAt = snapshot.expiresAt;
    }
    if (includeFamily) rec.familyPersisted = true;
  }
}

function schedulePersistRecord(id: string): Promise<void> {
  const rec = store.get(id);
  if (!rec) return Promise.resolve();
  const snapshot = snapshotOf(rec);
  const includeFamily = !rec.familyPersisted;
  return scheduleStore(() => persistSnapshotNow(id, snapshot, includeFamily));
}

/**
 * Persist record hiện tại và chờ kết quả (guard sau update operator).
 * Memory mode -> true; unavailable/Redis lỗi/record mất -> false để
 * caller fail-closed thay vì tin danh tính chưa bền.
 */
export async function persistSessionRecord(
  presentedId: string | undefined | null,
): Promise<boolean> {
  const id = resolvePresentedSessionId(presentedId);
  // dot-2827: không persist hồi sinh record đã tombstone.
  if (!id || sessionTrustBlocked(id) || !store.get(id)) return false;
  if (sessionStoreMode() === 'unavailable') return false;
  try {
    await schedulePersistRecord(id);
    return true;
  } catch {
    return false;
  }
}

function scheduleRemoveRecord(
  id: string,
  entry: DeadLineageEntry | null,
): Promise<void> {
  if (!SESSION_ID_RE.test(id)) return Promise.resolve();
  return scheduleStore(async () => {
    await storeCmd((c) => c.del(sessKey(id)));
    if (entry) {
      const ttlMs = entry.expiresAt - Date.now();
      if (ttlMs > 0) {
        await storeCmd((c) =>
          c.set(
            deadKey(id),
            JSON.stringify({
              ancestors: entry.ancestors,
              createdAt: entry.createdAt,
              origin: entry.origin,
              identityKey: entry.identityKey,
            }),
            'PX',
            ttlMs,
          ),
        );
      }
    }
  });
}

/**
 * Write-through destroy tường minh cả họ sang Redis: tombstone trước
 * (hydrate instance khác chặn ngay cả khi del record lỗi sau đó),
 * rồi del record của id + tổ tiên UUID + hậu duệ/anh-em tìm qua
 * family index. Id rác không UUID chỉ tombstone chính nó như local.
 * dot-2774: ghi thêm dead-key (TTL idle 30m) cho MỌI thành viên họ
 * chưa có dead-key — tombstone chỉ 60s, instance khác đang cache
 * hậu duệ mà request tới sau khi tombstone hết hạn trước đây hydrate
 * cache-hit không thấy tomb/dead nên tin cache + slide hồi sinh
 * record đã logout. Dead entry lấy từ snapshot Redis của chính
 * thành viên (ancestors/createdAt/origin/identityKey cho kế thừa
 * cap + truy họ); snapshot mất/hỏng thì entry tối thiểu mang chuỗi
 * tổ tiên đã biết. Dead-key sẵn có (removeRecord local ghi trước
 * trong cùng hàng đợi) giữ nguyên, không ghi đè mất lineage.
 */
function scheduleDestroyFamilyRedis(
  id: string,
  ancestors: string[],
  localDescendants: string[],
): Promise<void> {
  return scheduleStore(async () => {
    const uuidAncestors = ancestors.filter((a) => SESSION_UUID_RE.test(a));
    const family = new Set<string>([id, ...uuidAncestors, ...localDescendants]);
    for (const keyId of [id, ...uuidAncestors]) {
      for (const member of await storeCmd((c) => c.smembers(famKey(keyId)))) {
        if (SESSION_ID_RE.test(member)) family.add(member);
      }
    }
    for (const member of family) {
      await storeCmd((c) =>
        c.set(tombKey(member), '1', 'PX', SESSION_TOMBSTONE_TTL_MS),
      );
    }
    const now = Date.now();
    for (const member of family) {
      if (await storeCmd((c) => c.get(deadKey(member)))) continue;
      const raw = await storeCmd((c) => c.get(sessKey(member)));
      const snapshot = raw ? parseSessionSnapshot(raw, now) : null;
      const entry = snapshot
        ? {
            ancestors: snapshot.ancestors.filter((a) =>
              SESSION_UUID_RE.test(a),
            ),
            createdAt: snapshot.createdAt,
            origin: snapshot.origin,
            identityKey: identityKey(snapshot.operator),
          }
        : {
            // dot-2789: kẹp trần lineage như mọi dead-entry khác —
            // id + 16 tổ tiên = 17 phần tử sẽ bị parseDeadEntry
            // strict reject, dead tối thiểu mất tác dụng fail-closed.
            ancestors: [id, ...uuidAncestors]
              .filter((a) => a !== member && SESSION_UUID_RE.test(a))
              .slice(0, SESSION_LINEAGE_MAX),
            createdAt: now,
            origin: 'direct' as const,
            identityKey: '',
          };
      await storeCmd((c) =>
        c.set(deadKey(member), JSON.stringify(entry), 'PX', SESSION_TTL_MS),
      );
    }
    await storeCmd((c) => c.del(...[...family].map(sessKey)));
  });
}

export interface SessionLineage {
  predecessorId?: string | null;
  /** Ancestors của predecessor chụp TRƯỚC khi destroy nó (rotation). */
  ancestors?: string[];
  /**
   * dot-2767: xác thực mới (login CheckPwd/đổi danh tính) reset
   * absolute cap thay vì kế thừa mốc cap của predecessor cùng người.
   */
  resetAbsoluteCap?: boolean;
}

/** Record hết hạn idle hoặc chạm absolute cap 12h chưa. */
function recordExpired(rec: SessionRecord, now: number): boolean {
  return (
    rec.expiresAt < now || now >= rec.createdAt + SESSION_ABSOLUTE_CAP_MS
  );
}

/** Slide idle 30m nhưng không vượt absolute cap; trả expiresAt mới. */
function slideRecord(rec: SessionRecord, now: number): number {
  rec.expiresAt = Math.min(
    now + SESSION_TTL_MS,
    rec.createdAt + SESSION_ABSOLUTE_CAP_MS,
  );
  return rec.expiresAt;
}

/**
 * dot-2767: slide đã lệch khỏi mốc persist >=60s thì write-through
 * (restart mất tối đa ~60s slide, như throttle cookie dot-2390);
 * ghi mỗi request là thừa tải Redis ở nhịp guard.
 */
function scheduleSlidePersist(id: string, rec: SessionRecord): void {
  if (rec.expiresAt - rec.persistedExpiresAt >= SESSION_COOKIE_REFRESH_INTERVAL_MS) {
    schedulePersistRecord(id).catch(() => {});
  }
}

export function createSession(
  operator: OperatorModel,
  origin: 'sso' | 'direct' = 'direct',
  lineage?: SessionLineage,
): { id: string; expiresAt: number } {
  const id = randomUUID();
  const now = Date.now();
  // dot-2827 (X-04/X-09): fail-closed tại nguồn mint, không chỉ ở
  // createSessionPersisted — production thiếu BFF_SESSION_SECRET
  // hợp lệ hoặc thiếu REDIS_URL (store unavailable) thì không tạo
  // record/cookie bare nào, expiresAt chạm ngay để caller sync
  // tương lai cũng không cấp được phiên. Dev/test memory giữ nguyên.
  if (productionIdentitySecretError() || sessionStoreMode() === 'unavailable') {
    return { id, expiresAt: now };
  }
  if (store.size >= SESSION_STORE_PRUNE_THRESHOLD) {
    for (const [key, rec] of store) {
      if (rec.expiresAt < now) removeRecord(key);
    }
  }
  // dot-2750: chỉ id cookie-safe mới vào lineage (id rác trình kèm
  // không phình record); predecessor còn trong store thì kế thừa
  // ancestors của nó, caller rotation đã destroy predecessor thì
  // truyền ancestors chụp trước qua lineage.ancestors. dot-2762:
  // predecessor đã chết (grace/idle) thì kế thừa từ lineage
  // registry, phiên mint thay không mất chuỗi tổ tiên cũ.
  // dot-2813: predecessorId là giá trị cookie trình kèm (signed) -> id trần.
  // dot-2827: bare-UUID predecessor (cookie trước migration ký) vẫn
  // vào lineage qua resolveDestroyableSessionId — chỉ để logout/
  // rotation trình id cũ hủy được hậu duệ, KHÔNG tin danh tính từ
  // bare-id (danh tính phiên mới do SSO/login verify riêng; signed
  // sai vẫn null như resolvePresentedSessionId).
  const predecessorId = resolveDestroyableSessionId(lineage?.predecessorId);
  const ancestors =
    predecessorId && SESSION_ID_RE.test(predecessorId)
      ? [
          ...new Set([
            predecessorId,
            ...(lineage?.ancestors ??
              store.get(predecessorId)?.ancestors ??
              deadLineageAncestors(predecessorId)),
          ]),
        ]
          .map((ancestor) =>
            ancestor.includes('.')
              ? resolvePresentedSessionId(ancestor)
              : ancestor,
          )
          .filter(
            (ancestor): ancestor is string =>
              ancestor !== null && SESSION_ID_RE.test(ancestor),
          )
          .slice(0, SESSION_LINEAGE_MAX)
      : [];
  // dot-2767 absolute cap: adopt/mint thay cùng danh tính + cùng
  // origin kế thừa createdAt của predecessor (còn sống hoặc dead
  // registry/Redis đã hydrate) — re-adopt không lách cap 12h.
  // Khác origin (login direct thay phiên SSO), khác người, hoặc
  // caller khai resetAbsoluteCap (xác thực mới) thì cap tính từ now.
  const predecessorRec = predecessorId ? store.get(predecessorId) : undefined;
  const predecessorDead = predecessorId
    ? deadLineageEntry(predecessorId)
    : null;
  const predecessorCreatedAt = predecessorRec?.createdAt ?? predecessorDead?.createdAt;
  const predecessorOrigin = predecessorRec?.origin ?? predecessorDead?.origin;
  const predecessorIdentity = predecessorRec
    ? identityKey(predecessorRec.operator)
    : predecessorDead?.identityKey;
  // dot-2789: predecessor đã chết mà identityKey rỗng (dead-entry tối
  // thiểu của destroy họ khi snapshot thành viên mất/hỏng) thì không
  // chứng minh được cùng người để kế thừa cap, cũng không được reset
  // cap như phiên mới — adopt trình id đã destroy tường minh
  // fail-closed trong TTL dead (mint chạm cap ngay, caller persisted
  // trả null không cấp cookie). Xác thực mới khai resetAbsoluteCap
  // (login CheckPwd/đổi danh tính) vẫn qua như tiền lệ dot-2767.
  // Predecessor còn sống thì danh tính lấy từ record, không qua cổng này.
  const deadIdentityUnknown = Boolean(
    !lineage?.resetAbsoluteCap &&
      !predecessorRec &&
      predecessorDead &&
      !predecessorDead.identityKey.trim(),
  );
  const createdAt = deadIdentityUnknown
    ? now - SESSION_ABSOLUTE_CAP_MS
    : !lineage?.resetAbsoluteCap &&
        predecessorCreatedAt !== undefined &&
        predecessorOrigin === origin &&
        predecessorIdentity &&
        predecessorIdentity === identityKey(operator)
      ? predecessorCreatedAt
      : now;
  const expiresAt = Math.min(
    now + SESSION_TTL_MS,
    createdAt + SESSION_ABSOLUTE_CAP_MS,
  );
  store.set(id, {
    operator: cloneOperator(operator),
    expiresAt,
    createdAt,
    persistedExpiresAt: 0,
    familyPersisted: false,
    cookieIssuedAt: now,
    origin,
    ssoCheckedAt: origin === 'sso' ? now : 0,
    ssoLastOkAt: origin === 'sso' ? now : 0,
    ancestors,
  });
  // Write-through Redis (hàng đợi tuần tự). Caller async cần chắc
  // chắn bền/fail-closed dùng createSessionPersisted thay vì hàm này.
  if (expiresAt > now) schedulePersistRecord(id).catch(() => {});
  return { id, expiresAt };
}

/**
 * dot-2767: mint + chờ persist Redis, fail-closed:
 * - production thiếu REDIS_URL (unavailable) -> null, không mint.
 * - kế thừa cap đã chạm (expiresAt <= now) -> hủy local, null;
 *   dead registry giữ mốc cap nên adopt thử lại vẫn bị chặn.
 * - Redis ghi lỗi -> rollback local + best-effort del Redis, null;
 *   caller không cấp cookie (login 502/adopt về login/401).
 * Memory mode (dev/test) trả session như createSession.
 */
export async function createSessionPersisted(
  operator: OperatorModel,
  origin: 'sso' | 'direct' = 'direct',
  lineage?: SessionLineage,
): Promise<{ id: string; expiresAt: number } | null> {
  if (sessionStoreMode() === 'unavailable') return null;
  // dot-2817: production thiếu secret hợp lệ không mint phiên
  // bare (fail-closed như thiếu Redis; launcher/callBase chỉ
  // chặn một phần đường, guard BFF còn lại vẫn tin phiên mint ra).
  if (productionIdentitySecretError()) return null;
  const seqBefore = sessionStoreWriteSeq();
  const session = createSession(operator, origin, lineage);
  if (session.expiresAt <= Date.now()) {
    destroySessionInternal(session.id);
    return null;
  }
  if (sessionStoreMode() === 'memory') return session;
  try {
    await flushSessionStoreOrThrow(seqBefore);
  } catch {
    destroySessionInternal(session.id);
    return null;
  }
  // Record bị destroy song song trong lúc chờ persist (logout trình
  // predecessor hủy cả họ) -> không cấp cookie cho phiên đã chết.
  if (!store.get(session.id)) return null;
  return session;
}

/** Chờ hàng đợi xả; task lỗi sau sinceSeq thì throw fail-closed. */
async function flushSessionStoreOrThrow(sinceSeq: number): Promise<void> {
  await storeQueue;
  if (lastFailedSeq > sinceSeq) throw new Error('Ghi kho phiên đăng nhập thất bại');
}

/**
 * dot-2750: ancestors của record còn trong store (bản clone) để
 * caller rotation chụp lineage TRƯỚC khi destroy predecessor rồi
 * truyền vào createSession — destroy xong record mất, chuỗi
 * adopt -> rotation -> logout id gốc vẫn truy được hậu duệ.
 */
export function sessionAncestors(
  presentedId: string | undefined | null,
): string[] {
  const id = resolvePresentedSessionId(presentedId);
  if (!id) return [];
  // dot-2762: record đã mất thì lấy ancestors từ lineage registry
  // để login/rotation trình id đã chết vẫn hủy đúng họ + truyền
  // đủ chuỗi cho phiên mint thay.
  return [...(store.get(id)?.ancestors ?? deadLineageAncestors(id))];
}

/**
 * dot-2639: session gốc-SSO còn sống có đến hạn revalidate danh tính
 * với Redis SSO chưa (throttle intervalMs từ lần validate gần nhất).
 * Session direct/hết hạn/không tồn tại -> false (không chạm Redis;
 * hết hạn thì getSession đã xóa record trước khi hỏi ở session-adopt).
 */
export function sessionSsoRevalidationDue(
  presentedId: string | undefined | null,
  intervalMs: number,
): boolean {
  const id = resolvePresentedSessionId(presentedId);
  if (!id) return false;
  if (sessionTrustBlocked(id)) return false;
  const rec = store.get(id);
  if (!rec || rec.origin !== 'sso') return false;
  if (recordExpired(rec, Date.now())) { removeRecord(id); return false; }
  return Date.now() - rec.ssoCheckedAt >= intervalMs;
}

/**
 * dot-2670: session gốc-SSO đã quá grace kể từ lần validate SSO thành
 * công gần nhất chưa. Chỉ session 'sso' mới có grace; 'direct' danh
 * tính tường minh không phụ thuộc SSO nên luôn false.
 */
export function sessionSsoGraceExpired(
  presentedId: string | undefined | null,
  graceMs: number,
): boolean {
  const id = resolvePresentedSessionId(presentedId);
  if (!id) return false;
  // dot-2827: tombstone/unavailable coi như grace đã hết (fail-closed).
  if (sessionTrustBlocked(id)) return true;
  const rec = store.get(id);
  if (!rec || rec.origin !== 'sso') return false;
  return Date.now() - rec.ssoLastOkAt > graceMs;
}

/**
 * dot-2639: ghi mốc revalidate SSO (kể cả khi SSO chết/lỗi — throttle).
 * dot-2676: trả false khi record đã mất/hết hạn (destroy song song
 * trong lúc guard await validate: logout/đổi người/grace) để caller
 * fail-closed thay vì trả operator cũ của session đã chết.
 */
export function markSessionSsoChecked(
  presentedId: string | undefined | null,
): boolean {
  const id = resolvePresentedSessionId(presentedId);
  if (!id || sessionTrustBlocked(id)) return false;
  const rec = store.get(id);
  if (!rec) return false;
  if (recordExpired(rec, Date.now())) { removeRecord(id); return false; }
  rec.ssoCheckedAt = Date.now();
  schedulePersistRecord(id).catch(() => {});
  return true;
}

/**
 * dot-2639: refresh operator tại chỗ khi revalidate SSO cùng danh tính
 * (vai trò/org/tên mới từ Redis như GetCurrent gốc đọc mỗi request) —
 * giữ nguyên id/cookie, slide expiry như getSession. Session đã chết
 * -> false, không hồi sinh.
 */
export function updateSessionOperator(
  presentedId: string | undefined | null,
  operator: OperatorModel,
  opts?: { preserveSsoMarks?: boolean },
): boolean {
  const id = resolvePresentedSessionId(presentedId);
  if (!id || sessionTrustBlocked(id)) return false;
  const rec = store.get(id);
  if (!rec) return false;
  const now = Date.now();
  if (recordExpired(rec, now)) { removeRecord(id); return false; }
  rec.operator = cloneOperator(operator);
  slideRecord(rec, now);
  // dot-2865 (X-26): xóa cờ must-change sau tự đổi mật khẩu không
  // phải validate SSO — giữ mốc checked/OK cũ, không kéo dài grace
  // phiên gốc-SSO đã bị đá bằng một lần đổi mật khẩu.
  if (!opts?.preserveSsoMarks) {
    rec.ssoCheckedAt = now;
    rec.ssoLastOkAt = now;
  }
  schedulePersistRecord(id).catch(() => {});
  return true;
}

/**
 * dot-2774: Redis store lỗi quá grace thì mọi đường tin cache
 * (getSession/refresh cookie/sessionAlive) fail-closed như nhau —
 * trước đây refresh/alive vẫn cấp cookie/báo sống quá grace dù
 * getSession đã chặn, response đang bay gia hạn cookie phiên mà
 * guard kế tiếp sẽ đá. Trong grace cache hit vẫn sống (dot-2670).
 */
function sessionStoreGraceExpired(now: number): boolean {
  return Boolean(
    sessionStoreMode() === 'redis' &&
      storeDownSince &&
      now - storeDownSince > SESSION_STORE_GRACE_MS,
  );
}

/**
 * dot-2827 (X-04): cổng tin cache dùng chung đường sync — record
 * đã tombstone (destroyFamily tombstone tổ tiên nhưng record tổ
 * tiên còn sống local; hydrate trả false nhưng guard vẫn gọi
 * getSession) hoặc production store unavailable (thiếu REDIS_URL,
 * hydrate fail-closed nhưng cache in-memory trước đây vẫn được
 * tin) đều không được tin/slide/refresh/update. Tombstone thì xóa
 * record luôn; unavailable giữ record (cấu hình sửa + restart mới
 * tin lại qua hydrate, không tự hồi sinh trong process này vì
 * mọi đường tin đều qua cổng này).
 */
function sessionTrustBlocked(id: string): boolean {
  if (sessionTombstoned(id)) {
    removeRecord(id);
    return true;
  }
  return sessionStoreMode() === 'unavailable';
}

/**
 * Lấy session + sliding expiry (kẹp absolute cap). Trả null nếu
 * không có/hết hạn/chạm cap. dot-2767: Redis store lỗi quá grace
 * SESSION_STORE_GRACE_MS thì fail-closed (không slide, không xóa
 * record — Redis hồi phục + hydrate còn cứu được nếu chưa hết idle
 * phía Redis) thay vì sống vô hạn trên cache khi store bền chết.
 */
export function getSession(
  presentedId: string | undefined | null,
): OperatorModel | null {
  const id = resolvePresentedSessionId(presentedId);
  if (!id || sessionTrustBlocked(id)) return null;
  const rec = store.get(id);
  if (!rec) return null;
  const now = Date.now();
  if (recordExpired(rec, now)) { removeRecord(id); return null; }
  if (sessionStoreGraceExpired(now)) return null;
  slideRecord(rec, now);
  scheduleSlidePersist(id, rec);
  return cloneOperator(rec.operator);
}

/**
 * dot-2732: tombstone ngắn hạn cho id bị destroy TƯỜNG MINH (logout,
 * return-sso-home, login rotation sau CheckPwd thành công). Nhánh
 * adopt của getOrAdoptSession (record chết + cookie SSO hợp lệ ->
 * await validate -> mint) trước đây không có cổng consume như
 * dot-2676/2720: API request đang bay trình id cũ mà logout song
 * song thì adopt vẫn mint + Set-Cookie ghi đè cookie xóa, phiên hồi
 * sinh sau đăng xuất. Tombstone chặn adopt trình đúng id đó trong
 * cửa sổ race (validate tối đa ~15s nên 60s là đủ); điều hướng
 * tươi không trình id (cookie đã xóa) và record hết hạn idle/
 * restart không tombstone vẫn adopt như dot-2416. Hủy vì grace
 * dot-2670 KHÔNG tombstone (SSO hồi phục còn adopt lại). dot-2744:
 * rotation đổi danh tính qua SSO (guard destroySessionIfAlive /
 * route sso-adopt replace) cũng tombstone id bị thay như login
 * rotation — request đang bay trình id cũ + token người cũ không
 * mint lại danh tính cũ ghi đè cookie người mới; cùng danh tính
 * giữ nguyên id nên không qua đường này. dot-2750: destroy tường
 * minh id tổ tiên hủy + tombstone mọi phiên hậu duệ mint thay nó
 * (lineage ở SessionRecord) — logout trình id cũ trong cookie jar
 * chặn cả Set-Cookie id mới đang bay mà browser chưa nhận.
 * dot-2756: adopt song song trình cùng id chết mint phiên ANH-EM
 * (cùng ancestors, không phiên nào là tổ tiên của phiên kia) —
 * destroy tường minh một anh-em còn record hủy + tombstone cả họ
 * chia sẻ tổ tiên UUID, anh-em đang bay không gắn Set-Cookie hồi
 * sinh sau logout/rotation/login trình anh-em kia. dot-2762:
 * destroyFamily tombstone cả tổ tiên UUID (adopt đang bay trình
 * id tổ tiên không mint hồi sinh) và lineage registry nhớ
 * ancestors của record đã bị xóa (grace/idle) để destroy tường
 * minh trình id đã chết vẫn hủy cả họ.
 */
export const SESSION_TOMBSTONE_TTL_MS = 60 * 1000;
const SESSION_TOMBSTONE_MAX = 10000;
const tombstones = new Map<string, number>();

function addTombstone(id: string): void {
  addTombstoneUntil(id, Date.now() + SESSION_TOMBSTONE_TTL_MS);
}

function addTombstoneUntil(id: string, expiresAt: number): void {
  // Chỉ id cookie-safe (dạng id thật đã mint) mới tombstone: logout
  // anonymous trình id rác/dài không phình Map; trần cứng + quét hết
  // hạn chặn spam logout làm phình bộ nhớ trong cửa sổ TTL.
  if (!SESSION_ID_RE.test(id)) return;
  const now = Date.now();
  if (tombstones.size >= SESSION_STORE_PRUNE_THRESHOLD) {
    for (const [key, expiresAt] of tombstones) {
      if (expiresAt < now) tombstones.delete(key);
    }
  }
  tombstones.delete(id);
  while (tombstones.size >= SESSION_TOMBSTONE_MAX) {
    const oldest = tombstones.keys().next().value;
    if (oldest === undefined) break;
    tombstones.delete(oldest);
  }
  tombstones.set(id, expiresAt);
}

/**
 * dot-2750: hủy + tombstone mọi phiên hậu duệ của id bị destroy
 * tường minh. Chỉ đường tombstone gọi helper này: destroy thường/
 * grace không chạm hậu duệ (phiên mint thay id chết vì grace vẫn
 * sống, SSO hồi phục adopt lại như dot-2670/2744).
 */
function destroyDescendants(id: string): void {
  for (const [key, rec] of store) {
    if (!rec.ancestors.includes(id)) continue;
    removeRecord(key);
    addTombstone(key);
  }
}

/**
 * dot-2756: hủy + tombstone cả họ của phiên bị destroy tường minh:
 * chính id đó, hậu duệ của nó (dot-2750) và mọi phiên chia sẻ tổ
 * tiên UUID với nó (anh-em adopt song song từ cùng id chết, họ
 * hàng qua chuỗi rotation). Caller rotation/login/sso-adopt mint
 * phiên thay thế SAU destroy nên phiên mới không tự hủy theo họ;
 * destroy thường/grace không gọi helper này. Ancestors chụp từ
 * record trước khi xóa, record đã mất thì từ lineage registry
 * dot-2762. dot-2762: tombstone cả tổ tiên UUID — adopt đang bay
 * trình id tổ tiên (validate chưa xong) trước đây qua cổng
 * tombstone vì chỉ hậu duệ/anh-em bị tombstone, mint phiên mới
 * hồi sinh sau logout/login trình một hậu duệ; tổ tiên rác không
 * UUID không tombstone (tránh chặn jar lạ cùng id rác).
 */
function destroyFamily(id: string, ancestors: string[]): void {
  addTombstone(id);
  destroyDescendants(id);
  for (const ancestor of ancestors) {
    if (!SESSION_UUID_RE.test(ancestor)) continue;
    addTombstone(ancestor);
    destroyDescendants(ancestor);
  }
}

function destroySessionInternal(
  id: string | undefined | null,
  options?: { tombstone?: boolean },
): void {
  if (!id) return;
  // dot-2762: record đã mất trước (grace/idle) thì ancestors lấy
  // từ lineage registry — logout/login trình id đã chết vẫn hủy
  // anh-em chia sẻ tổ tiên UUID như khi record còn sống.
  const ancestors = store.get(id)?.ancestors ?? deadLineageAncestors(id);
  const localDescendants = options?.tombstone
    ? [...store.entries()]
        .filter(
          ([key, rec]) =>
            key !== id &&
            (rec.ancestors.includes(id) ||
              rec.ancestors.some(
                (a) => SESSION_UUID_RE.test(a) && ancestors.includes(a),
              )),
        )
        .map(([key]) => key)
    : [];
  removeRecord(id);
  if (options?.tombstone) {
    destroyFamily(id, ancestors);
    // dot-2767: tombstone + hủy họ write-through Redis (instance
    // khác/restart vẫn chặn adopt + hậu duệ). Caller async cần chắc
    // chắn dùng destroySessionPersisted.
    if (SESSION_UUID_RE.test(id) || localDescendants.length > 0) {
      scheduleDestroyFamilyRedis(id, ancestors, localDescendants).catch(
        () => {},
      );
    }
  }
}

/** dot-2813: destroy theo giá trị cookie trình kèm (signed/bare). */
export function destroySession(
  presentedId: string | undefined | null,
  options?: { tombstone?: boolean },
): void {
  destroySessionInternal(resolveDestroyableSessionId(presentedId), options);
}

/**
 * dot-2767: destroy + chờ write-through Redis xong. Trả false khi
 * Redis lỗi (local vẫn đã hủy + tombstone, cookie caller vẫn xóa;
 * retry một lần sau 15s để Redis hồi phục kịp hủy họ phía store —
 * quá cửa sổ đó là residual ghi report, không fail-open im lặng:
 * logout trả 502, login/rotation không mint tiếp).
 * Memory mode -> true. Id rỗng -> true (không có gì để hủy).
 */
export async function destroySessionPersisted(
  presentedId: string | undefined | null,
  options?: { tombstone?: boolean },
): Promise<boolean> {
  const id = resolveDestroyableSessionId(presentedId);
  if (!id) return true;
  const ancestors = store.get(id)?.ancestors ?? deadLineageAncestors(id);
  const seqBefore = sessionStoreWriteSeq();
  destroySessionInternal(id, options);
  if (sessionStoreMode() === 'memory') return true;
  if (sessionStoreMode() === 'unavailable') return false;
  try {
    await flushSessionStoreOrThrow(seqBefore);
    return true;
  } catch {
    if (options?.tombstone && SESSION_UUID_RE.test(id)) {
      const retry = setTimeout(() => {
        scheduleDestroyFamilyRedis(id, ancestors, []).catch(() => {});
      }, 15 * 1000);
      retry.unref?.();
    }
    return false;
  }
}

/** dot-2732: id đã bị destroy tường minh trong cửa sổ tombstone chưa. */
export function sessionTombstoned(
  presentedId: string | undefined | null,
): boolean {
  const id = resolveDestroyableSessionId(presentedId);
  if (!id) return false;
  const expiresAt = tombstones.get(id);
  if (expiresAt === undefined) return false;
  if (expiresAt < Date.now()) { tombstones.delete(id); return false; }
  return true;
}

/**
 * dot-2720: hủy session CHỈ khi record còn sống, trả có consume
 * được hay không. Caller đổi danh tính sau await validate SSO
 * (session-adopt) dùng làm cổng fail-closed: record đã bị destroy
 * song song (logout/đổi người/grace) hoặc hết hạn trong lúc await
 * -> false, không mint phiên mới hồi sinh sau logout. Kiểm tra +
 * xóa đồng bộ trong một lượt JS (không await chèn giữa) nên không
 * còn cửa sổ TOCTOU trước createSession ngay sau đó ở caller.
 */
export function destroySessionIfAlive(
  presentedId: string | undefined | null,
  options?: { tombstone?: boolean },
): boolean {
  const id = resolvePresentedSessionId(presentedId);
  if (!id || sessionTrustBlocked(id)) return false;
  const rec = store.get(id);
  if (!rec) return false;
  const localDescendants =
    options?.tombstone
      ? [...store.entries()]
          .filter(
            ([key, other]) =>
              key !== id &&
              (other.ancestors.includes(id) ||
                other.ancestors.some(
                  (a) =>
                    SESSION_UUID_RE.test(a) && rec.ancestors.includes(a),
                )),
          )
          .map(([key]) => key)
      : [];
  removeRecord(id);
  const alive = !recordExpired(rec, Date.now());
  // dot-2744: chỉ tombstone khi thật sự consume record còn sống để
  // rotation đổi danh tính; record đã hết hạn thì caller fail-closed
  // không mint, id đó vẫn adopt lại như hết hạn idle dot-2416.
  // dot-2756: hủy cả họ như destroySession — anh-em adopt song song
  // đang bay không gắn đè cookie phiên rotation mint ngay sau đây.
  if (alive && options?.tombstone) {
    destroyFamily(id, rec.ancestors);
    if (SESSION_UUID_RE.test(id) || localDescendants.length > 0) {
      scheduleDestroyFamilyRedis(id, rec.ancestors, localDescendants).catch(
        () => {},
      );
    }
  }
  return alive;
}

/**
 * dot-2726: record còn sống không (không sliding, không trả
 * operator). Caller đã chụp operator trước await (route sso-adopt
 * nhánh giữ phiên) kiểm lại trước khi trả response: record bị
 * destroy song song/hết hạn trong lúc await -> false, caller
 * fail-closed thay vì redirect đích như phiên còn sống. Hết hạn
 * thì xóa record như getSession.
 */
export function sessionAlive(
  presentedId: string | undefined | null,
): boolean {
  const id = resolvePresentedSessionId(presentedId);
  if (!id || sessionTrustBlocked(id)) return false;
  const rec = store.get(id);
  if (!rec) return false;
  const now = Date.now();
  if (recordExpired(rec, now)) { removeRecord(id); return false; }
  // dot-2774: store lỗi quá grace thì không báo sống từ cache.
  if (sessionStoreGraceExpired(now)) return false;
  return true;
}

/**
 * dot-2767: hydrate session từ Redis vào cache (restart/instance
 * khác) + kiểm tombstone/dead phía store cho cả cache hit (destroy
 * tường minh ở instance khác phải chặn phiên cache ở đây). Đường
 * async tối thiểu (guard/auth route) await hàm này trước khi tin
 * cookie; caller sync còn lại đọc cache như cũ.
 * - Tombstone Redis -> hủy cache local + tombstone local theo pttl
 *   còn lại, false (adopt trình id đó bị chặn như dot-2732).
 * - Dead key Redis -> phiên đã bị xóa ở đâu đó (grace/idle/cap):
 *   nạp lineage registry (ancestors + mốc cap cho mint thay), không
 *   hồi sinh record dù sess key còn sót do del lỗi trước đó, false.
 * - Record Redis hỏng/thiếu danh tính/quá idle/quá cap -> xóa key,
 *   false (fail-closed, không mint danh tính từ payload hỏng).
 * - dot-2774: cache hit đối chiếu record Redis mỗi hydrate —
 *   operator mới hơn phía store nạp vào cache (thu hồi vai trò ở
 *   instance khác thắng cache cũ), record đã bền mà mất/hỏng phía
 *   store thì xóa cache fail-closed, không slide hồi sinh.
 * - Redis lỗi: cache hit còn sống trong grace store -> true (grace
 *   dot-2670), cache miss/quá grace -> false (fail-closed).
 * - Memory mode: chỉ cache local. Unavailable (production thiếu
 *   REDIS_URL): false, không tin cache in-memory ở production.
 */
export async function hydrateSession(
  presentedId: string | undefined | null,
): Promise<boolean> {
  const id = resolvePresentedSessionId(presentedId);
  if (!id || !SESSION_ID_RE.test(id)) return false;
  // dot-2827: tombstone local + record tổ tiên còn cache -> xóa
  // record, guard gọi tiếp getSession cũng không tin được nữa.
  if (sessionTombstoned(id)) { removeRecord(id); return false; }
  const mode = sessionStoreMode();
  // dot-2817: id ở đây đã normalize từ giá trị trình kèm (signed
  // hợp lệ -> trần); không gọi lại sessionAlive(id trần) vì
  // signed-only sẽ chặn oan chính phiên vừa verify chữ ký.
  if (mode === 'memory') {
    const rec = store.get(id);
    if (!rec) return false;
    if (recordExpired(rec, Date.now())) { removeRecord(id); return false; }
    return true;
  }
  if (mode === 'unavailable') return false;
  const now = Date.now();
  try {
    const tomb = await storeCmd((c) => c.get(tombKey(id)));
    const deadRaw = await storeCmd((c) => c.get(deadKey(id)));
    // Đọc Redis thành công = store đã hồi phục, xóa mốc lỗi để
    // getSession hết fail-closed grace ngay ở request này.
    storeDownSince = 0;
    if (deadRaw) {
      const entry = parseDeadEntry(deadRaw, now);
      if (entry) {
        const pttl = await storeCmd((c) => c.pttl(deadKey(id)));
        // dot-2789: kẹp pttl theo TTL thiết kế — dead key sửa tay TTL
        // dài/không hết hạn không làm dead-lineage local sống quá 30m
        // (chiếm registry + chặn adopt quá hạn); registry đầy thì
        // evict hết hạn/cũ nhất thay vì rớt entry (setDeadLineageEntry).
        setDeadLineageEntry(id, {
          ...entry,
          expiresAt:
            now +
            Math.min(pttl > 0 ? pttl : SESSION_TTL_MS, SESSION_TTL_MS),
        });
      }
    }
    if (tomb) {
      const pttl = await storeCmd((c) => c.pttl(tombKey(id)));
      removeRecord(id);
      // dot-2789: kẹp pttl tombstone theo TTL thiết kế 60s như dead.
      addTombstoneUntil(
        id,
        now +
          Math.min(
            pttl > 0 ? pttl : SESSION_TOMBSTONE_TTL_MS,
            SESSION_TOMBSTONE_TTL_MS,
          ),
      );
      return false;
    }
    if (deadRaw) {
      // Đã bị xóa ở instance khác/restart trước: không hồi sinh.
      removeRecord(id);
      scheduleStore(async () => { await storeCmd((c) => c.del(sessKey(id))); }).catch(
        () => {},
      );
      return false;
    }
    const cached = store.get(id);
    if (cached && recordExpired(cached, now)) {
      removeRecord(id);
      return false;
    }
    // dot-2774: cache hit cũng đối chiếu record Redis (trước đây chỉ
    // tomb/dead rồi tin cache): operator thu hồi vai trò ở instance
    // khác phải thắng cache cũ, record Redis mất/hỏng (destroy họ
    // sau khi tombstone hết hạn, flush/evict, sửa tay) là fail-closed
    // không hồi sinh từ cache. Cùng một kết nối Redis nên lệnh persist
    // đã xếp hàng trước đó luôn tới trước lệnh đọc này (FIFO) — record
    // mất không phải do write-through của chính process chưa tới.
    const raw = await storeCmd((c) => c.get(sessKey(id)));
    if (!raw) {
      if (cached && cached.persistedExpiresAt > 0) {
        // Đã từng bền Redis mà nay mất: phiên đã bị hủy/hết hạn phía
        // store. Xóa cache + dead-key (kế thừa cap khi adopt lại),
        // không tombstone: SSO còn sống guard adopt mint mới như
        // restart mất store, direct login lại.
        removeRecord(id);
        return false;
      }
      // Cache chưa từng persist (mint sync đang bay, cookie chưa cấp
      // qua đường persisted) hoặc cache miss thật.
      return Boolean(cached);
    }
    const snapshot = parseSessionSnapshot(raw, now);
    if (!snapshot) {
      if (cached) removeRecord(id);
      scheduleStore(async () => { await storeCmd((c) => c.del(sessKey(id))); }).catch(
        () => {},
      );
      return false;
    }
    if (cached) {
      // Merge bản Redis authoritative vào cache: operator/origin mới
      // hơn (revalidate instance khác) hoặc khác danh tính thì nạp,
      // bản local mới hơn (update chưa persist xong) giữ nguyên;
      // createdAt lấy mốc sớm hơn (cap chặt hơn thắng), expiresAt
      // lấy mốc xa hơn nhưng kẹp cap (slide local throttle 60s chưa
      // persist không bị kéo lùi), ancestors hợp nhất hai phía.
      if (
        snapshot.ssoLastOkAt > cached.ssoLastOkAt ||
        identityKey(snapshot.operator) !== identityKey(cached.operator)
      ) {
        cached.operator = cloneOperator(snapshot.operator);
        cached.origin = snapshot.origin;
      }
      cached.createdAt = Math.min(cached.createdAt, snapshot.createdAt);
      cached.expiresAt = Math.min(
        Math.max(cached.expiresAt, snapshot.expiresAt),
        cached.createdAt + SESSION_ABSOLUTE_CAP_MS,
      );
      cached.persistedExpiresAt = snapshot.expiresAt;
      cached.cookieIssuedAt = Math.max(
        cached.cookieIssuedAt,
        snapshot.cookieIssuedAt,
      );
      cached.ssoCheckedAt = Math.max(
        cached.ssoCheckedAt,
        snapshot.ssoCheckedAt,
      );
      cached.ssoLastOkAt = Math.max(
        cached.ssoLastOkAt,
        snapshot.ssoLastOkAt,
      );
      cached.ancestors = [
        ...new Set([...snapshot.ancestors, ...cached.ancestors]),
      ].slice(0, SESSION_LINEAGE_MAX);
      cached.familyPersisted = true;
      if (recordExpired(cached, now)) {
        removeRecord(id);
        return false;
      }
      return true;
    }
    const rec: SessionRecord = {
      ...snapshot,
      operator: cloneOperator(snapshot.operator),
      ancestors: [...snapshot.ancestors],
      persistedExpiresAt: snapshot.expiresAt,
      // Family index đã do instance mint đăng ký trong Redis.
      familyPersisted: true,
    };
    if (recordExpired(rec, now)) {
      rememberDeadLineage(id, rec);
      scheduleRemoveRecord(id, deadLineageEntry(id)).catch(() => {});
      return false;
    }
    store.set(id, rec);
    return true;
  } catch {
    if (!storeDownSince) storeDownSince = now;
    const cached = store.get(id);
    return Boolean(
      cached &&
        !recordExpired(cached, now) &&
        now - storeDownSince <= SESSION_STORE_GRACE_MS,
    );
  }
}

function parseDeadEntry(
  raw: string,
  now: number,
): Omit<DeadLineageEntry, 'expiresAt'> | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null;
  }
  const o = parsed as Record<string, unknown>;
  // dot-2789: strict payload sửa tay như parseSessionSnapshot —
  // ancestors vượt trần lineage, identityKey dài tùy ý, createdAt
  // tương lai xa (adopt kế thừa mốc cap tương lai, lách cap 12h) hoặc
  // cổ hơn cap+TTL dead (entry thật không thể già hơn: chết ở cap thì
  // createdAt = lúc chết - cap, dead sống thêm tối đa TTL) đều hỏng:
  // không nạp lineage, record vẫn không hồi sinh ở hydrate.
  if (
    !Array.isArray(o['ancestors']) ||
    o['ancestors'].length > SESSION_LINEAGE_MAX ||
    o['ancestors'].some(
      (a) => typeof a !== 'string' || !SESSION_UUID_RE.test(a),
    ) ||
    typeof o['createdAt'] !== 'number' ||
    !Number.isFinite(o['createdAt']) ||
    o['createdAt'] > now + SESSION_CLOCK_SKEW_MS ||
    o['createdAt'] < now - SESSION_ABSOLUTE_CAP_MS - SESSION_TTL_MS ||
    (o['origin'] !== 'sso' && o['origin'] !== 'direct') ||
    typeof o['identityKey'] !== 'string' ||
    o['identityKey'].length > SESSION_IDENTITY_KEY_MAX
  ) {
    return null;
  }
  return {
    ancestors: (o['ancestors'] as string[]).slice(0, SESSION_LINEAGE_MAX),
    createdAt: o['createdAt'],
    origin: o['origin'],
    identityKey: o['identityKey'],
  };
}

function parseSessionSnapshot(
  raw: string,
  now: number,
): SessionSnapshot | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null;
  }
  const o = parsed as Record<string, unknown>;
  const num = (v: unknown): v is number =>
    typeof v === 'number' && Number.isFinite(v);
  if (
    !num(o['expiresAt']) ||
    !num(o['createdAt']) ||
    !num(o['cookieIssuedAt']) ||
    !num(o['ssoCheckedAt']) ||
    !num(o['ssoLastOkAt']) ||
    (o['origin'] !== 'sso' && o['origin'] !== 'direct') ||
    !Array.isArray(o['ancestors']) ||
    o['ancestors'].length > SESSION_LINEAGE_MAX ||
    o['ancestors'].some(
      (a) => typeof a !== 'string' || !SESSION_ID_RE.test(a),
    )
  ) {
    return null;
  }
  const createdAt = o['createdAt'];
  const expiresAt = o['expiresAt'];
  // Chặn payload sửa tay kéo dài phiên: createdAt không ở tương lai
  // (dung sai lệch đồng hồ 60s), expiresAt trong idle TTL + cap.
  // dot-2789: cookieIssuedAt/ssoCheckedAt/ssoLastOkAt tương lai xa
  // cũng reject — lọt qua hydrate thì revalidate SSO không bao giờ
  // due + grace dot-2670 không bao giờ hết, SSO bị đá vẫn sliding;
  // mốc âm cũng là payload hỏng (0 là sentinel hợp lệ của direct).
  const futureOrNegative = (v: number) =>
    v < 0 || v > now + SESSION_CLOCK_SKEW_MS;
  if (
    futureOrNegative(createdAt) ||
    futureOrNegative(o['cookieIssuedAt']) ||
    futureOrNegative(o['ssoCheckedAt']) ||
    futureOrNegative(o['ssoLastOkAt']) ||
    expiresAt > createdAt + SESSION_ABSOLUTE_CAP_MS ||
    expiresAt > now + SESSION_TTL_MS + SESSION_CLOCK_SKEW_MS
  ) {
    return null;
  }
  const operator = OperatorModelSchema.safeParse(o['operator']);
  if (!operator.success) return null;
  if (!operator.data.userId?.trim() && !operator.data.userCode?.trim()) {
    return null;
  }
  return {
    operator: operator.data,
    expiresAt,
    createdAt,
    cookieIssuedAt: o['cookieIssuedAt'],
    origin: o['origin'],
    ssoCheckedAt: o['ssoCheckedAt'],
    ssoLastOkAt: o['ssoLastOkAt'],
    ancestors: (o['ancestors'] as string[]).slice(0, SESSION_LINEAGE_MAX),
  };
}

/**
 * dot-2792: Secure không chỉ theo NODE_ENV — deploy https mà
 * NODE_ENV không phải production (staging/custom server) trước đây
 * cấp cookie phiên không Secure, trình duyệt gửi qua http được.
 * Không có công tắc hạ Secure ở production (downgrade fail-open).
 */
export function sessionCookieSecureAttr(): string {
  const secure =
    process.env.NODE_ENV === 'production' ||
    /^https:\/\//i.test(process.env.NEXT_PUBLIC_APP_URL?.trim() ?? '');
  return secure ? '; Secure' : '';
}

export function sessionCookieHeader(id: string, expiresAt: number): string {
  // dot-2670 fail-closed: id không phải token cookie-safe (chứa ';',
  // CRLF, Domain=...) không được echo vào Set-Cookie — trả header xóa
  // cookie thay vì header có thể bị injection/chia tách.
  if (!SESSION_ID_RE.test(id)) return clearSessionCookieHeader();
  // dot-2390: kẹp Max-Age [0, TTL] — expiresAt NaN/quá khứ không ra
  // Max-Age=NaN/âm, mốc xa không kéo cookie dài hơn TTL sliding của SSO.
  const remainingMs = expiresAt - Date.now();
  const maxAge = Number.isFinite(remainingMs)
    ? Math.min(SESSION_TTL_MS / 1000, Math.max(0, Math.floor(remainingMs / 1000)))
    : 0;
  return `${SESSION_COOKIE}=${sessionCookieValue(id)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${sessionCookieSecureAttr()}`;
}

/**
 * dot-2390 (D1, theo mẫu web-herp dot-533/1282): header refresh cookie theo
 * sliding server. Chỉ cấp khi session còn sống VÀ đã qua khoảng throttle
 * SESSION_COOKIE_REFRESH_INTERVAL_MS từ lần cấp cookie gần nhất; đồng thời
 * slide expiresAt +30 phút như getSession. Id rỗng/lạ/hết hạn/đã destroy
 * -> null (hết hạn thì xóa record), không hồi sinh, không mint session mới.
 * Caller phải gắn header vào response (Set-Cookie) thì browser mới gia hạn
 * Max-Age — wiring ở base-bff dispatch (response sau guard), GET
 * /api/auth/session và nhánh đã-có-session của sso-adopt. KHÔNG refresh ở
 * middleware (edge không đọc được store này; refresh mù gia hạn cả cookie
 * chết/giả, chặn sso-adopt) và không ở RSC requireOperator (không
 * Set-Cookie khi render được). Route BFF ngoài base dispatch chưa wiring
 * là residual ghi trong report dot-2390.
 */
export function refreshSessionCookieHeader(
  presentedId: string | undefined | null,
): string | null {
  const id = resolvePresentedSessionId(presentedId);
  if (!id || sessionTrustBlocked(id)) return null;
  const rec = store.get(id);
  if (!rec) return null;
  const now = Date.now();
  if (recordExpired(rec, now)) { removeRecord(id); return null; }
  // dot-2774: store lỗi quá grace thì không refresh cookie từ cache
  // (fail-closed như getSession, không gia hạn cookie phiên đã chặn).
  if (sessionStoreGraceExpired(now)) return null;
  slideRecord(rec, now);
  scheduleSlidePersist(id, rec);
  if (now - rec.cookieIssuedAt < SESSION_COOKIE_REFRESH_INTERVAL_MS) return null;
  rec.cookieIssuedAt = now;
  schedulePersistRecord(id).catch(() => {});
  return sessionCookieHeader(id, rec.expiresAt);
}

/**
 * dot-2390: gắn Set-Cookie refresh Max-Age vào response SAU khi session đã
 * qua guard của route. Guard (getSession/baseContextFromSession) đã slide
 * expiry phía server; header này đồng bộ cookie browser theo mốc slide đó,
 * không kéo dài phiên hơn server, không mint/hồi sinh — refresh trả null
 * (chưa đến hạn throttle hoặc session không còn sống) thì response giữ
 * nguyên. Response 401 của guard KHÔNG bọc helper này. Type cấu trúc để
 * session.ts không phụ thuộc next/server; NextRequest/NextResponse khớp.
 */
export function withSessionRefresh<T extends { headers: Headers }>(
  req: { cookies?: { get(name: string): { value: string } | undefined } },
  res: T,
): T {
  const header = refreshSessionCookieHeader(req.cookies?.get(SESSION_COOKIE)?.value);
  // dot-2670: append thay vì set — không ghi đè Set-Cookie route đã
  // đặt trước đó (set() xóa mọi Set-Cookie hiện có của response).
  if (header) {
    res.headers.append('Set-Cookie', header);
    // dot-2720: response BFF thường mang Set-Cookie phiên refresh
    // cũng phải no-store như response auth (dot-2684/2691/2707) —
    // cache trung gian không giữ/phát lại id phiên kèm dữ liệu đã
    // xác thực. Chỉ ép khi thật sự gắn cookie; throttle giữ nguyên.
    res.headers.set('Cache-Control', 'no-store');
  }
  return res;
}

export function clearSessionCookieHeader(): string {
  // Secure ở production phải khớp sessionCookieHeader: cookie đã set với
  // Secure thì header xóa cũng cần Secure mới chắc chắn ghi đè được (dot-539).
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${sessionCookieSecureAttr()}`;
}
