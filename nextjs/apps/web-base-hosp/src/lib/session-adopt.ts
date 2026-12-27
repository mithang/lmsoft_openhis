import type { OperatorModel } from '@his-next/shared-types';
import { SSO_COOKIE } from './cookies';
import {
  SESSION_COOKIE,
  createSessionPersisted,
  destroySessionIfAlive,
  destroySessionPersisted,
  flushSessionStore,
  getSession,
  hydrateSession,
  markSessionSsoChecked,
  persistSessionRecord,
  sessionAncestors,
  sessionCookieHeader,
  sessionStoreWriteSeq,
  sessionSsoGraceExpired,
  sessionSsoRevalidationDue,
  sessionTombstoned,
  updateSessionOperator,
  withSessionRefresh,
} from './session';
import { resolveMustChangePasswordFlag } from './authority';
import {
  mergeMustChangePassword,
  withMustChangePassword,
} from './must-change-password';
import { validateSsoToken } from './sso-adopt';

/**
 * dot-2416: BFF tự adopt lại khi session BFF hết hạn nhưng phiên SSO .NET
 * còn sống.
 *
 * Bối cảnh: session BFF và phiên SSO Redis đều sliding 30 phút, nhưng hai
 * mốc không luôn trùng nhau — người dùng hoạt động ở cổng SSO/cổng khác
 * thì Redis `OHIS:<token>` được gia hạn trong khi web-base-hosp idle quá
 * 30 phút (hoặc BFF restart mất store in-memory, residual X-06). Trước
 * dot-2416 chỉ điều hướng page khi cookie BFF đã mất hẳn mới qua
 * middleware rewrite sso-adopt; cookie BFF còn nhưng record server đã hết
 * hạn thì page bị đá về /login (requireOperator) và BFF trả 401 dù cookie
 * SSO còn sống — không giống gốc .NET (OperatorProvider.GetCurrent đọc
 * Redis mỗi request, UALogin mint lại phiên từ token Redis còn hiệu lực).
 *
 * Helper này giữ nguyên kiến trúc SSO (SSO 5208/BaseAPI/Redis là nguồn
 * auth duy nhất, không tạo auth mới, không nới bảo mật):
 * - Session BFF còn sống -> dùng luôn (sliding như getSession), không
 *   chạm Redis.
 * - Session BFF chết/thiếu + có cookie SSO -> validate đúng đường
 *   sso-adopt hiện có (validateSsoToken: đọc `OHIS:<token>`, từ chối
 *   SIDELINED/thiếu UserId+UserCode, refresh TTL Redis 30 phút). Hợp lệ
 *   mới mint session BFF mới (id ngẫu nhiên mới, không hồi sinh id cũ)
 *   và trả Set-Cookie để caller gắn vào response.
 * - Không cookie SSO / SSO hết hạn/bị đá/Redis lỗi -> null, caller giữ
 *   nguyên 401/login như cũ.
 *
 * Caller: GET /api/auth/session, base-bff dispatch (kèm nhánh parse lỗi
 * của baseBffPost), requireOperator (RSC) và từ dot-2418 thêm 19 BFF
 * route ngoài base dispatch có guard ngay trong route (connection-status,
 * danh-muc/chan-doan|khu-benh|khu-theo-khoa|nhom-thu-phi|thu-phi(+[sfxmCode])|
 * thuoc(+[ypCode])|vat-tu, doi-mat-khau, drug-formulations, drug-usage,
 * hosp/notice, hosp/suppliers, menu, noi-tru/benh-nhan, thong-bao,
 * visit-num). dot-2519 (X-05) đóng residual còn lại: 11 route trước đây
 * guard qua helper getCatalogOperator/getUsersOperator/getStaffOperator
 * (applications, co-so, danh-muc/bac-si-theo-chuc-vu|chuc-vu|dan-toc|
 * khoa|quoc-tich, tu-dien, nguoi-dung(+[account]), to-chuc/nhan-vien)
 * nay guard thẳng qua helper này + applySessionCookie mọi response sau
 * guard, và middleware cho /api/* thiếu cookie BFF nhưng có cookie SSO
 * qua tới guard lớp 2 (thiếu cả hai vẫn 401; page giữ rewrite
 * sso-adopt/login). dot-2639 (review114): helper get*Operator chết đã
 * xóa khỏi catalog/users/staff; session gốc-SSO còn sống được
 * revalidate danh tính throttle 60s ở mọi guard (SSO đổi người thì
 * thay danh tính như dot-2515, không chờ cookie BFF mất mới qua
 * sso-adopt). Residual store in-memory X-06 cũ đã đóng ở dot-2767
 * (Redis bền qua restart, xem cuối doc này); promote PASS vẫn cần
 * live-check restart thật của parent/web-checker. SIDELINED vẫn không phân
 * biệt được với SSO hết hạn/lỗi Redis trong validateSsoToken (null),
 * nhưng từ dot-2670 phiên gốc-SSO chỉ sống tiếp trong grace hữu hạn
 * SSO_REVALIDATE_GRACE_MS kể từ lần validate OK gần nhất rồi
 * fail-closed, không sliding vô hạn khi SSO đã bị đá. dot-2676 đóng
 * đường lách còn lại: thiếu/trắng cookie SSO cũng tính grace như SSO
 * chết, record bị destroy trong lúc await revalidate thì null (không
 * hồi sinh), và route sso-adopt dùng cùng grace/refresh mốc OK.
 * dot-2720 đóng nhánh khác-người còn sót của race đó (destroy trong
 * lúc await + SSO người khác hợp lệ vẫn mint hồi sinh sau logout)
 * và ép no-store khi applySessionCookie/withSessionRefresh gắn
 * Set-Cookie adopt/refresh vào response BFF thường. dot-2726:
 * grace đã hết thì ép revalidate ngay bất kể throttle 60s (trước
 * đây validate chết sát cuối grace làm grace bị kéo dài tới ~60s
 * quá hạn mà không kiểm lại). dot-2732: nhánh adopt mint-sau-await
 * chặn id đã destroy tường minh (tombstone logout/return-sso-home/
 * login rotation ở session.ts) — request đang bay không hồi sinh
 * phiên sau đăng xuất; không trình id/hết hạn idle vẫn adopt.
 * dot-2738: hai đường cấp Set-Cookie còn lách tombstone đó cũng
 * fail-closed — route sso-adopt kiểm tombstone trước/sau validate
 * trước khi mint, applySessionCookie không gắn adopted header
 * chụp lúc guard nếu id adopt đã tombstoned lúc gắn. dot-2744:
 * rotation đổi danh tính qua SSO tombstone id bị thay như login
 * rotation (cả guard lẫn route sso-adopt) — request đang bay
 * trình id cũ + token người cũ không mint lại danh tính cũ ghi
 * đè cookie người mới; hủy vì grace vẫn không tombstone.
 * dot-2750: phiên mint thay id đã trình mang lineage tổ tiên —
 * logout/login rotation/return-sso-home trình id cũ (cookie jar
 * chưa nhận id mới) destroy tường minh là hủy + tombstone cả hậu
 * duệ, applySessionCookie không gắn Set-Cookie hồi sinh sau đăng
 * xuất; destroy thường/grace không chạm hậu duệ. dot-2756: adopt
 * song song từ cùng id chết mint phiên anh-em — destroy tường
 * minh một anh-em hủy cả họ chia sẻ tổ tiên UUID (session.ts),
 * anh-em đang bay không gắn đè cookie xóa/cookie người mới.
 * dot-2762: destroyFamily tombstone cả tổ tiên UUID (adopt đang
 * bay trình id tổ tiên không mint hồi sinh sau logout trình hậu
 * duệ) + lineage registry nhớ ancestors record đã xóa grace/idle
 * (destroy tường minh trình id đã chết vẫn hủy cả họ, adopt trình
 * id đã chết kế thừa đủ chuỗi tổ tiên). dot-2767 (X-06): guard hydrate session từ
 * Redis trước khi tin cookie (restart/instance khác, cả phiên
 * direct không SSO), mint/hủy qua bản persisted fail-closed khi
 * Redis lỗi, absolute cap 12h kế thừa khi adopt cùng danh tính.
 */
export interface SessionResolution {
  operator: OperatorModel;
  /** Set-Cookie session BFF mới khi vừa adopt từ SSO; null khi dùng session cũ. */
  adoptedCookieHeader: string | null;
  /**
   * dot-2865 (X-26): id phiên BFF hiện hành (id trình kèm khi dùng
   * phiên cũ, id mới khi vừa adopt) để đường tự đổi mật khẩu xóa
   * cờ must-change đúng record — cookie trình kèm lúc adopt là id
   * cũ đã chết, xóa theo cookie sẽ trượt phiên mới.
   */
  sessionId?: string;
}

type CookieReader = {
  cookies?: { get(name: string): { value: string } | undefined };
};

/**
 * dot-2639: khoảng throttle revalidate danh tính SSO cho session
 * gốc-SSO còn sống. 60 giây khớp nhịp refresh cookie dot-2390: đổi
 * người ở SSO được nhận trong ≤60s (gốc GetCurrent đọc Redis mỗi
 * request; throttle tránh cộng độ trễ/timeout Redis vào mọi BFF call
 * và tránh expire Redis liên tục), Redis sập cũng chỉ chậm 1
 * request/phút/session thay vì mọi request.
 */
export const SSO_REVALIDATE_INTERVAL_MS = 60 * 1000;

/**
 * dot-2670: grace tối đa session gốc-SSO được sống tiếp khi validate
 * SSO liên tục thất bại (SSO hết hạn/bị đá SIDELINED/Redis lỗi — vẫn
 * không phân biệt được, validateSsoToken gộp thành null). Trước đây
 * nhánh null giữ session BFF + sliding vô hạn: phiên đã bị đá ở SSO
 * vẫn dùng portal mãi miễn còn hoạt động, lệch gốc GetCurrent (đọc
 * Redis mỗi request, SIDELINED là mất phiên ngay). Grace 5 phút
 * (= 5 nhịp throttle) đủ qua chớp tắt Redis/restart ngắn mà không đá
 * người đang dùng, nhưng chặn sliding vô hạn: quá grace kể từ lần
 * validate OK gần nhất thì hủy session BFF, caller về 401/login như
 * phiên SSO đã chết thật. Redis sập dài hơn grace thì SSO 5208 cũng
 * không login/adopt được nên fail-closed là nhất quán, không mất thêm.
 */
export const SSO_REVALIDATE_GRACE_MS = 5 * 60 * 1000;

/**
 * dot-2670: validateSsoToken có thể throw trước khối try của nó (vd
 * redisClient() thiếu REDIS_URL) — guard không được nổ 500 vì cấu
 * hình/hạ tầng Redis; throw coi như validate thất bại (null) và đi
 * đúng đường fail-closed/grace như SSO chết.
 */
async function safeValidateSsoToken(
  token: string,
): Promise<OperatorModel | null> {
  try {
    return await validateSsoToken(token);
  } catch {
    return null;
  }
}

/** Cùng một người? Ưu tiên UserId khi cả hai có, else UserCode (dot-2515). */
function sameIdentity(
  a: { userId?: string | null; userCode?: string | null },
  b: { userId?: string | null; userCode?: string | null },
): boolean {
  if (a.userId && b.userId) return a.userId === b.userId;
  return Boolean(a.userCode && b.userCode && a.userCode === b.userCode);
}

/**
 * dot-2887 (review158 X-26 propagation): operator SSO sắp vào
 * session BFF phải mang cờ must-change tường minh — merge
 * snapshot với cờ hiện tại (absent không xóa true, xem
 * must-change-password) rồi enrich authoritative
 * BuildLoginStatusOpr ghi đè khi backend trả boolean (snapshot
 * Redis mint trước deploy dot-2865 thiếu cờ, r157 DB=1 mà
 * session None). Enrich undefined giữ kết quả merge.
 */
async function withResolvedMustChangeFlag(
  current: OperatorModel | null,
  incoming: OperatorModel,
): Promise<OperatorModel> {
  const merged = mergeMustChangePassword(current, incoming);
  const authoritative = await resolveMustChangePasswordFlag(merged);
  return typeof authoritative === 'boolean'
    ? withMustChangePassword(merged, authoritative)
    : merged;
}

export async function getOrAdoptSession(
  req: CookieReader,
): Promise<SessionResolution | null> {
  const sessionId = req.cookies?.get(SESSION_COOKIE)?.value;
  // dot-2767: hydrate từ Redis (restart/cache miss) + kiểm
  // tombstone/dead phía store cho cache hit trước khi tin cookie.
  await hydrateSession(sessionId);
  const operator = getSession(sessionId);
  const rawSsoToken = req.cookies?.get(SSO_COOKIE)?.value;
  // dot-2676: token toàn khoảng trắng là không có token (validate gốc
  // IsNullOrWhiteSpace) — tính như thiếu cookie ở mọi nhánh dưới.
  const ssoToken = rawSsoToken?.trim() ? rawSsoToken : undefined;
  if (operator) {
    // dot-2676: session gốc-SSO mà cookie SSO đã mất (bị xóa/hết hạn
    // phía browser/SSO logout xóa cookie) trước đây không revalidate
    // nên sliding vô hạn, lách grace dot-2670. Thiếu token cũng là
    // "không validate OK được" như SSO chết: trong grace kể từ lần OK
    // gần nhất thì giữ (không chạm Redis), quá grace hủy + null như
    // GetCurrent gốc không token -> null. Session direct: grace luôn
    // false nên giữ nguyên danh tính tường minh.
    if (
      !ssoToken &&
      sessionSsoGraceExpired(sessionId, SSO_REVALIDATE_GRACE_MS)
    ) {
      await destroySessionPersisted(sessionId);
      return null;
    }
    // dot-2639 (X-04/X-09 residual): session gốc-SSO còn sống + có
    // cookie SSO + quá throttle -> revalidate danh tính như UALogin
    // dot-2515 nhưng ở MỌI guard, không chỉ route sso-adopt (middleware
    // chỉ rewrite sang đó khi cookie BFF thiếu, nên trước đây SSO đổi
    // người mà cookie BFF còn thì portal giữ danh tính cũ theo sliding
    // vô hạn). Khác người hợp lệ -> hủy cũ mint mới; cùng người ->
    // refresh operator tại chỗ (vai trò/org mới); SSO chết/bị đá/lỗi
    // Redis -> giữ session BFF như dot-2515 (validateSsoToken gộp
    // SIDELINED/hết hạn/lỗi thành null nên không phân biệt được để đá
    // phiên — residual trung thực, không tự nới/chặt hơn bằng đoán).
    // Session login trực tiếp (origin direct) không revalidate: danh
    // tính tường minh không bị cookie SSO cũ giành phiên.
    // dot-2726: grace đã hết thì ép revalidate ngay, không chờ
    // throttle — validate chết ở mốc sát cuối grace (checkedAt
    // mới) trước đây làm các request quá grace nhưng chưa due
    // vẫn trả operator + sliding tới ~60s quá hạn grace dot-2670.
    // Ép validate thay vì hủy thẳng: SSO đã hồi phục thì nhánh
    // cùng/khác người ở dưới cứu phiên + gia hạn mốc OK, vẫn chết
    // thì nhánh null hủy + fail-closed như cũ. Session direct
    // grace luôn false nên không đổi.
    if (
      ssoToken &&
      (sessionSsoRevalidationDue(sessionId, SSO_REVALIDATE_INTERVAL_MS) ||
        sessionSsoGraceExpired(sessionId, SSO_REVALIDATE_GRACE_MS))
    ) {
      const ssoOperator = await safeValidateSsoToken(ssoToken);
      // dot-2767: destroy tường minh ở instance khác trong lúc await
      // validate -> hydrate nạp tombstone + hủy cache, fail-closed
      // thay vì update/mark hồi sinh record đã logout.
      await hydrateSession(sessionId);
      if (sessionTombstoned(sessionId)) return null;
      if (!ssoOperator) {
        // dot-2670: trong grace thì giữ + throttle như dot-2639; quá
        // grace kể từ lần validate OK gần nhất thì fail-closed.
        if (sessionSsoGraceExpired(sessionId, SSO_REVALIDATE_GRACE_MS)) {
          await destroySessionPersisted(sessionId);
          return null;
        }
        // dot-2676: record bị destroy song song trong lúc await
        // (logout/đổi người/grace request khác) -> mark false ->
        // null, không trả operator cũ của session đã chết.
        if (!markSessionSsoChecked(sessionId)) return null;
        return { operator, adoptedCookieHeader: null, sessionId };
      }
      if (sameIdentity(operator, ssoOperator)) {
        // dot-2887: cờ must-change merge + enrich authoritative,
        // snapshot absent không xóa cờ true của phiên hiện tại.
        const resolvedOperator = await withResolvedMustChangeFlag(
          operator,
          ssoOperator,
        );
        if (sessionTombstoned(sessionId)) return null;
        // dot-2676: update false = record đã mất trong lúc await ->
        // null như trên, không hồi sinh phiên đã logout.
        if (!updateSessionOperator(sessionId, resolvedOperator)) return null;
        // dot-2767: operator mới (vai trò/org) phải bền Redis mới
        // tin; ghi lỗi -> hủy + null fail-closed (Redis vừa validate
        // OK nên đây là lỗi thật, không phải chớp tắt grace).
        if (!(await persistSessionRecord(sessionId))) {
          await destroySessionPersisted(sessionId);
          return null;
        }
        return { operator: resolvedOperator, adoptedCookieHeader: null, sessionId };
      }
      // dot-2720: nhánh khác-người là đường sót của race dot-2676 —
      // record bị destroy trong lúc await (logout song song) mà vẫn
      // mint mới thì Set-Cookie ghi đè cookie xóa của logout, phiên
      // hồi sinh với danh tính mới. Chỉ mint khi consume được
      // record cũ còn sống; đã mất -> null như nhánh cùng-người/
      // SSO-chết. (Route sso-adopt tường minh vẫn mint từ token đã
      // trình theo dot-2676, không đổi.)
      // dot-2744: tombstone id bị thay như login rotation dot-2732
      // — request đang bay trình id cũ + token SSO người cũ (Redis
      // người cũ còn sống) không rơi vào nhánh adopt mint lại
      // danh tính cũ ghi đè cookie người mới.
      // dot-2887: đổi người — cờ của người mới, không kế thừa
      // cờ người cũ; enrich authoritative TRƯỚC destroy để lỗi/
      // chậm enrich không để lại trạng thái đã hủy chưa mint.
      const resolvedOperator = await withResolvedMustChangeFlag(
        null,
        ssoOperator,
      );
      await hydrateSession(sessionId);
      if (sessionTombstoned(sessionId)) return null;
      const ancestors = sessionAncestors(sessionId);
      const seqBefore = sessionStoreWriteSeq();
      if (!destroySessionIfAlive(sessionId, { tombstone: true })) return null;
      // dot-2767: tombstone/hủy họ phải bền Redis mới mint danh tính
      // mới; ghi lỗi -> null fail-closed, không để phiên cũ hồi sinh
      // ở instance khác cạnh phiên mới. Đổi người = xác thực mới,
      // reset absolute cap.
      if (!(await flushSessionStore(seqBefore))) return null;
      const session = await createSessionPersisted(resolvedOperator, 'sso', {
        predecessorId: sessionId,
        ancestors,
        resetAbsoluteCap: true,
      });
      if (!session) return null;
      return {
        operator: resolvedOperator,
        adoptedCookieHeader: sessionCookieHeader(session.id, session.expiresAt),
        sessionId: session.id,
      };
    }
    return { operator, adoptedCookieHeader: null, sessionId };
  }
  if (!ssoToken) return null;
  // dot-2732: id trình kèm đã bị destroy tường minh (logout/
  // return-sso-home/login rotation) thì fail-closed, không adopt
  // hồi sinh phiên và không chạm Redis (validate còn refresh TTL
  // phiên SSO cho request đã đăng xuất). Kiểm lại sau await: logout
  // song song trong lúc validate cũng chặn mint + Set-Cookie ghi đè
  // cookie xóa. Không trình id (điều hướng tươi, cookie đã xóa)
  // hoặc record hết hạn idle/restart không tombstone thì adopt như
  // dot-2416; route sso-adopt tường minh vẫn mint từ token đã trình
  // theo dot-2676 trừ id tombstoned (cổng riêng dot-2738 ở route).
  if (sessionTombstoned(sessionId)) return null;
  const ssoOperator = await safeValidateSsoToken(ssoToken);
  if (!ssoOperator) return null;
  // dot-2767: kiểm lại tombstone phía Redis sau await (logout ở
  // instance khác trong lúc validate) trước khi mint.
  await hydrateSession(sessionId);
  if (sessionTombstoned(sessionId)) return null;
  // dot-2887: adopt tươi mang cờ tường minh + enrich (r157:
  // snapshot thiếu cờ làm session None, login không ép đổi).
  const resolvedOperator = await withResolvedMustChangeFlag(
    null,
    ssoOperator,
  );
  await hydrateSession(sessionId);
  if (sessionTombstoned(sessionId)) return null;
  const session = await createSessionPersisted(resolvedOperator, 'sso', {
    predecessorId: sessionId,
  });
  if (!session) return null;
  return {
    operator: resolvedOperator,
    adoptedCookieHeader: sessionCookieHeader(session.id, session.expiresAt),
    sessionId: session.id,
  };
}

/**
 * Gắn cookie session vào response sau guard: vừa adopt thì Set-Cookie id
 * mới (Max-Age=1800), dùng session cũ thì refresh Max-Age theo sliding
 * như dot-2390 (withSessionRefresh, throttle 60 giây). Response 401 của
 * guard KHÔNG bọc helper này.
 */
export function applySessionCookie<T extends { headers: Headers }>(
  req: CookieReader,
  resolution: SessionResolution,
  res: T,
): T {
  if (resolution.adoptedCookieHeader) {
    // dot-2720: cookie adopt gắn vào response BFF thường cũng phải
    // no-store như sso-adopt/auth route (dot-2684/2691) — không để
    // cache trung gian giữ id phiên mới kèm dữ liệu đã xác thực.
    // dot-2738: header chụp lúc guard có thể đã cũ khi route await
    // upstream xong — phiên vừa adopt bị destroy tường minh song
    // song (logout/return-sso-home/login rotation, tombstone
    // dot-2732) thì gắn Set-Cookie id đó ghi đè cookie xóa,
    // browser kẹt id tombstoned bị chặn adopt 60s dù SSO còn sống.
    // Id adopt đã tombstoned tại thời điểm gắn thì không gắn;
    // destroy thường/hết hạn không tombstone giữ nguyên hành vi cũ
    // (cookie id chết tự lành qua re-adopt dot-2416 ở request sau,
    // và header adopt không do store này mint vẫn gắn như dot-2670).
    // Response vẫn no-store như trên.
    res.headers.set('Cache-Control', 'no-store');
    const prefix = `${SESSION_COOKIE}=`;
    const adoptedId = resolution.adoptedCookieHeader.startsWith(prefix)
      ? resolution.adoptedCookieHeader.slice(prefix.length).split(';')[0]
      : '';
    if (!sessionTombstoned(adoptedId)) {
      // dot-2670: append, không ghi đè Set-Cookie route đã đặt trước.
      res.headers.append('Set-Cookie', resolution.adoptedCookieHeader);
    }
    return res;
  }
  return withSessionRefresh(req, res);
}
