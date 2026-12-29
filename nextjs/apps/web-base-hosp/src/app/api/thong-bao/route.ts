import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { catalogUnauthorized } from '@/lib/catalog';
import { hospApiUrl, productionIdentitySecretError } from '@/lib/env';
import {
  filterNoticeInboxToActiveGroups,
  getNoticeGroups,
  getNoticeInbox,
  NOTICE_INBOX_DISPLAY_LIMIT,
  projectNoticeGroupsForClient,
  projectNoticeItemsForClient,
  summarizeNotice,
} from '@/lib/notice';
import {
  canonicalNoticeHubKeyPart,
  createNoticeRateLimiter,
  MAX_NEGOTIATE_RESPONSE_LENGTH,
  NOTICE_NEGOTIATE_RATE_MAX,
  NOTICE_RATE_WINDOW_MS,
  NOTICE_READ_RATE_MAX,
  parseNegotiateResponseText,
} from '@/lib/notice-realtime';
import { mintNoticeHubTicket } from '@/lib/notice-hub-ticket';
import { organizeIdMissingResponse, sessionOrganizeId } from '@/lib/org-scope';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';

// dot-2810 (review146): hop tin (noi dung co the chua thong
// tin bệnh an) + connectionToken negotiate không được cache —
// applySessionCookie chi ep no-store khi gan cookie adopt/
// refresh (throttle co the bo qua), nen route tu dat trên moi
// response cua minh ke ca loi.
function noStoreJson(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}
function noStore<T extends { headers: Headers }>(res: T): T {
  res.headers.set('Cache-Control', 'no-store');
  return res;
}

/**
 * GET /api/thong-bao — nhóm thông báo + hộp tin THẬT qua WebAPI.Manage 8016
 * MsgQueue (app-token His.NextJS, dot-130 #143; probe-gate 2026-12-14:
 * GetNoticeGroup 3 nhóm AppId MRQC, NoticeQuery code 40004 hộp tin rỗng).
 * Session bắt buộc 401, upstream lỗi 502. OrganizeId chỉ từ session;
 * thiếu org -> 403 NO_ORGANIZE fail-closed (dot-2405 D3). Token ở server.
 *
 * POST /api/thong-bao — negotiate SignalR Core tới NoticeHub HOSP.API
 * (dot-2405 D5/X-16): BFF gọi POST {HOSP_API_URL}/signalr/negotiate?
 * negotiateVersion=1&user=&orgid=&appid= với identity từ session (client
 * không khai được user/org), trả {hubUrl, connectionToken, user, orgId,
 * appId} để browser mở WebSocket thẳng tới hub (xem lib/notice-realtime
 * + components/NoticeRealtime). Negotiate qua BFF vì HOSP.API không có
 * CORS cho fetch cross-origin; WebSocket không bị CORS chi phối.
 * Upstream hỏng/thiếu token -> 502, không token giả. Org lấy top-first
 * như /api/hosp/notice gửi, để khóa hub orgid|user khớp đích FindUser.
 */
// dot-2821: rate-limit doc nhom/hop tin theo org:user (xem
// lib/notice-realtime); module-level trong process BFF.
const readRateLimiter = createNoticeRateLimiter({
  max: NOTICE_READ_RATE_MAX,
  windowMs: NOTICE_RATE_WINDOW_MS,
});

export async function GET(req: NextRequest) {
  // dot-2418: guard adopt/sliding như base dispatch (dot-2416/2390) —
  // BFF hết hạn + SSO còn sống thì mint session mới, SSO chết/thiếu 401 trần;
  // mọi response sau guard bọc applySessionCookie (refresh Max-Age).
  const resolution = await getOrAdoptSession(req);
  if (!resolution) return noStore(catalogUnauthorized());
  // dot-2878 (review156 X-26 residual): phiên hạn chế must-change
  // chặn 403 trước validate/upstream (lib/must-change-password).
  const mustChange = mustChangeForbidden(req, resolution);
  if (mustChange) return mustChange;
  const operator = resolution.operator;
  try {
    // dot-2810: cung pham vi topOrganizeId nhu negotiate/send
    // (trước đây GET uu tien organizeId hiện tai nen nhom/hop
    // tin một co so, khoa hub/đích gui co so khác khi top khác
    // organize — 2 phiên không chung scope). Thiếu top thi
    // sessionOrganizeId fallback organize nhu cu.
    const rawOrganizeId = sessionOrganizeId(operator);
    if (!rawOrganizeId) return applySessionCookie(req, resolution, noStore(organizeIdMissingResponse()));
    // dot-2804 (review145): org đường doc cung canonical nhu
    // negotiate/send (dot-2761) — trước đây GET giu nguyên van
    // nen org NFD lệch OrganizeId NFC cua dong nhom (502 ca
    // trang) va org chua ":"/ky tu hong van gọi upstream với
    // danh tính không khop khoa hub orgId:usercode. Fail-
    // closed 403 INVALID_ORGANIZE nhu POST, không fallback
    // co so khác.
    const organizeId = canonicalNoticeHubKeyPart(rawOrganizeId);
    if (!organizeId) {
      return applySessionCookie(
        req,
        resolution,
        noStoreJson(
          {
            ok: false,
            kind: 'INVALID_ORGANIZE',
            error: 'Phiên đăng nhập có mã cơ sở không hợp lệ cho thông báo',
          },
          403,
        ),
      );
    }
    // dot-2791: hop tin lọc dung người nhan session (SQL
    // NoticeQuery không lọc Recipient) — thiếu/ma hong thi
    // 403 fail-closed nhu negotiate POST, không tra hop tin
    // cua người khác hay rong gia.
    // dot-2810: chi userCode la khoa hub/ma người nhan (xem GET).
  const rawUser = operator.userCode?.trim() || '';
    if (!rawUser) {
      return applySessionCookie(
        req,
        resolution,
        noStoreJson(
          { ok: false, kind: 'NO_USER', error: 'Phiên đăng nhập thiếu mã người dùng' },
          403,
        ),
      );
    }
    const user = canonicalNoticeHubKeyPart(rawUser);
    if (!user) {
      return applySessionCookie(
        req,
        resolution,
        noStoreJson(
          {
            ok: false,
            kind: 'INVALID_USER',
            error: 'Phiên đăng nhập có mã người dùng không hợp lệ cho thông báo',
          },
          403,
        ),
      );
    }
    // dot-2821: vuot tran doc -> 429 + Retry-After, không gọi
    // upstream MsgQueue (2 call/hit) thêm.
    const rate = readRateLimiter.check(`${organizeId}:${user}`, Date.now());
    if (!rate.allowed) {
      const limited = noStoreJson(
        {
          ok: false,
          kind: 'RATE_LIMITED',
          error: 'Tải thông báo quá thường xuyên, vui lòng thử lại sau',
        },
        429,
      );
      limited.headers.set(
        'Retry-After',
        String(Math.max(1, Math.ceil(rate.retryAfterMs / 1000))),
      );
      return applySessionCookie(req, resolution, limited);
    }
    const [groups, rawInbox] = await Promise.all([
      getNoticeGroups(organizeId),
      getNoticeInbox(organizeId, user),
    ]);
    // dot-2791: an tin cua nhom da xóa mem (SQL không lọc b.zt).
    const inbox = filterNoticeInboxToActiveGroups(rawInbox, groups);
    const summary = summarizeNotice(groups, inbox);
    return applySessionCookie(req, resolution, noStoreJson({
      ok: true,
      // dot-2821: echo danh tính phiên da doc (canonical) de
      // client doi chiếu tai khoản dang hiển thi nhu menu
      // dot-2803 — doi tai khoản o tab khác thi hop tin phiên
      // moi không hiện dưới header tai khoản cu.
      user,
      orgId: organizeId,
      // dot-2582: chi field hiển thi qua biên BFF (projection
      // display-only o lib/notice), không tra nguyên dong
      // upstream chua identity/audit/noi bo.
      groups: projectNoticeGroupsForClient(groups),
      // dot-2611: cắt hiển thị 500 dòng đầu + công bố truncated
      // (inboxCount vẫn là tổng thật) thay vì trả/render không trần.
      inbox: projectNoticeItemsForClient(inbox),
      inboxTruncated: inbox.length > NOTICE_INBOX_DISPLAY_LIMIT,
      groupCount: summary.groupCount,
      inboxCount: summary.inboxCount,
      groupAppIds: summary.groupAppIds,
      source: { endpoint: '+' },
    }));
  } catch (e) {
    return applySessionCookie(req, resolution, noStoreJson(
      {
        ok: false,
        error: 'Không tải được thông báo hệ thống',
        kind: 'UPSTREAM',
        detail: friendlyErrorMessage(e, 'Lỗi máy chủ'),
      },
      502,
    ));
  }
}

// dot-2816: rate-limit mint connectionToken theo org:user
// (xem lib/notice-realtime); module-level trong process BFF.
const negotiateRateLimiter = createNoticeRateLimiter({
  max: NOTICE_NEGOTIATE_RATE_MAX,
  windowMs: NOTICE_RATE_WINDOW_MS,
});

export async function POST(req: NextRequest) {
  // dot-2418: guard adopt/sliding như base dispatch (dot-2416/2390) —
  // BFF hết hạn + SSO còn sống thì mint session mới, SSO chết/thiếu 401 trần;
  // mọi response sau guard bọc applySessionCookie (refresh Max-Age).
  const resolution = await getOrAdoptSession(req);
  if (!resolution) return noStore(catalogUnauthorized());
  // dot-2878 (review156 X-26 residual): phiên hạn chế must-change
  // chặn 403 trước validate/upstream (lib/must-change-password).
  const mustChange = mustChangeForbidden(req, resolution);
  if (mustChange) return mustChange;
  const operator = resolution.operator;
  // dot-2816: negotiate chi nhan application/json body {} —
  // trước đây moi content-type/body đều qua (simple-request
  // text/plain cross-site không preflight chi con middleware
  // CSRF chan, body khai user/orgid bi bo qua lang, body lon
  // không tran). Dong bo đường gui dot-2686; identity chi tu
  // session nen field nào trong body cung la lệch spec.
  const contentType = (req.headers.get('content-type') ?? '')
    .split(';', 1)[0]
    .trim()
    .toLowerCase();
  if (contentType !== 'application/json') {
    return applySessionCookie(
      req,
      resolution,
      noStoreJson(
        { ok: false, kind: 'UNSUPPORTED_MEDIA_TYPE', error: 'Dữ liệu kết nối thông báo phải là JSON' },
        415,
      ),
    );
  }
  const requestLength = Number(req.headers.get('content-length'));
  if (Number.isFinite(requestLength) && requestLength > 1024) {
    return applySessionCookie(
      req,
      resolution,
      noStoreJson(
        { ok: false, kind: 'PAYLOAD_TOO_LARGE', error: 'Dữ liệu kết nối thông báo quá lớn' },
        413,
      ),
    );
  }
  const requestText = await req.text().catch(() => null);
  let requestBody: unknown = null;
  try {
    requestBody = requestText === null ? null : (JSON.parse(requestText) as unknown);
  } catch {
    requestBody = null;
  }
  if (
    requestText === null ||
    requestText.length > 1024 ||
    !requestBody ||
    typeof requestBody !== 'object' ||
    Array.isArray(requestBody) ||
    Object.keys(requestBody).length > 0
  ) {
    return applySessionCookie(
      req,
      resolution,
      noStoreJson(
        { ok: false, kind: 'INVALID_BODY', error: 'Dữ liệu kết nối thông báo không hợp lệ' },
        400,
      ),
    );
  }
  const rawOrganizeId = sessionOrganizeId(operator);
  if (!rawOrganizeId) return applySessionCookie(req, resolution, noStore(organizeIdMissingResponse()));
  // dot-2761: identity session la thanh phần khoa hub
  // orgId:usercode — chuẩn hoa NFC + fail-closed 403 khi
  // chua ":"/ky tu hong ngay tai BFF (trước đây tra ok:true
  // nguyên van, client moi tu choi sau khi da gọi upstream;
  // org/user NFD lệch khoa phiên noi/gui da chuẩn hoa
  // dot-2755). Không fallback co so/danh tính khác.
  const organizeId = canonicalNoticeHubKeyPart(rawOrganizeId);
  if (!organizeId) {
    return applySessionCookie(
      req,
      resolution,
      noStoreJson(
        {
          ok: false,
          kind: 'INVALID_ORGANIZE',
          error: 'Phiên đăng nhập có mã cơ sở không hợp lệ cho thông báo thời gian thực',
        },
        403,
      ),
    );
  }
  // dot-2810: chi userCode la khoa hub/ma người nhan (xem GET).
  const rawUser = operator.userCode?.trim() || '';
  if (!rawUser) {
    return applySessionCookie(
      req,
      resolution,
      noStoreJson(
        { ok: false, kind: 'NO_USER', error: 'Phiên đăng nhập thiếu mã người dùng' },
        403,
      ),
    );
  }
  const user = canonicalNoticeHubKeyPart(rawUser);
  if (!user) {
    return applySessionCookie(
      req,
      resolution,
      noStoreJson(
        {
          ok: false,
          kind: 'INVALID_USER',
          error: 'Phiên đăng nhập có mã người dùng không hợp lệ cho thông báo thời gian thực',
        },
        403,
      ),
    );
  }
  // dot-2816: vuot tran negotiate -> 429 terminal phía client
  // (isRetryableNoticeStatus(429)=false, nút thu cong), không
  // gọi upstream mint token thêm.
  const rate = negotiateRateLimiter.check(`${organizeId}:${user}`, Date.now());
  if (!rate.allowed) {
    const res = noStoreJson(
      {
        ok: false,
        kind: 'RATE_LIMITED',
        error: 'Kết nối thông báo quá thường xuyên, vui lòng thử lại sau',
      },
      429,
    );
    res.headers.set('Retry-After', String(Math.max(1, Math.ceil(rate.retryAfterMs / 1000))));
    return applySessionCookie(req, resolution, res);
  }
  const appId = 'newtouch.base.web';
  // dot-2833 (review150 X-16): hub ticket rang identity
  // session (lib/notice-hub-ticket). Production thiếu secret
  // hop le thi 502 IDENTITY_CONFIG trước upstream — không cap
  // đường noi hub không xac thực o production (dong bo
  // dot-2813). Ngoài production thiếu secret thi hubTicket
  // null staged (backend chua dat NOTICE_HUB_TICKET_SECRET
  // van nhan legacy + identity fail-closed).
  // dot-2897 (review159 X-04/X-09): mint TRƯỚC negotiate va
  // gui kèm query hubticket — backend middleware verify cung
  // ticket trước khi SignalR cap connectionToken (trước đây
  // negotiate unsigned, ai biết identity cung xin được token
  // du không noi hub được). Ticket dung lai cho WebSocket:
  // TTL 120s, negotiate tran 10s nen con >=110s tuổi khi
  // browser noi (dot-2838 mint sau chi tiết kiệm tới 10s,
  // không dang doi lay negotiate không xac thực). Staged
  // thiếu secret ngoài production: hubTicket null, không gui
  // param, backend chua dat secret van nhan legacy.
  const identityConfigResponse = () =>
    applySessionCookie(
      req,
      resolution,
      noStoreJson(
        {
          ok: false,
          kind: 'IDENTITY_CONFIG',
          error: 'Thiếu cấu hình xác thực kênh thông báo thời gian thực',
        },
        502,
      ),
    );
  if (productionIdentitySecretError()) {
    return identityConfigResponse();
  }
  const hubTicket = mintNoticeHubTicket({ orgId: organizeId, user, appId });
  if (!hubTicket && productionIdentitySecretError()) {
    return identityConfigResponse();
  }
  try {
    const hubUrl = `${hospApiUrl()}/signalr`;
    const negotiateUrl = new URL(`${hubUrl}/negotiate`);
    negotiateUrl.searchParams.set('negotiateVersion', '1');
    negotiateUrl.searchParams.set('user', user);
    negotiateUrl.searchParams.set('orgid', organizeId);
    negotiateUrl.searchParams.set('appid', appId);
    if (hubTicket) {
      negotiateUrl.searchParams.set('hubticket', hubTicket);
    }
    const upstream = await fetch(negotiateUrl, {
      method: 'POST',
      headers: { 'content-type': 'text/plain;charset=UTF-8' },
      signal: AbortSignal.timeout(10000),
      // dot-2810: không theo redirect — query negotiate mang
      // identity session (user/orgid/appid), redirect sang
      // đích khác vua lo identity vua cap token hub la cho
      // đường chính thức. Hub that tra thang 200.
      redirect: 'error',
    });
    if (!upstream.ok) throw new Error(`Hub SignalR trả HTTP ${upstream.status}`);
    // dot-2810: tran body trước parse (content-length + do
    // dài text that, chunked không content-length van chan o
    // parseNegotiateResponseText).
    const contentLength = Number(upstream.headers.get('content-length'));
    if (Number.isFinite(contentLength) && contentLength > MAX_NEGOTIATE_RESPONSE_LENGTH) {
      throw new Error('Phản hồi negotiate SignalR không hợp lệ');
    }
    const { connectionToken } = parseNegotiateResponseText(await upstream.text());
    return applySessionCookie(
      req,
      resolution,
      noStoreJson({ ok: true, hubUrl, connectionToken, user, orgId: organizeId, appId, hubTicket }),
    );
  } catch (e) {
    return applySessionCookie(
      req,
      resolution,
      noStoreJson(
        {
          ok: false,
          kind: 'UPSTREAM',
          error: 'Không kết nối được kênh thông báo thời gian thực',
          detail: friendlyErrorMessage(e, 'Lỗi máy chủ'),
        },
        502,
      ),
    );
  }
}
