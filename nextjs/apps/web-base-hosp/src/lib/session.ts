import { randomUUID } from 'node:crypto';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Session BFF (Phase 0) — in-memory, server-only.
 * - Tạo sau khi BFF verify qua BaseAPI CheckPwd (AllowAnonymous).
 *   BuildLoginStatusOpr (OperatorModel đầy đủ) CẦN JWT nên BLOCKED — session
 *   chỉ chứa danh tính đã verify (UserId/UserCode/TopOrganizeId), không bịa vai trò.
 *   (Session nhận từ SSO qua /api/auth/sso-adopt thì CÓ OperatorModel đầy đủ
 *   từ Redis — xem src/lib/sso-adopt.ts, dot-95 theo mẫu dot-84.)
 * - Sliding 30 phút, giống SSO .NET (OperatorProvider._LoginStatusKeepMinute=30).
 *   SSO gốc chỉ KeyExpire sliding mỗi lần GetCurrent, không có hết hạn tuyệt
 *   đối, nên BFF cũng không tự đặt cap tuyệt đối (dot-2390).
 * - Cookie httpOnly `ohis_next_session_base_hosp`, SameSite=Lax, Path=/.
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
 * - Production: phải dùng store bền (Redis) + cookie Secure + HTTPS; in-memory
 *   chỉ đủ cho app mẫu Phase 0 trên 1 instance. Residual X-06 (dot-2390,
 *   thu hẹp ở dot-2416): restart/deploy vẫn mất session BFF in-memory,
 *   nhưng phiên SSO còn sống thì BFF tự adopt lại qua getOrAdoptSession
 *   (src/lib/session-adopt.ts) ở GET /api/auth/session, base-bff dispatch
 *   và requireOperator, ngoài đường middleware rewrite sso-adopt khi
 *   điều hướng page mà cookie BFF đã mất. Login trực tiếp (không phiên
 *   SSO) thì vẫn phải đăng nhập lại. Store bền cần đổi getSession sang
 *   async/toàn bộ caller hoặc kiến trúc session mới — ngoài phạm vi
 *   dot-2416, không tự tạo auth mới.
 */
import { SESSION_COOKIE } from './cookies';
export { SESSION_COOKIE };
const SESSION_TTL_MS = 30 * 60 * 1000;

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
 * Chỉ ancestors UUID: id rác không vào registry. Đây vẫn là
 * store in-memory X-06, không phải store bền.
 */
const SESSION_DEAD_LINEAGE_MAX = 10000;
const deadLineage = new Map<
  string,
  { ancestors: string[]; expiresAt: number }
>();

function rememberDeadLineage(id: string, ancestors: string[]): void {
  const uuidAncestors = ancestors.filter((ancestor) =>
    SESSION_UUID_RE.test(ancestor),
  );
  if (!uuidAncestors.length || !SESSION_ID_RE.test(id)) return;
  const now = Date.now();
  if (deadLineage.size >= SESSION_STORE_PRUNE_THRESHOLD) {
    for (const [key, entry] of deadLineage) {
      if (entry.expiresAt < now) deadLineage.delete(key);
    }
  }
  deadLineage.delete(id);
  while (deadLineage.size >= SESSION_DEAD_LINEAGE_MAX) {
    const oldest = deadLineage.keys().next().value;
    if (oldest === undefined) break;
    deadLineage.delete(oldest);
  }
  deadLineage.set(id, {
    ancestors: uuidAncestors,
    expiresAt: now + SESSION_TTL_MS,
  });
}

function deadLineageAncestors(id: string | undefined | null): string[] {
  if (!id) return [];
  const entry = deadLineage.get(id);
  if (!entry) return [];
  if (entry.expiresAt < Date.now()) {
    deadLineage.delete(id);
    return [];
  }
  return [...entry.ancestors];
}

/** Xóa record + nhớ lineage vào registry dot-2762. Mọi đường xóa record qua đây. */
function removeRecord(id: string): SessionRecord | undefined {
  const rec = store.get(id);
  if (!rec) return undefined;
  store.delete(id);
  rememberDeadLineage(id, rec.ancestors);
  return rec;
}

export function createSession(
  operator: OperatorModel,
  origin: 'sso' | 'direct' = 'direct',
  lineage?: {
    predecessorId?: string | null;
    /** Ancestors của predecessor chụp TRƯỚC khi destroy nó (rotation). */
    ancestors?: string[];
  },
): { id: string; expiresAt: number } {
  const id = randomUUID();
  const now = Date.now();
  if (store.size >= SESSION_STORE_PRUNE_THRESHOLD) {
    for (const [key, rec] of store) {
      if (rec.expiresAt < now) removeRecord(key);
    }
  }
  const expiresAt = now + SESSION_TTL_MS;
  // dot-2750: chỉ id cookie-safe mới vào lineage (id rác trình kèm
  // không phình record); predecessor còn trong store thì kế thừa
  // ancestors của nó, caller rotation đã destroy predecessor thì
  // truyền ancestors chụp trước qua lineage.ancestors. dot-2762:
  // predecessor đã chết (grace/idle) thì kế thừa từ lineage
  // registry, phiên mint thay không mất chuỗi tổ tiên cũ.
  const predecessorId = lineage?.predecessorId;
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
          .filter((ancestor) => SESSION_ID_RE.test(ancestor))
          .slice(0, SESSION_LINEAGE_MAX)
      : [];
  store.set(id, {
    operator: cloneOperator(operator),
    expiresAt,
    cookieIssuedAt: now,
    origin,
    ssoCheckedAt: origin === 'sso' ? now : 0,
    ssoLastOkAt: origin === 'sso' ? now : 0,
    ancestors,
  });
  return { id, expiresAt };
}

/**
 * dot-2750: ancestors của record còn trong store (bản clone) để
 * caller rotation chụp lineage TRƯỚC khi destroy predecessor rồi
 * truyền vào createSession — destroy xong record mất, chuỗi
 * adopt -> rotation -> logout id gốc vẫn truy được hậu duệ.
 */
export function sessionAncestors(
  id: string | undefined | null,
): string[] {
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
  id: string | undefined | null,
  intervalMs: number,
): boolean {
  if (!id) return false;
  const rec = store.get(id);
  if (!rec || rec.origin !== 'sso') return false;
  if (rec.expiresAt < Date.now()) { removeRecord(id); return false; }
  return Date.now() - rec.ssoCheckedAt >= intervalMs;
}

/**
 * dot-2670: session gốc-SSO đã quá grace kể từ lần validate SSO thành
 * công gần nhất chưa. Chỉ session 'sso' mới có grace; 'direct' danh
 * tính tường minh không phụ thuộc SSO nên luôn false.
 */
export function sessionSsoGraceExpired(
  id: string | undefined | null,
  graceMs: number,
): boolean {
  if (!id) return false;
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
  id: string | undefined | null,
): boolean {
  if (!id) return false;
  const rec = store.get(id);
  if (!rec) return false;
  if (rec.expiresAt < Date.now()) { removeRecord(id); return false; }
  rec.ssoCheckedAt = Date.now();
  return true;
}

/**
 * dot-2639: refresh operator tại chỗ khi revalidate SSO cùng danh tính
 * (vai trò/org/tên mới từ Redis như GetCurrent gốc đọc mỗi request) —
 * giữ nguyên id/cookie, slide expiry như getSession. Session đã chết
 * -> false, không hồi sinh.
 */
export function updateSessionOperator(
  id: string | undefined | null,
  operator: OperatorModel,
): boolean {
  if (!id) return false;
  const rec = store.get(id);
  if (!rec) return false;
  if (rec.expiresAt < Date.now()) { removeRecord(id); return false; }
  rec.operator = cloneOperator(operator);
  rec.expiresAt = Date.now() + SESSION_TTL_MS;
  rec.ssoCheckedAt = Date.now();
  rec.ssoLastOkAt = Date.now();
  return true;
}

/** Lấy session + sliding expiry. Trả null nếu không có/hết hạn. */
export function getSession(id: string | undefined | null): OperatorModel | null {
  if (!id) return null;
  const rec = store.get(id);
  if (!rec) return null;
  if (rec.expiresAt < Date.now()) { removeRecord(id); return null; }
  rec.expiresAt = Date.now() + SESSION_TTL_MS;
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
  tombstones.set(id, now + SESSION_TOMBSTONE_TTL_MS);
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

export function destroySession(
  id: string | undefined | null,
  options?: { tombstone?: boolean },
): void {
  if (!id) return;
  // dot-2762: record đã mất trước (grace/idle) thì ancestors lấy
  // từ lineage registry — logout/login trình id đã chết vẫn hủy
  // anh-em chia sẻ tổ tiên UUID như khi record còn sống.
  const ancestors = store.get(id)?.ancestors ?? deadLineageAncestors(id);
  removeRecord(id);
  if (options?.tombstone) destroyFamily(id, ancestors);
}

/** dot-2732: id đã bị destroy tường minh trong cửa sổ tombstone chưa. */
export function sessionTombstoned(id: string | undefined | null): boolean {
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
 * xóa đồng bộ trong một lượt JS (không await chen giữa) nên không
 * còn cửa sổ TOCTOU trước createSession ngay sau đó ở caller.
 */
export function destroySessionIfAlive(
  id: string | undefined | null,
  options?: { tombstone?: boolean },
): boolean {
  if (!id) return false;
  const rec = store.get(id);
  if (!rec) return false;
  removeRecord(id);
  const alive = rec.expiresAt >= Date.now();
  // dot-2744: chỉ tombstone khi thật sự consume record còn sống để
  // rotation đổi danh tính; record đã hết hạn thì caller fail-closed
  // không mint, id đó vẫn adopt lại như hết hạn idle dot-2416.
  // dot-2756: hủy cả họ như destroySession — anh-em adopt song song
  // đang bay không gắn đè cookie phiên rotation mint ngay sau đây.
  if (alive && options?.tombstone) destroyFamily(id, rec.ancestors);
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
export function sessionAlive(id: string | undefined | null): boolean {
  if (!id) return false;
  const rec = store.get(id);
  if (!rec) return false;
  if (rec.expiresAt < Date.now()) { removeRecord(id); return false; }
  return true;
}

function secureAttr(): string {
  return process.env.NODE_ENV === 'production' ? '; Secure' : '';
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
  return `${SESSION_COOKIE}=${id}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secureAttr()}`;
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
export function refreshSessionCookieHeader(id: string | undefined | null): string | null {
  if (!id) return null;
  const rec = store.get(id);
  if (!rec) return null;
  const now = Date.now();
  if (rec.expiresAt < now) { removeRecord(id); return null; }
  rec.expiresAt = now + SESSION_TTL_MS;
  if (now - rec.cookieIssuedAt < SESSION_COOKIE_REFRESH_INTERVAL_MS) return null;
  rec.cookieIssuedAt = now;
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
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secureAttr()}`;
}
