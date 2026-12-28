import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { SSO_COOKIE, SESSION_COOKIE } from '@/lib/cookies';
import { clearSessionCookieHeader, createSessionPersisted, destroySessionPersisted, getSession, hydrateSession, persistSessionRecord, refreshSessionCookieHeader, sessionAlive, sessionAncestors, sessionCookieHeader, sessionSsoGraceExpired, sessionTombstoned, updateSessionOperator } from '@/lib/session';
import { SSO_REVALIDATE_GRACE_MS } from '@/lib/session-adopt';
import { resolveMustChangePasswordFlag } from '@/lib/authority';
import {
  MUST_CHANGE_PASSWORD_PATH,
  mergeMustChangePassword,
  operatorMustChangePassword,
  withMustChangePassword,
} from '@/lib/must-change-password';
import { adoptTargetFromRequest, validateSsoToken } from '@/lib/sso-adopt';
import {
  UA_LOGIN_TOKEN_HEADER,
  getUaLoginParam,
  isUaAccessTokenShape,
  resolveUaLoginTarget,
} from '@/lib/legacy-route-redirects';

/**
 * GET /api/auth/sso-adopt?next=/... — nhận phiên SSO .NET đã đăng nhập
 * (dot-95, UALogin). Chỉ THÊM route này; luồng login trực tiếp
 * (/api/auth/login) và session BFF giữ nguyên.
 *
 * - Đã có session BFF → 302 về đích ngay, trừ khi cookie SSO validate
 *   ra danh tính KHÁC (dot-2515, UALogin gốc: phiên hiện tại trùng
 *   token thì giữ, token khác hợp lệ thì AddCurrent thay danh tính) —
 *   đổi người ở SSO không còn bị portal giữ danh tính cũ theo sliding.
 *   Cookie SSO hết hạn/bị đá/thiếu thì giữ session BFF trong grace
 *   dot-2670/2676 (login trực tiếp không bị đá vì cookie SSO cũ);
 *   session gốc-SSO quá grace kể từ lần validate OK gần nhất thì hủy
 *   + về login như guard getOrAdoptSession — gọi thẳng route này lặp
 *   lại không còn là đường sliding vô hạn lách grace. Cùng danh tính
 *   thì refresh operator + mốc validate OK tại chỗ (giữ id).
 * - Không có cookie SSO → 302 về /login?next=... (đăng nhập bằng form).
 * - Cookie SSO hợp lệ (Redis `OHIS:<token>` còn sống, không SIDELINED) →
 *   mint session BFF từ OperatorModel đầy đủ, Set-Cookie, 302 về đích.
 * - Token hết hạn/bị đá/Redis lỗi → 302 về /login?next=... (không 500,
 *   người dùng vẫn đăng nhập trực tiếp được).
 * - dot-2738: id BFF đã trình bị destroy tường minh (tombstone
 *   dot-2732: logout/return-sso-home/login rotation) thì không mint
 *   hồi sinh ở route này — kiểm trước validate (không chạm Redis
 *   cho request đã đăng xuất) và sau await (destroy song song trong
 *   lúc validate); về login + xóa cookie chết để điều hướng tươi
 *   sau đó adopt lại từ SSO như thiết kế. Destroy thường/grace/
 *   record chết idle không tombstone vẫn mint như dot-2676/2416.
 * - dot-2744: replace đổi danh tính tombstone id bị thay như login
 *   rotation — request đang bay trình id cũ + token người cũ
 *   không mint lại danh tính cũ ghi đè cookie người mới.
 * - dot-2750: phiên mint mang lineage id đã trình — destroy tường
 *   minh id tổ tiên (logout trình id cũ) hủy cả phiên hậu duệ này.
 * - dot-2767 (X-06): hydrate session/tombstone từ Redis trước khi
 *   quyết (restart/instance khác), mint/hủy qua bản persisted
 *   fail-closed khi Redis lỗi, absolute cap 12h kế thừa khi adopt
 *   cùng danh tính, đổi danh tính reset cap.
 *
 * Location TƯƠNG ĐỐI (`/`, `/login?...`) — Next.js 15.5.4 suy host
 * `localhost` cho req.url/redirect (N-01); Location tuyệt đối sẽ đẩy
 * browser sang `localhost` và làm mất cookie host-bound 127.0.0.1.
 * Location tương đối được browser giải theo URL hiện tại (127.0.0.1) nên
 * cookie SSO + session BFF còn nguyên.
 */
function redirectTo(location: string, setCookie?: string): NextResponse {
  // dot-2684: 302 mang Set-Cookie phiên (mint/xóa/refresh) không
  // được cache trung gian giữ lại — no-store như return-sso-home.
  const headers: Record<string, string> = {
    Location: location,
    'Cache-Control': 'no-store',
    // dot-2962: request UALogin mang access_token trên URL — không
    // để URL đó thành Referer của trang đích/tài nguyên của nó.
    'Referrer-Policy': 'no-referrer',
  };
  if (setCookie) headers['Set-Cookie'] = setCookie;
  return new NextResponse(null, { status: 302, headers });
}

/** Cùng một người? Ưu tiên UserId khi cả hai có, else UserCode. */
function sameIdentity(
  a: { userId?: string | null; userCode?: string | null },
  b: { userId?: string | null; userCode?: string | null },
): boolean {
  if (a.userId && b.userId) return a.userId === b.userId;
  return Boolean(a.userCode && b.userCode && a.userCode === b.userCode);
}

export async function GET(req: NextRequest) {
  // dot-2962 (r168 X-34): đường UALogin cũ đáp host Next sau xóa
  // MVC — middleware rewrite /Login/UALogin?access_token=…&
  // returnUrl=… sang đây, token qua header nội bộ (ghi đè client),
  // đích đã map qua x-adopt-next. Gọi thẳng route kèm
  // ?access_token=&returnUrl= cũng cùng hợp đồng gốc. Token trình
  // tường minh thắng cookie SSO (tile SSO là ý định đổi danh tính
  // như AddCurrent gốc; cookie host-only nên khác host không có
  // cookie, access_token là kênh duy nhất). Token trình mà sai
  // dạng GUID -> không validate, không rơi xuống cookie (gốc:
  // token hỏng -> trang Login), session BFF còn sống vẫn giữ theo
  // keepCurrentOrLogin. Đích không bao giờ chứa access_token
  // (resolveUaLoginTarget cắt + chặn /Login/<action>).
  const uaTokenHeader = req.headers.get(UA_LOGIN_TOKEN_HEADER);
  // dot-2967: khóa query case-insensitive như binding MVC gốc;
  // '' (trùng giá trị khác nhau) là presented-nhưng-hỏng, không
  // rơi xuống URL thô/cookie.
  const uaTokenQuery =
    getUaLoginParam(req.nextUrl.searchParams, 'access_token') ??
    (() => {
      try {
        return getUaLoginParam(new URL(req.url).searchParams, 'access_token');
      } catch {
        return null;
      }
    })();
  const uaTokenPresented = uaTokenHeader !== null || uaTokenQuery !== null;
  const uaToken = uaTokenHeader ?? uaTokenQuery;
  const returnUrl =
    getUaLoginParam(req.nextUrl.searchParams, 'returnUrl') ??
    (() => {
      try {
        return getUaLoginParam(new URL(req.url).searchParams, 'returnUrl');
      } catch {
        return null;
      }
    })();
  // returnUrl chỉ có nghĩa trong hợp đồng UALogin (đi cùng
  // access_token); adopt thường từ deep link trang có query
  // returnUrl riêng của trang không bị chiếm đích.
  const target =
    returnUrl !== null && uaTokenPresented && uaTokenHeader === null
      ? resolveUaLoginTarget(returnUrl)
      : adoptTargetFromRequest(req);
  const loginLocation = `/login?next=${encodeURIComponent(target)}`;
  const sessionId = req.cookies.get(SESSION_COOKIE)?.value;
  await hydrateSession(sessionId);
  const current = getSession(sessionId);
  const rawSsoToken = req.cookies.get(SSO_COOKIE)?.value;
  // dot-2676: token toàn khoảng trắng tính như thiếu cookie SSO.
  const ssoToken = uaTokenPresented
    ? isUaAccessTokenShape(uaToken)
      ? uaToken
      : undefined
    : rawSsoToken?.trim()
      ? rawSsoToken
      : undefined;

  // dot-2676: nhánh không validate OK được (thiếu cookie/SSO chết/
  // lỗi) dùng cùng grace với guard: session direct hoặc gốc-SSO trong
  // grace thì giữ + refresh Max-Age dot-2390; gốc-SSO quá grace thì
  // hủy + xóa cookie + về login; không session thì về login.
  const keepCurrentOrLogin = async (): Promise<NextResponse> => {
    if (!current) return redirectTo(loginLocation);
    // dot-2726: current chụp trước await validate — record bị
    // destroy song song trong lúc await (logout/đổi người) thì
    // grace-check trên record đã mất trả false và route vẫn 302
    // về đích như phiên còn sống. Chỉ giữ khi record còn sống
    // tại thời điểm trả response; đã mất -> login + xóa cookie
    // chết như nhánh quá grace. (Validate OK vẫn mint từ token
    // đã trình theo dot-2676 trừ id tombstoned dot-2738, không
    // qua nhánh này.)
    if (!sessionAlive(sessionId)) {
      return redirectTo(loginLocation, clearSessionCookieHeader());
    }
    if (sessionSsoGraceExpired(sessionId, SSO_REVALIDATE_GRACE_MS)) {
      await destroySessionPersisted(sessionId);
      return redirectTo(loginLocation, clearSessionCookieHeader());
    }
    return redirectTo(
      target,
      refreshSessionCookieHeader(sessionId) ?? undefined,
    );
  };

  // dot-2738: id đã trình bị destroy tường minh trước đó thì
  // fail-closed ngay, không validate (validate còn refresh TTL
  // phiên SSO cho request đã đăng xuất) và không mint hồi sinh;
  // xóa cookie chết để điều hướng tươi adopt lại được. Không trình
  // id (cookie đã xóa sau logout) không tombstone, giữ nguyên.
  if (sessionTombstoned(sessionId)) {
    return redirectTo(loginLocation, clearSessionCookieHeader());
  }
  if (!ssoToken) return await keepCurrentOrLogin();
  try {
    const operator = await validateSsoToken(ssoToken);
    if (!operator) return await keepCurrentOrLogin();
    // dot-2738: destroy tường minh song song trong lúc await
    // validate (logout/return-sso-home/login rotation) — mint ở
    // dưới (kể cả rơi từ nhánh cùng-người update thất bại) sẽ ghi
    // đè cookie xóa và hồi sinh phiên đã đăng xuất. dot-2767: kiểm
    // cả tombstone phía Redis (logout ở instance khác).
    await hydrateSession(sessionId);
    if (sessionTombstoned(sessionId)) {
      return redirectTo(loginLocation, clearSessionCookieHeader());
    }
    // dot-2887 (review158 X-26 propagation): cờ must-change merge
    // snapshot + enrich authoritative trước mọi mint/refresh —
    // snapshot absent không xóa cờ true hiện tại, enrich boolean
    // thắng snapshot thiếu cờ (r157 session None). Phiên hạn chế
    // redirect thẳng /doi-mat-khau thay vì đích gốc.
    const merged = mergeMustChangePassword(
      current && sameIdentity(current, operator) ? current : null,
      operator,
    );
    const authoritative = await resolveMustChangePasswordFlag(merged);
    const resolvedOperator =
      typeof authoritative === 'boolean'
        ? withMustChangePassword(merged, authoritative)
        : merged;
    const effectiveTarget = operatorMustChangePassword(resolvedOperator)
      ? MUST_CHANGE_PASSWORD_PATH
      : target;
    await hydrateSession(sessionId);
    if (sessionTombstoned(sessionId)) {
      return redirectTo(loginLocation, clearSessionCookieHeader());
    }
    if (current && sameIdentity(current, operator)) {
      // dot-2676: refresh operator (vai trò/org mới) + mốc validate
      // OK tại chỗ, giữ id — trước đây giữ operator cũ và grace vẫn
      // tính từ mốc mint/revalidate cũ nên đá oan sau validate OK ở
      // route này. Record mất trong lúc await thì rơi xuống mint mới
      // từ token SSO hợp lệ đã trình — trừ destroy tường minh đã bị
      // cổng tombstone dot-2738 ở trên chặn trước khi tới đây.
      if (updateSessionOperator(sessionId, resolvedOperator)) {
        // dot-2767: operator mới phải bền Redis mới giữ phiên;
        // ghi lỗi -> hủy + về login fail-closed.
        if (!(await persistSessionRecord(sessionId))) {
          await destroySessionPersisted(sessionId);
          return redirectTo(loginLocation, clearSessionCookieHeader());
        }
        return redirectTo(
          effectiveTarget,
          refreshSessionCookieHeader(sessionId) ?? undefined,
        );
      }
    }
    // Chưa có session, hoặc SSO là người khác (UALogin AddCurrent thay
    // danh tính): hủy session cũ trước khi mint session mới.
    // dot-2744: tombstone id bị thay (xem doc đầu file); current
    // cùng danh tính mà update thất bại thì record đã mất, tombstone
    // id cũ vẫn chỉ chặn request đang bay trình id đó trong 60s,
    // browser nhận id mới ngay ở response này.
    const ancestors = sessionAncestors(sessionId);
    if (
      current &&
      !(await destroySessionPersisted(sessionId, { tombstone: true }))
    ) {
      return redirectTo(loginLocation, clearSessionCookieHeader());
    }
    const session = await createSessionPersisted(resolvedOperator, 'sso', {
      predecessorId: sessionId,
      ancestors,
      // Đổi danh tính là xác thực mới reset cap; cùng danh tính
      // mint lại (record mất) kế thừa cap predecessor.
      resetAbsoluteCap: Boolean(current && !sameIdentity(current, operator)),
    });
    if (!session) {
      return redirectTo(loginLocation, clearSessionCookieHeader());
    }
    return redirectTo(
      effectiveTarget,
      sessionCookieHeader(session.id, session.expiresAt),
    );
  } catch (e) {
    // Lỗi bất ngờ (Redis sập...) — về form login, không crash luồng;
    // session BFF còn sống thì giữ nguyên như nhánh SSO chết ở trên.
    console.error('[sso-adopt] failed:', friendlyErrorMessage(e, 'unknown'));
    return await keepCurrentOrLogin();
  }
}
