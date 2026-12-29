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

// dot-2810 (review146): hộp tin (nội dung có the chưa thông
// tin bệnh an) + connectionToken negotiate không được cache —
// applySessionCookie chi ep no-store khi gán cookie adopt/
// refresh (throttle có the bo qua), nên route tu đặt trên mọi
// response của minh kể cả lỗi.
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
// dot-2821: rate-limit doc nhóm/hộp tin theo org:user (xem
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
    // dot-2810: cung pham vi topOrganizeId như negotiate/send
    // (trước đây GET uu tiên organizeId hiện tại nên nhóm/hộp
    // tin một cơ so, khoa hub/đích gửi cơ so khác khi top khác
    // organize — 2 phiên không chung scope). Thiếu top thì
    // sessionOrganizeId fallback organize như cu.
    const rawOrganizeId = sessionOrganizeId(operator);
    if (!rawOrganizeId) return applySessionCookie(req, resolution, noStore(organizeIdMissingResponse()));
    // dot-2804 (review145): org đường doc cung canonical như
    // negotiate/send (dot-2761) — trước đây GET giữ nguyên van
    // nên org NFD lệch OrganizeId NFC của dong nhóm (502 ca
    // trang) va org chứa ":"/ký tự hỏng van gọi upstream với
    // danh tính không khớp khoa hub orgId:usercode. Fail-
    // closed 403 INVALID_ORGANIZE như POST, không fallback
    // cơ so khác.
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
    // dot-2791: hộp tin lọc dung người nhận session (SQL
    // NoticeQuery không lọc Recipient) — thiếu/mã hong thì
    // 403 fail-closed như negotiate POST, không tra hộp tin
    // của người khác hay rỗng gia.
    // dot-2810: chi userCode là khoa hub/mã người nhận (xem GET).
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
    // dot-2821: vượt trần doc -> 429 + Retry-After, không gọi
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
    // dot-2791: an tin của nhóm da xóa mem (SQL không lọc b.zt).
    const inbox = filterNoticeInboxToActiveGroups(rawInbox, groups);
    const summary = summarizeNotice(groups, inbox);
    return applySessionCookie(req, resolution, noStoreJson({
      ok: true,
      // dot-2821: echo danh tính phiên da doc (canonical) de
      // client đối chiếu tài khoản đang hiển thị như menu
      // dot-2803 — đổi tài khoản o tab khác thì hộp tin phiên
      // mới không hiện dưới header tài khoản cu.
      user,
      orgId: organizeId,
      // dot-2582: chi field hiển thị qua biên BFF (projection
      // display-only o lib/notice), không tra nguyên dong
      // upstream chứa identity/audit/nội bộ.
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
  // dot-2816: negotiate chi nhận application/json body {} —
  // trước đây mọi content-type/body đều qua (simple-request
  // text/plain cross-site không preflight chi con middleware
  // CSRF chan, body khai user/orgid bi bo qua lang, body lon
  // không trần). Dong bo đường gửi dot-2686; identity chi tu
  // session nên field nào trong body cung là lệch spec.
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
  // dot-2761: identity session là thanh phần khoa hub
  // orgId:usercode — chuẩn hoa NFC + fail-closed 403 khi
  // chứa ":"/ký tự hỏng ngay tại BFF (trước đây tra ok:true
  // nguyên van, client mới tu chối sau khi da gọi upstream;
  // org/user NFD lệch khoa phiên nối/gửi da chuẩn hoa
  // dot-2755). Không fallback cơ so/danh tính khác.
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
  // dot-2810: chi userCode là khoa hub/mã người nhận (xem GET).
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
  // dot-2816: vượt trần negotiate -> 429 terminal phía client
  // (isRetryableNoticeStatus(429)=false, nút thu công), không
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
  // hợp lệ thì 502 IDENTITY_CONFIG trước upstream — không cap
  // đường nối hub không xác thực o production (dong bo
  // dot-2813). Ngoài production thiếu secret thì hubTicket
  // null staged (backend chưa đặt NOTICE_HUB_TICKET_SECRET
  // van nhận legacy + identity fail-closed).
  // dot-2897 (review159 X-04/X-09): mint TRƯỚC negotiate va
  // gửi kèm query hubticket — backend middleware verify cung
  // ticket trước khi SignalR cap connectionToken (trước đây
  // negotiate unsigned, ai biết identity cung xin được token
  // du không nối hub được). Ticket dung lai cho WebSocket:
  // TTL 120s, negotiate trần 10s nên con >=110s tuổi khi
  // browser nối (dot-2838 mint sau chi tiết kiệm tới 10s,
  // không đáng đổi lấy negotiate không xác thực). Staged
  // thiếu secret ngoài production: hubTicket null, không gửi
  // param, backend chưa đặt secret van nhận legacy.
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
      // đích khác vua lộ identity vua cap token hub là cho
      // đường chính thức. Hub that tra thang 200.
      redirect: 'error',
    });
    if (!upstream.ok) throw new Error(`Hub SignalR trả HTTP ${upstream.status}`);
    // dot-2810: trần body trước parse (content-length + do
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
