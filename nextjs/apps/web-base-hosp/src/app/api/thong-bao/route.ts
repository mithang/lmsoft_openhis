import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { catalogUnauthorized, getCatalogOperator } from '@/lib/catalog';
import { hospApiUrl } from '@/lib/env';
import { getNoticeGroups, getNoticeInbox, summarizeNotice } from '@/lib/notice';
import { parseNegotiateResponse } from '@/lib/notice-realtime';
import { organizeIdMissingResponse, sessionOrganizeId } from '@/lib/org-scope';
import { withSessionRefresh } from '@/lib/session';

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
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  try {
    const organizeId = sessionOrganizeId(operator, 'organize');
    if (!organizeId) return organizeIdMissingResponse();
    const [groups, inbox] = await Promise.all([getNoticeGroups(organizeId), getNoticeInbox(organizeId)]);
    const summary = summarizeNotice(groups, inbox);
    return NextResponse.json({
      ok: true,
      groups,
      inbox,
      groupCount: summary.groupCount,
      inboxCount: summary.inboxCount,
      groupAppIds: summary.groupAppIds,
      source: { endpoint: '+' },
    });
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Không tải được thông báo hệ thống',
        kind: 'UPSTREAM',
        detail: friendlyErrorMessage(e, 'Lỗi máy chủ'),
      },
      { status: 502 },
    );
  }
}

export async function POST(req: NextRequest) {
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  const organizeId = sessionOrganizeId(operator);
  if (!organizeId) return withSessionRefresh(req, organizeIdMissingResponse());
  const user = operator.userCode?.trim() || operator.userId?.trim() || '';
  if (!user) {
    return withSessionRefresh(
      req,
      NextResponse.json(
        { ok: false, kind: 'NO_USER', error: 'Phiên đăng nhập thiếu mã người dùng' },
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
    return withSessionRefresh(
      req,
      NextResponse.json({ ok: true, hubUrl, connectionToken, user, orgId: organizeId, appId }),
    );
  } catch (e) {
    return withSessionRefresh(
      req,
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
