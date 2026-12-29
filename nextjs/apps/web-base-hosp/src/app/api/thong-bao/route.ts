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
// tin benh an) + connectionToken negotiate khong duoc cache —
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
    // (trước day GET uu tien organizeId hien tai nen nhom/hop
    // tin mot co so, khoa hub/dich gui co so khac khi top khac
    // organize — 2 phien khong chung scope). Thieu top thi
    // sessionOrganizeId fallback organize nhu cu.
    const rawOrganizeId = sessionOrganizeId(operator);
    if (!rawOrganizeId) return applySessionCookie(req, resolution, noStore(organizeIdMissingResponse()));
    // dot-2804 (review145): org duong doc cung canonical nhu
    // negotiate/send (dot-2761) — trước day GET giu nguyên van
    // nen org NFD lech OrganizeId NFC cua dong nhom (502 ca
    // trang) va org chua ":"/ky tu hong van goi upstream voi
    // danh tinh khong khop khoa hub orgId:usercode. Fail-
    // closed 403 INVALID_ORGANIZE nhu POST, khong fallback
    // co so khac.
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
    // dot-2791: hop tin loc dung nguoi nhan session (SQL
    // NoticeQuery khong loc Recipient) — thieu/ma hong thi
    // 403 fail-closed nhu negotiate POST, khong tra hop tin
    // cua nguoi khac hay rong gia.
    // dot-2810: chi userCode la khoa hub/ma nguoi nhan (xem GET).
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
    // dot-2821: vuot tran doc -> 429 + Retry-After, khong goi
    // upstream MsgQueue (2 call/hit) them.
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
    // dot-2791: an tin cua nhom da xoa mem (SQL khong loc b.zt).
    const inbox = filterNoticeInboxToActiveGroups(rawInbox, groups);
    const summary = summarizeNotice(groups, inbox);
    return applySessionCookie(req, resolution, noStoreJson({
      ok: true,
      // dot-2821: echo danh tinh phien da doc (canonical) de
      // client doi chieu tai khoan dang hien thi nhu menu
      // dot-2803 — doi tai khoan o tab khac thi hop tin phien
      // moi khong hien duoi header tai khoan cu.
      user,
      orgId: organizeId,
      // dot-2582: chi field hien thi qua bien BFF (projection
      // display-only o lib/notice), khong tra nguyên dong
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
  // trước day moi content-type/body deu qua (simple-request
  // text/plain cross-site khong preflight chi con middleware
  // CSRF chan, body khai user/orgid bi bo qua lang, body lon
  // khong tran). Dong bo duong gui dot-2686; identity chi tu
  // session nen field nao trong body cung la lech spec.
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
  // dot-2761: identity session la thanh phan khoa hub
  // orgId:usercode — chuan hoa NFC + fail-closed 403 khi
  // chua ":"/ky tu hong ngay tai BFF (trước day tra ok:true
  // nguyên van, client moi tu choi sau khi da goi upstream;
  // org/user NFD lech khoa phien noi/gui da chuan hoa
  // dot-2755). Khong fallback co so/danh tinh khac.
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
  // dot-2810: chi userCode la khoa hub/ma nguoi nhan (xem GET).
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
  // dot-2816: vuot tran negotiate -> 429 terminal phia client
  // (isRetryableNoticeStatus(429)=false, nut thu cong), khong
  // goi upstream mint token them.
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
  // session (lib/notice-hub-ticket). Production thieu secret
  // hop le thi 502 IDENTITY_CONFIG trước upstream — khong cap
  // duong noi hub khong xac thuc o production (dong bo
  // dot-2813). Ngoai production thieu secret thi hubTicket
  // null staged (backend chua dat NOTICE_HUB_TICKET_SECRET
  // van nhan legacy + identity fail-closed).
  // dot-2897 (review159 X-04/X-09): mint TRƯỚC negotiate va
  // gui kem query hubticket — backend middleware verify cung
  // ticket trước khi SignalR cap connectionToken (trước day
  // negotiate unsigned, ai biet identity cung xin duoc token
  // du khong noi hub duoc). Ticket dung lai cho WebSocket:
  // TTL 120s, negotiate tran 10s nen con >=110s tuoi khi
  // browser noi (dot-2838 mint sau chi tiet kiem toi 10s,
  // khong dang doi lay negotiate khong xac thuc). Staged
  // thieu secret ngoai production: hubTicket null, khong gui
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
      // dot-2810: khong theo redirect — query negotiate mang
      // identity session (user/orgid/appid), redirect sang
      // dich khac vua lo identity vua cap token hub la cho
      // duong chinh thuc. Hub that tra thang 200.
      redirect: 'error',
    });
    if (!upstream.ok) throw new Error(`Hub SignalR trả HTTP ${upstream.status}`);
    // dot-2810: tran body trước parse (content-length + do
    // dai text that, chunked khong content-length van chan o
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
