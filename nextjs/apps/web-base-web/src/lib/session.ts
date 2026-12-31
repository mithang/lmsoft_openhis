import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Session BFF (Phase 0) — in-memory, server-only.
 * - Tạo sau khi BFF verify qua BaseAPI CheckPwd (AllowAnonymous).
 *   BuildLoginStatusOpr (OperatorModel đầy đủ) CẦN JWT nên BLOCKED — session
 *   chỉ chứa danh tính đã verify (UserId/UserCode/TopOrganizeId), không bịa vai trò.
 *   (Session nhận từ SSO qua /api/auth/sso-adopt thì CÓ OperatorModel đầy đủ
 *   từ Redis — xem src/lib/sso-adopt.ts, dot-96 theo mẫu dot-84.)
 * - Sliding 30 phút, giống SSO .NET (OperatorProvider._LoginStatusKeepMinute=30),
 *   kẹp trần tuyệt đối 12 giờ từ lúc mint (vòng 27 S5).
 * - Cookie httpOnly `ohis_next_session_base_web`, SameSite=Lax, Path=/;
 *   Secure ở production hoặc khi địa chỉ công khai là https (vòng 43 S5).
 * - Đây là session BFF-LOCAL, không phải token Redis của SSO. Nhận phiên SSO
 *   .NET qua /api/auth/sso-adopt (dot-96): đọc Redis `OHIS:<token>` theo đúng
 *   hợp đồng UA + mẫu Base Web NX16-001 — xem src/lib/sso-adopt.ts (vì sao không
 *   qua BaseAPI GetUserInfo: lỗi điều kiện ngược trong GetUserDataCache).
 *   Ghi chú cũ "cần GetUserInfo (JWT), BLOCKED-JWT" là sai — đã đính chính
 *   trong vòng này (như dot-87..95).
 * - Production: phải dùng store bền (Redis) + cookie Secure + HTTPS; in-memory
 *   chỉ đủ cho app mẫu Phase 0 trên 1 instance.
 *
 * dot-3384 (vòng 7, theo mẫu web-base-hosp dot-2807/2813/2817): cookie
 * phiên ký HMAC-SHA256 `id.sig` bằng BFF_SESSION_SECRET khi secret đủ
 * mạnh (>=32 ký tự sau trim, không phải mặc định dev trong repo).
 * - Production thiếu secret mạnh: fail-closed rõ ràng — createSession
 *   throw lỗi cấu hình (không mint phiên trần, không in giá trị secret)
 *   và getSession từ chối mọi cookie trình kèm (trần lẫn ký). Trước đây
 *   env.ts sessionSecret() lặng lẽ lùi về mặc định dev ai cũng biết và
 *   cookie trần không ký; session.ts không dùng helper đó nữa cho ký.
 * - Đặt secret mạnh là bật signed-only bất kể NODE_ENV (staging đã đặt
 *   secret mà chạy NODE_ENV khác production vẫn không nhận id trần —
 *   id trần lộ từ log/cache không trình thẳng được). Cookie trần cũ
 *   trước migration tự lành qua login/adopt SSO mint cookie ký mới.
 * - Ngoài production và chưa có secret mạnh (dev/test/demo staged):
 *   giữ cookie trần như cũ, không vỡ luồng; secret ngắn/mặc định dev
 *   KHÔNG được dùng để ký (chữ ký trong cookie là oracle brute-force
 *   offline secret yếu).
 * - Store nội bộ giữ id trần; mọi entry public normalize giá trị trình
 *   kèm qua resolvePresentedSessionId. Signed sai/thiếu secret verify
 *   -> null mọi môi trường, không lùi về tin id trần trong signed.
 *
 * dot-3395 (vòng 9 slice 2/6, họ F1 L1, mẫu web-base-hosp
 * dot-2390): Max-Age cookie phải refresh theo hoạt động. Trước đây
 * getSession trượt expiresAt phía server nhưng cookie Max-Age cố
 * định 30 phút từ lúc mint và không route nào phát lại, nên trình
 * duyệt xóa cookie đúng phút 30 dù đang thao tác — phiên đăng nhập
 * trực tiếp (không cookie SSO để adopt lại) bị đá cứng, trái cam
 * kết "trượt theo thao tác" trên trang đăng nhập và tiêu chí L1
 * "phiên không hết hạn sớm". Nay refreshSessionCookieHeader cấp lại
 * cookie khi phiên còn sống và đã qua throttle 60 giây, wiring ở
 * GET /api/auth/session, GET /api/visit-num, nhánh đã-có-phiên của
 * sso-adopt và dispatch /api/base (đường ClientsData LC-010).
 * Không refresh ở middleware (edge không đọc được store; refresh mù
 * gia hạn cả cookie chết/giả và chặn sso-adopt) và không ở RSC
 * requireOperator (không Set-Cookie khi render được).
 */
import { SESSION_COOKIE } from './cookies';
import {
  isHttpsPublicAppUrl,
  isKnownDevSessionSecret,
  isProductionEnv,
} from './env';
export { SESSION_COOKIE };
const SESSION_TTL_MS = 30 * 60 * 1000;
/**
 * Vòng 27 S5: trần tuyệt đối của phiên trượt — 12 giờ từ lúc
 * mint (mẫu web-base-hosp). Trước đây cứ hoạt động đều dưới
 * 30 phút là phiên BFF sống vô hạn không xác thực lại, kể cả
 * khi phiên SSO gốc đã bị đá/hết hạn từ lâu; nay trượt bị kẹp
 * tại mốc mint + 12 giờ, qua trần phải đăng nhập/nhận phiên
 * lại. Không đổi kiến trúc SSO, chỉ kẹp tuổi phiên BFF-local.
 */
export const SESSION_ABSOLUTE_CAP_MS = 12 * 60 * 60 * 1000;
/** Throttle phát lại cookie trượt — tối đa 1 Set-Cookie/phút/phiên. */
export const SESSION_COOKIE_REFRESH_INTERVAL_MS = 60 * 1000;
/**
 * Vòng 42 S5: trần record của store phiên in-memory. Trước đây
 * store không trần: mint lặp lại (đăng nhập/nhận phiên SSO
 * không trình cookie BFF) phình bộ nhớ vô hạn tới khi tiến
 * trình chết và mọi phiên mất theo. Cổng quản trị không có
 * 10.000 phiên đồng thời hợp lệ; chạm trần thì dọn hết hạn
 * trước, còn đầy mới loại record lâu không hoạt động nhất
 * (vòng 48 S1, LRU theo hoạt động) — phiên bị loại
 * đăng nhập/nhận phiên lại như hết hạn, phiên mới luôn mint
 * được thay vì sập toàn cổng.
 */
export const SESSION_STORE_MAX = 10_000;
/** Prune toàn store tối đa một lần mỗi phút (vòng 42 S5). */
const SESSION_STORE_PRUNE_INTERVAL_MS = 60 * 1000;

/** Độ dài tối thiểu của BFF_SESSION_SECRET để ký cookie (mẫu hosp). */
export const BFF_SESSION_SECRET_MIN_LENGTH = 32;
/** Vòng 86 S1: mặc định dev và biến thể nhận diện qua helper chung lib/env.ts. */
const SESSION_COOKIE_SIG_DOMAIN = 'ohis-next-session-cookie:base-web:v1';
const SESSION_ID_RE = /^[A-Za-z0-9._~-]{1,256}$/;
const SESSION_UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Vòng 57 S1: nhận diện môi trường vận hành thật theo giá trị
 * NODE_ENV đã cắt khoảng trắng, không phân biệt hoa-thường.
 * Trước đây ba chốt an toàn (throw khi thiếu secret mạnh,
 * từ chối id trần, cookie Secure) đều so đúng từng ký tự với
 * 'production' nên biến thể người vận hành/custom server đặt
 * ('Production', ' production ') làm cả ba cùng fail-open:
 * mint phiên trần không ký, nhận id trần trình thẳng, cookie
 * không Secure. Giá trị khác ('development', 'test',
 * 'staging', 'prod', 'productionx', rỗng) giữ nguyên hành vi
 * cũ — không tự đoán bí danh ngoài biến thể hoa-thường/trắng.
 * Vòng 59 S1: hàm nhận diện chuyển về lib/env.ts dùng chung
 * với sessionSecret/productionIdentitySecretError (hai chốt
 * đó còn so đúng từng ký tự, residual của vòng này) — một
 * nguồn sự thật duy nhất để các chốt không lệch nhau nữa.
 */

/** Secret đủ mạnh để ký cookie / bật signed-only (>=32, không dev). */
function strongSessionSecret(): string | null {
  const secret = process.env.BFF_SESSION_SECRET?.trim() ?? '';
  if (!secret || isKnownDevSessionSecret(secret)) return null;
  return secret.length >= BFF_SESSION_SECRET_MIN_LENGTH ? secret : null;
}

/**
 * Lỗi cấu hình secret ở production (null khi hợp lệ hoặc ngoài
 * production). Thông điệp chỉ nêu tên biến + yêu cầu độ dài, không
 * bao giờ chứa giá trị secret.
 */
export function productionSessionSecretError(): string | null {
  if (!isProductionEnv()) return null;
  if (strongSessionSecret()) return null;
  return (
    'Thiếu cấu hình BFF_SESSION_SECRET riêng cho môi trường vận hành thật ' +
    `(tối thiểu ${BFF_SESSION_SECRET_MIN_LENGTH} ký tự, không dùng giá trị mặc định phát triển)`
  );
}

function sessionCookieSignature(id: string): string | null {
  const secret = strongSessionSecret();
  if (!secret) return null;
  return createHmac('sha256', secret)
    .update(`${SESSION_COOKIE_SIG_DOMAIN}|${id.length}:${id}`)
    .digest('base64url');
}

/** Giá trị cookie cho id trần: signed khi có secret mạnh, else trần. */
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
  // Id trần: production hoặc đã đặt secret mạnh -> signed-only.
  if (isProductionEnv() || strongSessionSecret()) {
    return null;
  }
  return presented;
}

/**
 * Resolve cho đường hủy phiên: id trần dạng UUID vẫn hủy được kể cả
 * signed-only/production (logout cookie cũ trước migration). Biết id
 * trần chỉ hủy được phiên chứ không giả danh được nên ngoại lệ này
 * không mở đường tin danh tính. Signed sai vẫn null (không lùi về id
 * trần trong signed để hủy phiên người khác bằng chữ ký giả).
 */
function resolveDestroyableSessionId(
  presented: string | undefined | null,
): string | null {
  if (presented && SESSION_UUID_RE.test(presented)) return presented;
  return resolvePresentedSessionId(presented);
}

interface SessionRecord { operator: OperatorModel; createdAt: number; expiresAt: number; cookieIssuedAt: number; }
const store = new Map<string, SessionRecord>();

/**
 * Vòng 27 S5: dọn phiên đã hết hạn khỏi store mỗi lần mint —
 * trước đây phiên hết hạn chỉ bị xóa khi đúng id đó được trình
 * lại, nên danh tính hết hạn nằm lại bộ nhớ vô hạn và store chỉ
 * tăng theo số lần đăng nhập/nhận phiên. Login/adopt không phải
 * đường nóng nên quét toàn store tại đây là đủ, không cần hẹn giờ.
 *
 * Vòng 42 S5: quét toàn store ở mọi lần mint làm chi phí mint
 * tăng theo số phiên đang giữ (mint lặp lại là khuếch đại CPU
 * bậc hai), nên prune có throttle một phút như mẫu ngưỡng của
 * web-base-hosp — phiên hết hạn vẫn bị getSession từ chối ngay
 * khi trình kèm, prune chỉ dọn bộ nhớ nên trễ tối đa một phút
 * vô hại. Chạm trần SESSION_STORE_MAX thì prune cưỡng bức để
 * quyết định loại bỏ dựa trên số record thật còn sống.
 */
let lastPruneAt = 0;
function pruneExpiredSessions(now: number, force = false): void {
  if (
    !force &&
    now >= lastPruneAt &&
    now - lastPruneAt < SESSION_STORE_PRUNE_INTERVAL_MS
  ) {
    return;
  }
  lastPruneAt = now;
  for (const [key, rec] of store) {
    if (rec.expiresAt < now) store.delete(key);
  }
}

/**
 * Vòng 42 S5: bảo đảm còn chỗ mint mà store không vượt trần —
 * dọn hết hạn trước, vẫn đầy thì loại record ở đầu Map.
 * Vòng 48 S1: đầu Map phải là phiên lâu không hoạt động nhất
 * (LRU theo hoạt động, xem touchRecord) — trước đây thứ tự
 * Map là thứ tự mint nên phiên đang thao tác liên tục từ lâu
 * bị loại trước phiên mint sau mà đã idle, trái cam kết trượt
 * theo hoạt động.
 */
function makeRoomForSession(now: number): void {
  if (store.size < SESSION_STORE_MAX) {
    pruneExpiredSessions(now);
    return;
  }
  pruneExpiredSessions(now, true);
  for (const key of store.keys()) {
    if (store.size < SESSION_STORE_MAX) break;
    store.delete(key);
  }
}

/** Trượt idle 30 phút nhưng không vượt trần tuyệt đối 12 giờ. */
function slideRecord(rec: SessionRecord, now: number): number {
  rec.expiresAt = Math.min(
    now + SESSION_TTL_MS,
    rec.createdAt + SESSION_ABSOLUTE_CAP_MS,
  );
  return rec.expiresAt;
}

/**
 * Vòng 48 S1: ghi nhận hoạt động cho thứ tự loại bỏ khi chạm
 * trần store — đưa record về cuối Map để makeRoomForSession
 * loại phiên lâu không hoạt động nhất thay vì phiên mint sớm
 * nhất. Mọi đường chạm phiên còn sống (getSession,
 * refreshSessionCookieHeader, updateSessionOperator) đều gọi;
 * xoay id đã chèn lại ở cuối sẵn.
 */
function touchRecord(id: string, rec: SessionRecord): void {
  store.delete(id);
  store.set(id, rec);
}

/**
 * Vòng 19 S5: sao chép operator khi mint và khi trả ra — trước
 * đây store giữ và trả cùng một tham chiếu nên caller sửa
 * `isAdministrator`/`roleCodeList` trên object đã nhận là sửa
 * luôn danh tính của phiên trong store. Vòng 98 S1 mở rộng
 * thành chụp sâu (xem deepCopyValue ở dưới): trường lồng sâu
 * passthrough cũng không còn dùng chung tham chiếu.
 *
 * Vòng 72 S1: mảng cấp cao nhất có lỗ trống (mảng thưa) bị từ
 * chối ngay trong lúc sao chép, trả null fail-closed. Trước
 * đây `[...v]` trải mảng thưa thành mảng đặc đầy phần tử
 * undefined trước mọi chốt nhất quán vòng 67–71: trường danh
 * sách đã biết chỉ bị từ chối sau khi đã trải xong, mảng
 * passthrough không qua chốt kiểu nào nên vào store với phần
 * tử undefined thật, và mảng thưa độ dài lớn khuếch đại bộ
 * nhớ tại mint/cập nhật/xoay dù số phần tử thật rất ít. Đếm
 * khóa chỉ số liệt kê được so với độ dài (không duyệt theo độ
 * dài) nên mảng thưa dài bị từ chối ngay không khuếch đại;
 * phần tử không liệt kê được cũng tính là lỗ. Mảng đặc
 * []/mã thật và passthrough đặc sao chép như cũ.
 */
function isDenseArray(value: unknown[]): boolean {
  const length = value.length;
  let indexKeys = 0;
  for (const key of Object.keys(value)) {
    const index = Number(key);
    if (
      Number.isInteger(index) &&
      index >= 0 &&
      index < length &&
      String(index) === key
    ) {
      indexKeys += 1;
    }
  }
  return indexKeys === length;
}

/**
 * Vòng 98 S1: bản chụp phải chụp sâu đúng một lần —
 * residual vòng 63/95–97. Trước đây copyOperator chỉ sao
 * chép nông nên object/mảng/Map/Set lồng nhau vẫn dùng
 * chung tham chiếu với caller: chốt khóa bí mật vòng
 * 95–97 chỉ xét giá trị tại thời điểm mint/cập nhật/xoay,
 * sửa object lồng sau đó (gán password, Map.set
 * authorization) tiêm thẳng bí mật vào store, caller sửa
 * bản getSession trả ra sửa luôn record cho caller sau, và
 * getter lồng trả null sạch khi quét rồi trả bí mật thật
 * ở lần đọc sau trên cùng tham chiếu đã lưu. Nay mọi giá
 * trị lồng được materialize thành bản sao dữ liệu riêng
 * ngay trong lúc chụp (đọc mỗi khóa đúng một lần, khóa
 * riêng/kế thừa/không liệt kê được/Symbol giữ nguyên tính
 * liệt kê, vòng lặp và tham chiếu dùng chung giữ nguyên
 * hình qua WeakMap, mảng thưa lồng giữ lỗ không khuếch
 * đại, Date/RegExp/Map/Set sao chép đúng loại). Hàm và
 * vật chứa mờ không chụp/chứng minh sạch được
 * (Promise/WeakRef/WeakMap/WeakSet/Headers/FormData/
 * URLSearchParams/Request/Response/Blob/stream/buffer/
 * typed array) là payload không phải dữ liệu operator nên
 * fail-closed null như WeakMap/WeakSet vòng 97; phương
 * thức kế thừa không phải dữ liệu nên không sao chép,
 * getter kế thừa/riêng được đọc một lần thành dữ liệu.
 * Lồng quá sâu, đọc khóa ném lỗi cũng null fail-closed
 * thay vì treo/vỡ ngăn xếp.
 */
const MAX_COPY_DEPTH = 128;
const COPY_INVALID = Symbol('copy-operator-invalid');
type CopyInvalid = typeof COPY_INVALID;
const OPAQUE_VALUE_CONSTRUCTORS = [
  'WeakMap',
  'WeakSet',
  'WeakRef',
  'Promise',
  'Headers',
  'FormData',
  'URLSearchParams',
  'Request',
  'Response',
  'Blob',
  'File',
  'ReadableStream',
  'WritableStream',
  'TransformStream',
  'ArrayBuffer',
  'SharedArrayBuffer',
  'DataView',
  'FinalizationRegistry',
  'MessagePort',
  'CryptoKey',
] as const;
const BUILTIN_PROTOTYPES: ReadonlySet<object> = new Set(
  [
    Object.prototype,
    Array.prototype,
    Function.prototype,
    Map.prototype,
    Set.prototype,
    Date.prototype,
    RegExp.prototype,
    Error.prototype,
  ].filter(Boolean),
);

function isOpaqueValue(value: object): boolean {
  if (ArrayBuffer.isView(value)) return true;
  return OPAQUE_VALUE_CONSTRUCTORS.some((name) => {
    const ctor = (globalThis as Record<string, unknown>)[name];
    return typeof ctor === 'function' && value instanceof ctor;
  });
}

function copyMaterializedProps(
  source: object,
  target: object,
  depth: number,
  seen: WeakMap<object, unknown>,
): boolean {
  const visitedKeys = new Set<PropertyKey>();
  let current: object | null = source;
  while (current && !BUILTIN_PROTOTYPES.has(current)) {
    let keys: PropertyKey[];
    try {
      keys = Reflect.ownKeys(current);
    } catch {
      return false;
    }
    for (const key of keys) {
      if (visitedKeys.has(key)) continue;
      visitedKeys.add(key);
      if (key === 'caller' || key === 'arguments') continue;
      if (Array.isArray(source) && key === 'length') continue;
      if (source instanceof RegExp && key === 'lastIndex') continue;
      let descriptor: PropertyDescriptor | undefined;
      let entry: unknown;
      try {
        descriptor = Object.getOwnPropertyDescriptor(current, key);
        entry = (source as Record<PropertyKey, unknown>)[key];
      } catch {
        return false;
      }
      if (typeof entry === 'function') {
        // Phương thức kế thừa không phải dữ liệu operator;
        // hàm riêng là mã chạy được, không vào store.
        if (current !== source) continue;
        return false;
      }
      const copied = deepCopyValue(entry, depth + 1, seen);
      if (copied === COPY_INVALID) return false;
      try {
        Object.defineProperty(target, key, {
          value: copied,
          enumerable: descriptor?.enumerable ?? true,
          writable: true,
          configurable: true,
        });
      } catch {
        return false;
      }
    }
    try {
      current = Object.getPrototypeOf(current);
    } catch {
      return false;
    }
  }
  return true;
}

function deepCopyValue(
  value: unknown,
  depth: number,
  seen: WeakMap<object, unknown>,
): unknown | CopyInvalid {
  if (typeof value === 'function') return COPY_INVALID;
  if (!value || typeof value !== 'object') return value;
  if (seen.has(value)) return seen.get(value);
  if (depth > MAX_COPY_DEPTH || isOpaqueValue(value)) return COPY_INVALID;
  let target: object;
  if (value instanceof Date) {
    target = new Date(value.getTime());
  } else if (value instanceof RegExp) {
    target = new RegExp(value.source, value.flags);
  } else if (value instanceof Map) {
    target = new Map();
  } else if (value instanceof Set) {
    target = new Set();
  } else if (Array.isArray(value)) {
    target = [];
  } else {
    target = {};
  }
  seen.set(value, target);
  try {
    if (value instanceof Map) {
      for (const [entryKey, entryValue] of value) {
        const copiedKey = deepCopyValue(entryKey, depth + 1, seen);
        const copiedValue = deepCopyValue(entryValue, depth + 1, seen);
        if (copiedKey === COPY_INVALID || copiedValue === COPY_INVALID) {
          return COPY_INVALID;
        }
        (target as Map<unknown, unknown>).set(copiedKey, copiedValue);
      }
    } else if (value instanceof Set) {
      for (const entry of value) {
        const copied = deepCopyValue(entry, depth + 1, seen);
        if (copied === COPY_INVALID) return COPY_INVALID;
        (target as Set<unknown>).add(copied);
      }
    }
  } catch {
    return COPY_INVALID;
  }
  if (!copyMaterializedProps(value, target, depth, seen)) {
    return COPY_INVALID;
  }
  if (Array.isArray(value)) {
    (target as unknown[]).length = value.length;
  }
  if (value instanceof RegExp) {
    (target as RegExp).lastIndex = value.lastIndex;
  }
  return target;
}

function copyOperator(operator: OperatorModel): OperatorModel | null {
  const out: Record<string, unknown> = {};
  const seen = new WeakMap<object, unknown>();
  seen.set(operator, out);
  for (const [k, v] of Object.entries(operator)) {
    // Vòng 20 S5: bỏ `__proto__` — gán thẳng đổi prototype của
    // bản sao trong store (vd cờ quyền kế thừa từ object lạ).
    if (k === '__proto__') continue;
    // Vòng 72 S1: mảng cấp cao nhất thưa có lỗ -> null,
    // không trải; vòng 98 S1: mọi giá trị chụp sâu một lần.
    if (Array.isArray(v) && !isDenseArray(v)) return null;
    const copied = deepCopyValue(v, 1, seen);
    if (copied === COPY_INVALID) return null;
    out[k] = copied;
  }
  return out as OperatorModel;
}

/**
 * Vòng 67 S1: trường OperatorModel đã biết phải nhất quán
 * mọi biến thể fold và đúng kiểu ngay tại biên store. Bản
 * sao passthrough giữ nguyên khóa lạ nên biến thể lệch nhau
 * của danh tính/cơ sở/cờ quyền/danh sách vai trò
 * ({userId:'u1', UserId:'u2'}, {isAdministrator:false,
 * IsAdministrator:true}, {topOrganizeId:'org1',
 * TopOrganizeId:'org2'}) trước đây vào store nguyên khối:
 * đầu đọc canonical của BFF hiểu một người/một cơ sở/không
 * quyền, đầu đọc fold và phía .NET bind JSON không phân
 * biệt hoa-thường (chốt vòng 55/56/64/65) hiểu khác — đúng
 * payload mơ hồ normalizeOperator vòng 56 từ chối ở đường
 * nhận phiên SSO nhưng biên store chưa từ chối. Trường đã
 * biết sai kiểu ngoài danh tính (topOrganizeId số/object,
 * isRoot chuỗi 'true'/số 1, roleIdList chuỗi/phần tử số)
 * cũng vào store rồi vỡ .trim()/schema ở đầu xuôi thay vì
 * bị từ chối tại chốt phiên như trường danh tính vòng 60.
 * Null/thiếu thật của một khóa duy nhất, false/[] thật và
 * biến thể nhất quán giữ nguyên; null cạnh giá trị thật là
 * mơ hồ như vòng 56. Cờ MustChangePassword không xét ở đây
 * (ngữ nghĩa hợp nhất vòng 65, xem snapshotOperator).
 *
 * Vòng 68 S1: danh sách trên còn thiếu trường phụ của
 * chính OperatorModel.cs (rygh/userName/loginIPAddress/
 * loginIPAddressName/loginTime/departmentName) và hai
 * trường bí mật token/access_token — biến thể fold lệch
 * của trường phụ vẫn vào store (đầu đọc canonical của BFF
 * như identity sig/userName.trim() hiểu một giá trị, phía
 * .NET bind không phân biệt hoa-thường hiểu giá trị kia,
 * sai kiểu vỡ .trim() ở đầu xuôi), còn token/access_token
 * non-null là bí mật phiên SSO bị lưu nguyên và getSession
 * trả ra mọi caller, dù đường nhận phiên SSO đã lược bỏ
 * (vòng 20) và schema BuildLoginStatusOpr chỉ nhận
 * null/thiếu (vòng 63 S4). Nay xét đủ trường đã biết:
 * trường phụ chuỗi cùng chốt nhất quán/đúng kiểu, trường
 * bí mật chỉ null/thiếu thật mới qua (non-null kể cả
 * chuỗi rỗng/số 0 là lệch spec, từ chối như mơ hồ);
 * null/false/[] thật, biến thể nhất quán và passthrough
 * lạ giữ nguyên.
 */
const OPERATOR_STRING_FIELDS = [
  'userId',
  'userCode',
  'staffId',
  'rygh',
  'userName',
  'departmentCode',
  'loginIPAddress',
  'loginIPAddressName',
  'loginTime',
  'topOrganizeId',
  'organizeId',
  'appId',
  'departmentName',
] as const;
// accessToken liệt kê riêng: fold hoa-thường của nó khác
// access_token (thiếu gạch dưới) nên chốt vòng 68 không tự
// gom hai khóa này; vòng 73 chuẩn hóa dấu phân cách gom cả
// hai về canonical access_token (xem foldOperatorKey).
const OPERATOR_SECRET_FIELDS = [
  'token',
  'access_token',
  'accessToken',
] as const;

/**
 * Vòng 73 S1: chuẩn hóa khóa trường đã biết vượt fold
 * hoa-thường — NFKC (dạng tương thích/toàn chiều như
 * ｌｏｇｉｎＴｉｍｅ), hạ hoa-thường, bỏ ký tự định dạng vô
 * hình/biến thể (login\u200bTime, access\u200b_token) và dấu
 * phân cách _- khoảng trắng . (login-time/login_time,
 * user-id, must-change-password, access-token). Cùng chính
 * sách chuẩn hóa khóa vòng 70–72 S4 ở envelope-strip/
 * json-body, nơi các dạng này đã là cùng một khóa khi cắt
 * bí mật/trùng khóa; trước đây biên store chỉ toLowerCase
 * nên biến thể còn lại của loginTime/trường đã biết lọt
 * nguyên khóa lạ: sai kiểu/lệch giá trị cạnh canonical vẫn
 * vào store, access-token non-null là bí mật phiên SSO lưu
 * nguyên và getSession trả ra, must-change-password=true
 * không gom về canonical nên guard chỉ fold hoa-thường coi
 * phiên hạn chế là phiên thường. Nay mọi chốt nhất quán/
 * gom canonical/cờ hạn chế ở biên store so khóa qua hàm
 * này; passthrough không trùng chuẩn hóa giữ nguyên.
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
const OPERATOR_BOOL_FIELDS = [
  'isAdministrator',
  'isRoot',
  'isHospAdministrator',
  'needChooseOrgFlag',
] as const;
const OPERATOR_LIST_FIELDS = [
  'roleIdList',
  'roleCodeList',
  'yfbmCodeList',
] as const;

function foldedSnapshotValues(
  snapshot: OperatorModel,
  canonical: string,
): unknown[] {
  const fold = foldOperatorKey(canonical);
  const values: unknown[] = [];
  for (const key of Object.keys(snapshot)) {
    if (operatorKeyMatches(key, fold)) {
      values.push((snapshot as Record<string, unknown>)[key]);
    }
  }
  return values;
}

function sameSnapshotValue(a: unknown, b: unknown): boolean {
  return (
    a === b ||
    (Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((item, index) => item === b[index]))
  );
}

/**
 * Vòng 95 S1: residual vòng 68/92 — biên store chỉ chốt ba
 * khóa bí mật đã biết (token/access_token/accessToken) nên
 * mọi khóa họ bí mật còn lại qua passthrough nguyên vẹn vào
 * store và getSession trả ra mọi caller: password/
 * userPassword/userSecretkey (đúng hai trường SysUserV cấm
 * lộ), refreshToken/sessionId/cookie/authorization/
 * clientSecret/apiKey/identitySig/identityNonce, kể cả
 * biến thể nhỏ-caps/leet fold vòng 92 đã gấp về cùng họ
 * (ᴘassword, passw0rd, sess10nId, c00kie). Nay mọi khóa
 * gấp thuộc họ bí mật mang giá trị non-null đều từ chối
 * như token vòng 68, ở cả mint/cập nhật/xoay. Ngoại lệ hẹp
 * như chính sách envelope vòng 72/76: cờ
 * mustChangePassword exact (chứa password nhưng là trạng
 * thái hạn chế), secretary là chức danh thật (phần sau
 * secretary vẫn xét, secretaryToken vẫn chặn),
 * tokenType exact là siêu dữ liệu loại token,
 * sortKey/rowKey/identitySignature không thuộc họ, khóa
 * bí mật null/thiếu thật và []/0/false/null của trường
 * thường giữ nguyên. Dấu mốc leet 1/!/| xét cả hai phía
 * i/l như operatorKeyMatches vòng 92.
 */
const OPERATOR_SECRET_SUBSTRINGS = [
  'password',
  'passwd',
  'passphrase',
  'passcode',
  'matkhau',
  'secret',
  'token',
  'cookie',
  'session',
  'authorization',
  'credential',
  'bearer',
  'jwt',
  'csrf',
  'xsrf',
  'apikey',
  'accesskey',
  'privatekey',
  'signingkey',
  'encryptionkey',
  'decryptionkey',
  'masterkey',
  'authkey',
  'hmac',
  'totp',
  'connectionstring',
] as const;

function isOperatorSecretKey(key: string): boolean {
  if (operatorKeyMatches(key, 'mustchangepassword')) return false;
  if (operatorKeyMatches(key, 'tokentype')) return false;
  const folded = foldOperatorKey(key);
  return ['i', 'l'].some((ambiguous) => {
    const variant = folded.split('\u0001').join(ambiguous);
    const rest = variant.startsWith('secretary')
      ? variant.slice('secretary'.length)
      : variant;
    if (
      (rest.startsWith('identitysig') &&
        !rest.startsWith('identitysignature')) ||
      rest.startsWith('identitynonce')
    ) {
      return true;
    }
    // otp/pin chỉ ở biên tên như envelope vòng 76:
    // footprint/shippingCode là trường thật.
    if (
      rest === 'otp' ||
      rest.startsWith('otp') ||
      rest.endsWith('otp') ||
      /pin\d*$/.test(rest)
    ) {
      return true;
    }
    return OPERATOR_SECRET_SUBSTRINGS.some((word) => rest.includes(word));
  });
}

/**
 * Vòng 96 S1: residual vòng 95 — chốt họ bí mật chỉ xét
 * khóa cấp cao nhất nên khóa bí mật lồng trong object/mảng
 * passthrough ({profile:{password}},
 * {items:[{refreshToken}]}, biến thể fold passw0rd lồng
 * sâu) vẫn vào store và getSession trả ra mọi caller, đúng
 * bề mặt rò vòng 95 vừa đóng ở cấp cao nhất. Nay quét đệ
 * quy mọi object/mảng lồng: khóa họ bí mật non-null ở bất
 * kỳ cấp nào đều từ chối như cấp cao nhất. WeakSet chống
 * vòng lặp tham chiếu treo chốt; lồng quá 64 cấp (trần
 * strip identity vòng 19) là payload không chứng minh
 * được sạch nên fail-closed. Ngoại lệ hẹp vòng 95
 * (mustChangePassword/tokenType/secretaryName), khóa bí
 * mật null/thiếu thật và []/0/false/null của trường
 * thường giữ nguyên ở mọi cấp.
 */
const MAX_SECRET_SCAN_DEPTH = 64;

/**
 * Vòng 97 S1: residual vòng 96 — quét đệ quy chỉ xét
 * Object.entries và bỏ qua khóa của mảng, trong khi bản
 * sao operator nông giữ nguyên tham chiếu lồng nhau nên
 * khóa bí mật không liệt kê được, khóa Symbol, khóa kế
 * thừa từ prototype, thuộc tính tùy biến trên mảng lồng
 * và mục trong Map/Set vẫn vào store nguyên vẹn và
 * getSession trả ra mọi caller. Nay quét mọi khóa
 * riêng/kế thừa (chuỗi + Symbol, khóa riêng che khóa kế
 * thừa cùng tên) của mọi object/mảng/hàm lồng cùng mục
 * Map/Set; WeakMap/WeakSet không liệt kê được mục nên
 * không chứng minh được sạch, fail-closed như lồng quá
 * sâu. Đọc khóa ném lỗi (getter hỏng, receiver không
 * hợp lệ) cũng là không chứng minh được sạch. Ngoại lệ
 * hẹp vòng 95, khóa bí mật null/thiếu thật và
 * []/0/false/null của trường thường giữ nguyên ở mọi
 * dạng chứa.
 */
function hasNestedSecretKey(
  value: unknown,
  depth: number,
  seen: WeakSet<object>,
): boolean {
  if (
    !value ||
    (typeof value !== 'object' && typeof value !== 'function')
  ) {
    return false;
  }
  if (seen.has(value)) return false;
  if (depth > MAX_SECRET_SCAN_DEPTH) return true;
  seen.add(value);
  if (value instanceof WeakMap || value instanceof WeakSet) return true;
  if (value instanceof Map) {
    for (const [key, entry] of value) {
      const keyName =
        typeof key === 'symbol'
          ? (key.description ?? '')
          : typeof key === 'string'
            ? key
            : null;
      if (
        keyName !== null &&
        entry !== null &&
        entry !== undefined &&
        isOperatorSecretKey(keyName)
      ) {
        return true;
      }
      if (hasNestedSecretKey(key, depth + 1, seen)) return true;
      if (hasNestedSecretKey(entry, depth + 1, seen)) return true;
    }
  }
  if (value instanceof Set) {
    for (const entry of value) {
      if (hasNestedSecretKey(entry, depth + 1, seen)) return true;
    }
  }
  const visitedKeys = new Set<PropertyKey>();
  let current: object | null = value;
  while (
    current &&
    current !== Object.prototype &&
    current !== Array.prototype &&
    current !== Function.prototype
  ) {
    for (const key of Reflect.ownKeys(current)) {
      if (visitedKeys.has(key)) continue;
      visitedKeys.add(key);
      // caller/arguments là khóa độc của hàm strict-mode,
      // đọc là ném lỗi và không mang dữ liệu operator.
      if (key === 'caller' || key === 'arguments') continue;
      let entry: unknown;
      try {
        entry = (value as Record<PropertyKey, unknown>)[key];
      } catch {
        return true;
      }
      const keyName =
        typeof key === 'symbol' ? (key.description ?? '') : key;
      if (
        entry !== null &&
        entry !== undefined &&
        isOperatorSecretKey(keyName)
      ) {
        return true;
      }
      // prototype của hàm là cấu trúc dựng, không phải dữ
      // liệu operator: quét nó như giá trị làm getter của
      // Map/Set ném lỗi sai receiver và khóa oan Map/Set
      // sạch; thuộc tính tĩnh trên chính hàm vẫn quét ở
      // trên, phương thức kế thừa vẫn quét qua chuỗi
      // prototype của instance.
      if (typeof value === 'function' && key === 'prototype') continue;
      if (hasNestedSecretKey(entry, depth + 1, seen)) return true;
    }
    current = Object.getPrototypeOf(current);
  }
  return false;
}

function operatorSnapshotConsistent(snapshot: OperatorModel): boolean {
  const groups: Array<{
    fields: readonly string[];
    valueOk: (value: unknown) => boolean;
  }> = [
    {
      fields: OPERATOR_STRING_FIELDS,
      valueOk: (value) =>
        value === null || value === undefined || typeof value === 'string',
    },
    {
      fields: OPERATOR_BOOL_FIELDS,
      valueOk: (value) =>
        value === null || value === undefined || typeof value === 'boolean',
    },
    {
      fields: OPERATOR_LIST_FIELDS,
      valueOk: (value) =>
        value === null ||
        value === undefined ||
        (Array.isArray(value) &&
          value.every((item) => typeof item === 'string')),
    },
    {
      // Vòng 68 S1: bí mật phiên SSO không vào store.
      fields: OPERATOR_SECRET_FIELDS,
      valueOk: (value) => value === null || value === undefined,
    },
  ];
  for (const { fields, valueOk } of groups) {
    for (const field of fields) {
      const values = foldedSnapshotValues(snapshot, field);
      if (!values.every(valueOk)) return false;
      if (!values.every((value) => sameSnapshotValue(value, values[0]))) {
        return false;
      }
    }
  }
  // Vòng 95 S1: khóa họ bí mật passthrough non-null không
  // vào store (xem isOperatorSecretKey ở trên); vòng 96 S1
  // quét cả khóa lồng trong object/mảng passthrough.
  if (hasNestedSecretKey(snapshot, 0, new WeakSet())) return false;
  return true;
}

/**
 * Vòng 85 S1: mã danh tính trắng gồm cả mã chỉ còn ký tự
 * điều khiển/định dạng vô hình, biến thể hoặc dấu tổ hợp
 * đứng một mình (ZWSP, word joiner, NUL, dấu sắc tổ hợp) —
 * trim() không xóa các ký tự này nên trước đây chúng được
 * coi là mã thật: cả hai trường vô hình vẫn mint phiên
 * trắng danh tính qua guard, một trường vô hình cạnh mã
 * thật được lưu nguyên và đầu đọc chỉ trim (xin JWT theo
 * userCode, ký identity) hiểu là tài khoản thật. Mã chứa
 * ký tự vô hình kèm ký tự thật không trắng và giữ nguyên
 * văn khi đối chiếu (khác mã sạch, fail-closed như cũ).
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
 * Vòng 63 S1: chụp bản sao operator đúng một lần trước mọi
 * chốt danh tính, và chốt/lưu trên chính bản sao đó. Trước
 * đây chốt đọc operator sống rồi copyOperator đọc lại để lưu:
 * danh tính chỉ kế thừa từ prototype qua chốt mint nhưng bản
 * sao chỉ có thuộc tính riêng nên record trắng danh tính vẫn
 * mint (trái chốt vòng 27), getter đổi giá trị giữa hai lần
 * đọc thì chốt thấy một người, store giữ người khác — cập
 * nhật/xoay lách cả chốt chứng minh cùng người vòng 62.
 * Operator không phải object -> null fail-closed như trắng
 * danh tính; mảng chụp thành object không danh tính.
 *
 * Vòng 67 S1: bản sao mơ hồ/sai kiểu trường đã biết (ở
 * trên) -> null như trắng danh tính, không mint/cập nhật/
 * xoay và không đụng phiên cũ. Riêng cờ hạn chế
 * MustChangePassword nằm ở khóa không liệt kê được bị
 * copyOperator bỏ qua khi sao chép nên phiên hạn chế thành
 * phiên thường (fail-open, ngược danh tính/cờ quyền không
 * liệt kê được bị bỏ theo hướng fail-closed): quét mọi khóa
 * riêng của operator gốc, một biến thể boolean true là ghi
 * canonical true vào bản sao lưu, giữ ngữ nghĩa hợp nhất
 * vòng 65 và phiên hạn chế vẫn mint được để đổi mật khẩu.
 * Đọc lại khóa cờ ở lần quét này chỉ có thể thêm hạn chế,
 * không gỡ được hạn chế bản sao đã chụp; đường tự đổi mật
 * khẩu ghi cờ false qua withMustChangePassword (bỏ biến thể
 * không liệt kê được) nên vẫn xóa được hạn chế khi xoay.
 *
 * Vòng 70 S1: biến thể fold của danh tính đứng một mình
 * (chỉ UserId/UserCode, không khóa canonical) qua chốt nhất
 * quán vòng 67 nhưng chốt chứng minh cùng người vòng 62
 * chỉ đọc canonical, nên cập nhật/xoay trình một trường
 * canonical khớp kèm biến thể của người khác được chấp
 * nhận rồi preserveKnownIdentity ghi canonical người cũ
 * cạnh biến thể người kia — bản lưu mơ hồ hai danh tính
 * đúng dạng vòng 67 từ chối, đầu đọc fold/.NET hiểu người
 * kia. Nay gom biến thể fold của hai trường danh tính về
 * khóa canonical duy nhất trong bản sao sẽ lưu (nhất quán
 * đã chốt ở trên nên giá trị duy nhất, không tự đoán khi
 * lệch; null/trắng thật của biến thể duy nhất giữ nguyên
 * giá trị) như normalizeOperator vòng 56 ở đường adopt:
 * chốt cùng người đối chiếu được cả biến thể, bản lưu
 * không còn khóa biến thể danh tính. Trường khác giữ
 * nguyên biến thể nhất quán như vòng 67/68.
 *
 * Vòng 71 S1: residual vòng 70 — biến thể fold của trường
 * đã biết ngoài danh tính (cơ sở TopOrganizeId, cờ quyền
 * IsAdministrator/IsRoot, RoleIdList, NeedChooseOrgFlag,
 * trường phụ) đứng một mình vẫn vào store nguyên khóa biến
 * thể: đầu đọc canonical của BFF không thấy cơ sở/quyền/
 * vai trò thật (cơ sở bị coi thiếu nên nhiều đường lùi về
 * cơ sở demo) trong khi đầu đọc fold/.NET lại thấy, và biến
 * thể trùng nhất quán sống sót cạnh canonical làm bản sao
 * trả ra sửa canonical rồi cập nhật lại bị chốt vòng 67 từ
 * chối vì biến thể cũ lệch giá trị mới. Nay gom mọi biến
 * thể fold của trường OperatorModel đã biết (chuỗi/cờ/danh
 * sách/bí mật null) về khóa canonical duy nhất như danh
 * tính vòng 70. Cờ MustChangePassword có boolean thì gom
 * theo ngữ nghĩa hợp nhất vòng 65 (một biến thể true là
 * canonical true duy nhất, chỉ false tường minh là
 * canonical false duy nhất); thiếu/null/rác giữ nguyên để
 * vòng 69 còn phân biệt absent với false tường minh.
 */
function snapshotOperator(
  operator: OperatorModel | null | undefined,
): OperatorModel | null {
  if (!operator || typeof operator !== 'object') return null;
  // Vòng 72 S1: bản sao null là mảng cấp cao nhất có lỗ
  // trống bị từ chối trong lúc sao chép (copyOperator).
  const snapshot = copyOperator(operator);
  if (!snapshot || !operatorSnapshotConsistent(snapshot)) return null;
  const record = snapshot as Record<string, unknown>;
  // Vòng 70/71 S1: gom biến thể fold của mọi trường đã biết
  // về khóa canonical duy nhất (nhất quán đã chốt ở trên).
  // Vòng 73 S1: accessToken không gom riêng — chuẩn hóa dấu
  // phân cách đã gom nó cùng access_token/access-token về
  // canonical access_token ở lượt trước, gom tiếp sẽ đổi
  // canonical thành accessToken.
  for (const canonical of [
    ...OPERATOR_STRING_FIELDS,
    ...OPERATOR_BOOL_FIELDS,
    ...OPERATOR_LIST_FIELDS,
    ...OPERATOR_SECRET_FIELDS.filter((field) => field !== 'accessToken'),
  ]) {
    const fold = foldOperatorKey(canonical);
    let seen = false;
    let value: unknown;
    for (const key of Object.keys(record)) {
      if (!operatorKeyMatches(key, fold)) continue;
      if (!seen) {
        seen = true;
        value = record[key];
      }
      if (key !== canonical) delete record[key];
    }
    if (seen) record[canonical] = value;
  }
  // Vòng 85 S1: mã danh tính trắng (kể cả toàn ký tự vô
  // hình) chuẩn hóa thành null vắng mặt trong bản lưu, để
  // đầu đọc chỉ trim không hiểu mã vô hình là tài khoản
  // thật và cập nhật/xoay kế thừa được mã đã biết vòng 62.
  for (const field of ['userId', 'userCode'] as const) {
    if (typeof record[field] === 'string' && isBlankIdentityText(record[field])) {
      record[field] = null;
    }
  }
  // Vòng 67/71 S1: cờ hạn chế ở khóa không liệt kê được bị
  // copyOperator bỏ qua nên quét operator gốc; có boolean
  // (kể cả true không liệt kê được) thì bản lưu chỉ còn
  // canonical theo ngữ nghĩa hợp nhất, thiếu/null/rác giữ
  // nguyên cho chốt giữ hạn chế vòng 69.
  let flagTrue = false;
  let flagBoolean = false;
  for (const key of Reflect.ownKeys(operator)) {
    if (
      typeof key === 'string' &&
      operatorKeyMatches(key, 'mustchangepassword') &&
      (operator as Record<string, unknown>)[key] === true
    ) {
      flagTrue = true;
      break;
    }
  }
  for (const key of Object.keys(record)) {
    if (!operatorKeyMatches(key, 'mustchangepassword')) continue;
    if (typeof record[key] === 'boolean') flagBoolean = true;
    if (record[key] === true) flagTrue = true;
  }
  if (flagTrue || flagBoolean) {
    for (const key of Object.keys(record)) {
      if (operatorKeyMatches(key, 'mustchangepassword')) delete record[key];
    }
    record.mustChangePassword = flagTrue;
  }
  return snapshot;
}

/**
 * Vòng 27 S5: danh tính thật là một trong hai mã userId/userCode
 * không trắng, như hợp đồng UALogin gốc — phiên trắng danh tính
 * không được mint (createSession) hay xoay sang (rotateSessionId).
 *
 * Vòng 60 S1: trường danh tính có mặt phải đúng kiểu chuỗi
 * (null/thiếu là vắng mặt hợp lệ) — trước đây chỉ cần một trường
 * chuỗi không trắng là trường còn lại sai kiểu (số/object/mảng)
 * vẫn được mint/cập nhật/xoay và lưu vào store, đầu xuôi gọi
 * .trim() trên danh tính (xin JWT theo user, ký identity) là vỡ
 * thay vì bị từ chối tại chốt phiên.
 */
function hasOperatorIdentity(operator: OperatorModel | null | undefined): boolean {
  if (!operator || typeof operator !== 'object') return false;
  const { userId, userCode } = operator as {
    userId?: unknown;
    userCode?: unknown;
  };
  const fieldOk = (value: unknown): boolean =>
    value === null || value === undefined || typeof value === 'string';
  if (!fieldOk(userId) || !fieldOk(userCode)) return false;
  // Vòng 85 S1: mã toàn ký tự vô hình là trắng như khoảng
  // trắng thường, không phải danh tính thật.
  return !isBlankIdentityText(userId) || !isBlankIdentityText(userCode);
}

/**
 * Vòng 60 S1: operator mới mâu thuẫn danh tính với record
 * phiên đang sống (userId hoặc userCode hai phía đều không
 * trắng mà khác nhau sau cắt khoảng trắng) là người khác hoặc
 * payload mơ hồ — updateSessionOperator/rotateSessionId chỉ
 * kiểm danh tính không trắng (vòng 35/32) nên đưa operator
 * người khác vào là phiên hiện hành bị thay/xoay sang danh
 * tính người kia tại chỗ; đổi người đúng hợp đồng
 * login/sso-adopt phải hủy phiên cũ và mint phiên mới.
 *
 * Vòng 62 S1: không mâu thuẫn thôi chưa đủ — phải chứng minh
 * cùng người bằng ít nhất một trường chồng khớp không trắng.
 * Phiên mint chỉ có một trường (chỉ userId hoặc chỉ userCode,
 * hợp đồng UALogin cho phép) mà operator mới chỉ trình trường
 * còn lại của người khác thì không trường nào đối chiếu được,
 * chốt vòng 60 cho qua và phiên đổi danh tính tại chỗ dù
 * không có bằng chứng nào hai phía là cùng một người. Bổ sung
 * trường còn thiếu kèm trường khớp vẫn qua (khóa vòng 35/60).
 */
function identityProvesSamePerson(
  current: OperatorModel,
  next: OperatorModel,
): boolean {
  const field = (
    a: string | null | undefined,
    b: string | null | undefined,
  ): { matches: boolean; conflicts: boolean } => {
    // Vòng 85 S1: mã vô hình là trắng, không xung đột với
    // mã đã biết và không tự chứng minh cùng người.
    const left = isBlankIdentityText(a) ? '' : (a as string).trim();
    const right = isBlankIdentityText(b) ? '' : (b as string).trim();
    return {
      matches: !!left && left === right,
      conflicts: !!left && !!right && left !== right,
    };
  };
  const byId = field(current.userId, next.userId);
  const byCode = field(current.userCode, next.userCode);
  return (
    (byId.matches || byCode.matches) && !byId.conflicts && !byCode.conflicts
  );
}

/**
 * Vòng 62 S1: trường danh tính đã biết của phiên không bị xóa
 * bởi cập nhật/xoay chỉ trình trường còn lại — nếu xóa, hai
 * bước cập nhật một-trường (đủ cả hai -> chỉ mã -> chỉ id của
 * người khác) rửa danh tính qua chốt chứng minh cùng người ở
 * trên, và cập nhật hợp lệ một-trường nối tiếp nhau (khóa vòng
 * 35) mất bằng chứng đối chiếu. Trường trắng/null/thiếu ở
 * operator mới kế thừa giá trị đang sống; trường không trắng
 * giữ nguyên văn của operator mới.
 *
 * Vòng 69 S1: hạn chế MustChangePassword đang sống cũng
 * không bị xóa bởi cập nhật/xoay thiếu cờ — operator mới
 * cùng người nhưng không trình cờ boolean tường minh nào
 * (thiếu/null/rác, dạng snapshot enrich/menu không mang cờ)
 * trước đây thay nguyên operator nên phiên mật khẩu tạm
 * thành phiên thường tại chỗ, dù absent không phải bằng
 * chứng không ép (vòng 28 phải enrich authoritative) và
 * updateSessionOperator chỉ cho cập nhật không kèm sự kiện
 * bảo mật. Chỉ cờ false tường minh (tự đổi mật khẩu qua
 * clearMustChangeSession, enrich authoritative DB đã tắt
 * cờ) mới xóa hạn chế; thiếu cờ thì giữ canonical true và
 * xóa biến thể rác để bản lưu không mơ hồ. Phiên thường
 * thiếu cờ vẫn thường như cũ.
 */
function mustChangeFlagValues(operator: OperatorModel): unknown[] {
  const values: unknown[] = [];
  for (const key of Reflect.ownKeys(operator)) {
    if (
      typeof key === 'string' &&
      operatorKeyMatches(key, 'mustchangepassword')
    ) {
      values.push((operator as Record<string, unknown>)[key]);
    }
  }
  return values;
}

function preserveKnownIdentity(
  current: OperatorModel,
  next: OperatorModel,
): OperatorModel {
  // `next` là bản sao đã qua snapshotOperator nên không còn
  // mảng thưa; fallback giữ nguyên chính bản sao đó (vòng 72
  // S1) thay vì đoán giá trị thay thế.
  const merged = copyOperator(next) ?? next;
  const blank = (value: string | null | undefined): boolean =>
    isBlankIdentityText(value);
  if (blank(merged.userId) && !blank(current.userId)) {
    merged.userId = current.userId;
  }
  if (blank(merged.userCode) && !blank(current.userCode)) {
    merged.userCode = current.userCode;
  }
  const currentRestricted = mustChangeFlagValues(current).some(
    (value) => value === true,
  );
  const nextExplicitFlag = mustChangeFlagValues(next).some(
    (value) => typeof value === 'boolean',
  );
  if (currentRestricted && !nextExplicitFlag) {
    const record = merged as Record<string, unknown>;
    for (const key of Reflect.ownKeys(record)) {
      if (
        typeof key === 'string' &&
        operatorKeyMatches(key, 'mustchangepassword')
      ) {
        delete record[key];
      }
    }
    record.mustChangePassword = true;
  }
  return merged;
}

export function createSession(operator: OperatorModel): { id: string; expiresAt: number } {
  // dot-3384: production thiếu secret mạnh -> throw rõ ràng thay vì
  // mint phiên trần không ký (fail-closed, mẫu hosp dot-2817).
  const secretError = productionSessionSecretError();
  if (secretError) throw new Error(secretError);
  // Vòng 63 S1: kiểm chứng đúng bản sao sẽ lưu (snapshotOperator).
  const snapshot = snapshotOperator(operator);
  if (!snapshot || !hasOperatorIdentity(snapshot)) {
    throw new Error('Phiên đăng nhập thiếu mã người dùng');
  }
  const id = randomUUID();
  const now = Date.now();
  makeRoomForSession(now);
  const expiresAt = now + SESSION_TTL_MS;
  store.set(id, {
    operator: snapshot,
    createdAt: now,
    expiresAt,
    cookieIssuedAt: now,
  });
  return { id, expiresAt };
}

/** Lấy session + sliding expiry. Trả null nếu không có/hết hạn/chữ ký sai. */
export function getSession(id: string | undefined | null): OperatorModel | null {
  const bareId = resolvePresentedSessionId(id);
  if (!bareId) return null;
  const rec = store.get(bareId);
  if (!rec) return null;
  const now = Date.now();
  if (rec.expiresAt < now) { store.delete(bareId); return null; }
  // Vòng 72 S1: bản lưu không thể còn mảng thưa qua biên
  // snapshot; nếu vẫn gặp thì hủy record fail-closed thay vì
  // trả operator có phần tử undefined.
  const copy = copyOperator(rec.operator);
  if (!copy) { store.delete(bareId); return null; }
  slideRecord(rec, now);
  touchRecord(bareId, rec);
  return copy;
}

/**
 * Vòng 28 S2 (MustChangePassword, mẫu web-base-hosp
 * updateSessionOperator): thay operator của phiên đang sống tại
 * chỗ, không đổi cookie. Vòng 32 S5 đường tự đổi mật khẩu không
 * còn dùng helper này mà xoay id (rotateSessionId ở dưới); helper
 * giữ cho cập nhật operator không kèm sự kiện bảo mật. Giữ
 * nguyên mốc mint (trần tuyệt đối 12 giờ không bị gia hạn lén) và
 * trượt idle như getSession. Id lạ/hết hạn/đã hủy -> false, không
 * hồi sinh phiên.
 *
 * Vòng 35 S5: operator trắng danh tính -> false, không đụng phiên
 * cũ. createSession (vòng 27) và rotateSessionId (vòng 32) đều
 * chốt danh tính thật (userId/userCode không trắng) nhưng helper
 * này trước đây thay operator vô điều kiện: caller đưa operator
 * trắng/sai kiểu là phiên đang sống bị xóa danh tính tại chỗ mà
 * vẫn qua requireOperator (guard trang không xét lại danh tính)
 * và identitySig ký userCode trắng — đúng họ lỗi vòng 27/32 đã
 * đóng ở hai đường mint/xoay, còn sót ở đường cập nhật.
 *
 * Vòng 60 S1: operator mâu thuẫn danh tính với record đang
 * sống (người khác) -> false, không đụng phiên cũ — cập nhật
 * tại chỗ chỉ cho cùng một người, đổi người phải mint phiên
 * mới như login/sso-adopt. Vòng 62 S1: operator không chứng
 * minh được cùng người (không trường danh tính nào chồng
 * khớp) cũng -> false. Vòng 63 S1: chốt và lưu trên cùng
 * một bản sao chụp một lần (snapshotOperator).
 */
export function updateSessionOperator(
  presentedId: string | undefined | null,
  operator: OperatorModel,
): boolean {
  const snapshot = snapshotOperator(operator);
  if (!snapshot || !hasOperatorIdentity(snapshot)) return false;
  const bareId = resolvePresentedSessionId(presentedId);
  if (!bareId) return false;
  const rec = store.get(bareId);
  if (!rec) return false;
  const now = Date.now();
  if (rec.expiresAt < now) { store.delete(bareId); return false; }
  if (!identityProvesSamePerson(rec.operator, snapshot)) return false;
  rec.operator = preserveKnownIdentity(rec.operator, snapshot);
  slideRecord(rec, now);
  touchRecord(bareId, rec);
  return true;
}

/**
 * Vòng 32 S5 (residual vòng 30): xoay id phiên sau sự kiện bảo
 * mật — tự đổi mật khẩu thành công. Trước đây đổi mật khẩu chỉ
 * xóa cờ MustChangePassword tại chỗ trên id cũ
 * (updateSessionOperator) nên id đã lộ trong lúc dùng mật khẩu
 * tạm (log/cache/máy dùng chung) vẫn sống tiếp sau khi mật khẩu
 * đã đổi. Nay record chuyển nguyên sang id randomUUID mới, id cũ
 * bị xóa khỏi store trong cùng thao tác đồng bộ (không cửa sổ
 * hai id cùng sống), operator thay bằng bản caller đưa (đã xóa
 * cờ) hoặc giữ nguyên khi không đưa. Giữ nguyên mốc mint nên
 * trần tuyệt đối 12 giờ không bị gia hạn lén qua mỗi lần đổi mật
 * khẩu; idle trượt như getSession, cookieIssuedAt đặt lại để
 * caller phát cookie mới ngay (không chờ throttle refresh).
 * Fail-closed: id lạ/hết hạn/chữ ký sai -> null, không hồi sinh;
 * operator trắng danh tính -> null và không đụng phiên cũ (caller
 * quyết định hủy + bắt đăng nhập lại, xem must-change-password).
 * Vòng 60 S1: operator mâu thuẫn danh tính với record đang
 * sống (người khác) cũng -> null, không đụng phiên cũ — xoay
 * id sau đổi mật khẩu chỉ cho đúng người của phiên, đổi người
 * phải mint phiên mới như login/sso-adopt. Vòng 62 S1:
 * operator không chứng minh được cùng người (không trường
 * danh tính nào chồng khớp) cũng -> null. Vòng 63 S1: chốt
 * và lưu trên cùng một bản sao chụp một lần
 * (snapshotOperator).
 */
export function rotateSessionId(
  presentedId: string | undefined | null,
  operator?: OperatorModel,
): { id: string; expiresAt: number } | null {
  const snapshot =
    operator === undefined ? undefined : snapshotOperator(operator);
  if (snapshot !== undefined && (!snapshot || !hasOperatorIdentity(snapshot))) {
    return null;
  }
  const bareId = resolvePresentedSessionId(presentedId);
  if (!bareId) return null;
  const rec = store.get(bareId);
  if (!rec) return null;
  const now = Date.now();
  if (rec.expiresAt < now) { store.delete(bareId); return null; }
  if (snapshot && !identityProvesSamePerson(rec.operator, snapshot)) {
    return null;
  }
  // Vòng 72 S1: xoay không kèm operator mới sao chép bản lưu
  // hiện hành; bản sao null (mảng thưa, không thể qua biên
  // snapshot) thì từ chối xoay, không đụng phiên cũ.
  const nextOperator = snapshot
    ? preserveKnownIdentity(rec.operator, snapshot)
    : copyOperator(rec.operator);
  if (!nextOperator) return null;
  const id = randomUUID();
  store.delete(bareId);
  const next: SessionRecord = {
    operator: nextOperator,
    createdAt: rec.createdAt,
    expiresAt: rec.expiresAt,
    cookieIssuedAt: now,
  };
  slideRecord(next, now);
  store.set(id, next);
  return { id, expiresAt: next.expiresAt };
}

export function destroySession(id: string | undefined | null): void {
  const bareId = resolveDestroyableSessionId(id);
  if (bareId) store.delete(bareId);
}

/**
 * Vòng 43 S5: Secure không chỉ theo NODE_ENV — triển khai
 * https mà NODE_ENV không phải production (staging/custom
 * server) trước đây cấp cookie phiên không Secure, trình
 * duyệt được phép gửi id phiên qua http thường của cùng host
 * (mẫu web-base-hosp dot-2792). Địa chỉ công khai lấy từ
 * NEXT_PUBLIC_APP_URL như metadataBase ở layout; không có
 * công tắc hạ Secure ở production, http nội bộ/demo không bị
 * ép Secure để không vỡ đăng nhập 127.0.0.1.
 *
 * Vòng 91 S1: scheme https giả dạng (toàn chiều/đồng dạng/
 * dấu tổ hợp/leet/ký tự vô hình/dấu phân cách, residual
 * vòng 90 S1) cũng là https công khai qua
 * isHttpsPublicAppUrl ở lib/env.ts — trước đây chỉ dạng
 * https viết sạch mới Secure nên cùng lỗi cấu hình copy/
 * gõ nhầm vẫn cấp và xóa cookie không Secure trên triển
 * khai https thật ngoài vận hành thật.
 */
export function sessionCookieSecureAttr(): string {
  const secure = isProductionEnv() || isHttpsPublicAppUrl();
  return secure ? '; Secure' : '';
}

export function sessionCookieHeader(id: string, expiresAt: number): string {
  // dot-3395: id không phải token cookie-safe (chứa ';', CRLF,
  // Domain=...) không được echo vào Set-Cookie — trả header xóa
  // cookie thay vì header có thể bị injection/chia tách (mẫu hosp
  // dot-2670). Id thật luôn là randomUUID từ createSession.
  if (!SESSION_ID_RE.test(id)) return clearSessionCookieHeader();
  const secure = sessionCookieSecureAttr();
  // dot-3384: ký giá trị cookie khi có secret mạnh. Production thiếu
  // secret mạnh không tới được đây qua createSession (đã throw); gọi
  // trực tiếp vẫn ra cookie trần nhưng getSession ở production từ chối
  // id trần nên vẫn fail-closed đầu-cuối.
  const value = sessionCookieValue(id);
  // dot-3395: kẹp Max-Age [0, TTL] — expiresAt NaN/quá khứ không ra
  // Max-Age=NaN/âm, mốc xa không kéo cookie dài hơn TTL trượt.
  const remainingMs = expiresAt - Date.now();
  const maxAge = Number.isFinite(remainingMs)
    ? Math.min(SESSION_TTL_MS / 1000, Math.max(0, Math.floor(remainingMs / 1000)))
    : 0;
  return `${SESSION_COOKIE}=${value}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`;
}

/**
 * dot-3395: header refresh cookie theo trượt phía server. Chỉ cấp
 * khi phiên còn sống VÀ đã qua throttle từ lần cấp cookie gần nhất;
 * đồng thời trượt expiresAt như getSession (30 phút, kẹp trần
 * tuyệt đối 12 giờ). Id rỗng/lạ/
 * hết hạn/đã hủy -> null (hết hạn thì xóa record), không hồi sinh,
 * không mint phiên mới. Caller phải gắn header vào response
 * (Set-Cookie) thì trình duyệt mới gia hạn Max-Age.
 */
export function refreshSessionCookieHeader(
  presentedId: string | undefined | null,
): string | null {
  const bareId = resolvePresentedSessionId(presentedId);
  if (!bareId) return null;
  const rec = store.get(bareId);
  if (!rec) return null;
  const now = Date.now();
  if (rec.expiresAt < now) { store.delete(bareId); return null; }
  slideRecord(rec, now);
  touchRecord(bareId, rec);
  if (now - rec.cookieIssuedAt < SESSION_COOKIE_REFRESH_INTERVAL_MS) return null;
  rec.cookieIssuedAt = now;
  return sessionCookieHeader(bareId, rec.expiresAt);
}

/**
 * dot-3395: gắn Set-Cookie refresh Max-Age vào response SAU khi
 * phiên đã qua guard của route. Guard (getSession) đã trượt expiry
 * phía server; header này đồng bộ cookie trình duyệt theo mốc
 * trượt đó, không kéo dài phiên hơn server, không mint/hồi sinh —
 * refresh trả null (chưa đến hạn throttle hoặc phiên không còn
 * sống) thì không gắn Set-Cookie, nhưng response sau guard vẫn
 * no-store khi cookie đúng dạng phiên (vòng 49 S1 ở dưới).
 * Response 401 của guard KHÔNG bọc
 * helper này. Type cấu trúc để session.ts không phụ thuộc
 * next/server; NextRequest/NextResponse khớp.
 */
export function withSessionRefresh<T extends { headers: Headers }>(
  req: { cookies?: { get(name: string): { value: string } | undefined } },
  res: T,
): T {
  const presented = req.cookies?.get(SESSION_COOKIE)?.value;
  const header = refreshSessionCookieHeader(presented);
  // append thay vì set — không ghi đè Set-Cookie route đã đặt trước.
  if (header) res.headers.append('Set-Cookie', header);
  // Vòng 30 S5: response của phiên còn sống luôn no-store,
  // không chỉ phút tới hạn throttle phát lại cookie — trước
  // đây các phút còn lại response dữ liệu đã xác thực qua
  // guard (/api/base, visit-num...) không có Cache-Control,
  // cache trung gian/trình duyệt có thể giữ và phát lại sau
  // đăng xuất/đổi tài khoản.
  // Vòng 49 S1: no-store không phụ thuộc record còn sống
  // tại lúc bọc — helper chỉ bọc response sau guard, nhưng
  // handler await upstream ở giữa nên đăng xuất/xoay id ở
  // tab khác làm record chết trước khi bọc, response dữ
  // liệu đã xác thực lấy bằng phiên cũ từng trả về không
  // no-store. Cookie đúng dạng phiên của cổng này
  // (resolvePresentedSessionId nhận) là đủ bằng chứng
  // response đi qua guard; phiên chết vẫn không phát
  // Set-Cookie hồi sinh. Cookie thiếu/rác thì response giữ
  // nguyên như cũ (khóa vòng 19 S5: guard thật không qua
  // được bằng cookie đó, helper không mint/hồi sinh).
  // refreshSessionCookieHeader đã trượt expiry + ghi nhận
  // hoạt động cho phiên còn sống kể cả phút throttle nên
  // không cần getSession lần hai chỉ để xét no-store.
  if (header || resolvePresentedSessionId(presented)) {
    res.headers.set('Cache-Control', 'no-store');
  }
  return res;
}

export function clearSessionCookieHeader(): string {
  // Secure phải khớp cookie lúc set (sessionCookieHeader, vòng
  // 43 S5 gồm cả https công khai ngoài production) mới xóa
  // đúng cookie đó.
  const secure = sessionCookieSecureAttr();
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`;
}
