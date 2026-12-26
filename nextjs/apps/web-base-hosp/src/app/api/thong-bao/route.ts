import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { catalogUnauthorized } from '@/lib/catalog';
import { hospApiUrl } from '@/lib/env';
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
  parseNegotiateResponse,
} from '@/lib/notice-realtime';
import { organizeIdMissingResponse, sessionOrganizeId } from '@/lib/org-scope';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';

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
export async function GET(req: NextRequest) {
  // dot-2418: guard adopt/sliding như base dispatch (dot-2416/2390) —
  // BFF hết hạn + SSO còn sống thì mint session mới, SSO chết/thiếu 401 trần;
  // mọi response sau guard bọc applySessionCookie (refresh Max-Age).
  const resolution = await getOrAdoptSession(req);
  if (!resolution) return catalogUnauthorized();
  const operator = resolution.operator;
  try {
    const rawOrganizeId = sessionOrganizeId(operator, 'organize');
    if (!rawOrganizeId) return applySessionCookie(req, resolution, organizeIdMissingResponse());
    // dot-2804 (review145): org duong doc cung canonical nhu
    // negotiate/send (dot-2761) — truoc day GET giu nguyen van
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
        NextResponse.json(
          {
            ok: false,
            kind: 'INVALID_ORGANIZE',
            error: 'Phiên đăng nhập có mã cơ sở không hợp lệ cho thông báo',
          },
          { status: 403 },
        ),
      );
    }
    // dot-2791: hop tin loc dung nguoi nhan session (SQL
    // NoticeQuery khong loc Recipient) — thieu/ma hong thi
    // 403 fail-closed nhu negotiate POST, khong tra hop tin
    // cua nguoi khac hay rong gia.
    const rawUser = operator.userCode?.trim() || operator.userId?.trim() || '';
    if (!rawUser) {
      return applySessionCookie(
        req,
        resolution,
        NextResponse.json(
          { ok: false, kind: 'NO_USER', error: 'Phiên đăng nhập thiếu mã người dùng' },
          { status: 403 },
        ),
      );
    }
    const user = canonicalNoticeHubKeyPart(rawUser);
    if (!user) {
      return applySessionCookie(
        req,
        resolution,
        NextResponse.json(
          {
            ok: false,
            kind: 'INVALID_USER',
            error: 'Phiên đăng nhập có mã người dùng không hợp lệ cho thông báo',
          },
          { status: 403 },
        ),
      );
    }
    const [groups, rawInbox] = await Promise.all([
      getNoticeGroups(organizeId),
      getNoticeInbox(organizeId, user),
    ]);
    // dot-2791: an tin cua nhom da xoa mem (SQL khong loc b.zt).
    const inbox = filterNoticeInboxToActiveGroups(rawInbox, groups);
    const summary = summarizeNotice(groups, inbox);
    return applySessionCookie(req, resolution, NextResponse.json({
      ok: true,
      // dot-2582: chi field hien thi qua bien BFF (projection
      // display-only o lib/notice), khong tra nguyen dong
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
    return applySessionCookie(req, resolution, NextResponse.json(
      {
        ok: false,
        error: 'Không tải được thông báo hệ thống',
        kind: 'UPSTREAM',
        detail: friendlyErrorMessage(e, 'Lỗi máy chủ'),
      },
      { status: 502 },
    ));
  }
}

export async function POST(req: NextRequest) {
  // dot-2418: guard adopt/sliding như base dispatch (dot-2416/2390) —
  // BFF hết hạn + SSO còn sống thì mint session mới, SSO chết/thiếu 401 trần;
  // mọi response sau guard bọc applySessionCookie (refresh Max-Age).
  const resolution = await getOrAdoptSession(req);
  if (!resolution) return catalogUnauthorized();
  const operator = resolution.operator;
  const rawOrganizeId = sessionOrganizeId(operator);
  if (!rawOrganizeId) return applySessionCookie(req, resolution, organizeIdMissingResponse());
  // dot-2761: identity session la thanh phan khoa hub
  // orgId:usercode — chuan hoa NFC + fail-closed 403 khi
  // chua ":"/ky tu hong ngay tai BFF (truoc day tra ok:true
  // nguyen van, client moi tu choi sau khi da goi upstream;
  // org/user NFD lech khoa phien noi/gui da chuan hoa
  // dot-2755). Khong fallback co so/danh tinh khac.
  const organizeId = canonicalNoticeHubKeyPart(rawOrganizeId);
  if (!organizeId) {
    return applySessionCookie(
      req,
      resolution,
      NextResponse.json(
        {
          ok: false,
          kind: 'INVALID_ORGANIZE',
          error: 'Phiên đăng nhập có mã cơ sở không hợp lệ cho thông báo thời gian thực',
        },
        { status: 403 },
      ),
    );
  }
  const rawUser = operator.userCode?.trim() || operator.userId?.trim() || '';
  if (!rawUser) {
    return applySessionCookie(
      req,
      resolution,
      NextResponse.json(
        { ok: false, kind: 'NO_USER', error: 'Phiên đăng nhập thiếu mã người dùng' },
        { status: 403 },
      ),
    );
  }
  const user = canonicalNoticeHubKeyPart(rawUser);
  if (!user) {
    return applySessionCookie(
      req,
      resolution,
      NextResponse.json(
        {
          ok: false,
          kind: 'INVALID_USER',
          error: 'Phiên đăng nhập có mã người dùng không hợp lệ cho thông báo thời gian thực',
        },
        { status: 403 },
      ),
    );
  }
  const appId = 'newtouch.base.web';
  try {
    const hubUrl = `${hospApiUrl()}/signalr`;
    const negotiateUrl = new URL(`${hubUrl}/negotiate`);
    negotiateUrl.searchParams.set('negotiateVersion', '1');
    negotiateUrl.searchParams.set('user', user);
    negotiateUrl.searchParams.set('orgid', organizeId);
    negotiateUrl.searchParams.set('appid', appId);
    const upstream = await fetch(negotiateUrl, {
      method: 'POST',
      headers: { 'content-type': 'text/plain;charset=UTF-8' },
      signal: AbortSignal.timeout(10000),
    });
    if (!upstream.ok) throw new Error(`Hub SignalR trả HTTP ${upstream.status}`);
    const { connectionToken } = parseNegotiateResponse(await upstream.json());
    return applySessionCookie(
      req,
      resolution,
      NextResponse.json({ ok: true, hubUrl, connectionToken, user, orgId: organizeId, appId }),
    );
  } catch (e) {
    return applySessionCookie(
      req,
      resolution,
      NextResponse.json(
        {
          ok: false,
          kind: 'UPSTREAM',
          error: 'Không kết nối được kênh thông báo thời gian thực',
          detail: friendlyErrorMessage(e, 'Lỗi máy chủ'),
        },
        { status: 502 },
      ),
    );
  }
}
