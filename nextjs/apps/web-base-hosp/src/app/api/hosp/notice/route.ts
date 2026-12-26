import { NextRequest, NextResponse } from 'next/server';
import { sendNoticeToUser } from '@/lib/hosp-api';
import {
  NOTICE_SEND_MAX_BODY_LENGTH,
  parseNoticeSendBody,
  parseNoticeSendJsonText,
} from '@/lib/notice-send';
import { canonicalNoticeHubKeyPart } from '@/lib/notice-realtime';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';
import { organizeIdMissingResponse, sessionOrganizeId } from '@/lib/org-scope';

/**
 * /api/hosp/notice — thông báo đẩy qua HOSP.API 5333 (dot-160).
 * Endpoint gốc duy nhất có auth là `POST api/notice/sendNoticeToUser`
 * ([DefaultAuthorize], NoticeModel {orgid,user,message,msgid}); HOSP.API
 * không có endpoint đọc thông báo (GET getmsg là broadcast không-auth của
 * vendor — BFF không gọi). Vì vậy:
 * - POST {user, message, msgid?}: gửi thật bằng token dịch vụ svc-nextjs
 *   (Auth/GetToken, TokenType "base.api"); orgid lấy từ session phía server,
 *   không nhận từ client. Backend chỉ đẩy SignalR, không ghi DB.
 * - GET: 405 — không giả vờ có danh sách thông báo từ HOSP.API (nhóm/hộp tin
 *   đọc thật ở /api/thong-bao qua WebAPI.Manage MsgQueue).
 * Session bắt buộc cả hai (401 khi chưa đăng nhập); upstream lỗi 502.
 * dot-2459 (A114/A115): validator typed fail-closed ở
 * lib/notice-send (segment người nhận rỗng/trùng, msgid sai
 * kiểu, field lạ orgid/appid, caps), GET 405 kèm Allow: POST,
 * response thành công chỉ recipientCount và lỗi 502 generic —
 * không echo nội dung thông báo/mã nhận/detail upstream như
 * trước (gốc trả nguyên message; UI Next không dùng nó).
 */
export async function GET(req: NextRequest) {
  // dot-2418: guard adopt/sliding như base dispatch (dot-2416/2390) —
  // BFF hết hạn + SSO còn sống thì mint session mới, SSO chết/thiếu 401 trần;
  // mọi response sau guard bọc applySessionCookie (refresh Max-Age).
  const resolution = await getOrAdoptSession(req);
  if (!resolution) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  return applySessionCookie(req, resolution, NextResponse.json(
    {
      ok: false,
      kind: 'METHOD_NOT_ALLOWED',
      error: 'API gốc không có API đọc thông báo; dùng POST để gửi hoặc mục thông báo để đọc nhóm/hộp tin.',
    },
    { status: 405, headers: { Allow: 'POST' } },
  ));
}

export async function POST(req: NextRequest) {
  // dot-2418: guard adopt/sliding như base dispatch (dot-2416/2390) —
  // BFF hết hạn + SSO còn sống thì mint session mới, SSO chết/thiếu 401 trần;
  // mọi response sau guard bọc applySessionCookie (refresh Max-Age).
  const resolution = await getOrAdoptSession(req);
  if (!resolution) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const operator = resolution.operator;
  // dot-2686: chi nhan application/json (form luon gui) —
  // body JSON kem content-type text/plain la simple request
  // cross-site khong preflight, khong phai duong chinh thuc.
  const contentType = (req.headers.get('content-type') ?? '')
    .split(';', 1)[0]
    .trim()
    .toLowerCase();
  if (contentType !== 'application/json') {
    return applySessionCookie(req, resolution, NextResponse.json(
      { ok: false, error: 'Dữ liệu gửi thông báo phải là JSON' },
      { status: 415 },
    ));
  }
  // dot-2681: tran body truoc khi doc/parse (content-length
  // vuot tran -> 413 khong doc; con lai parseNoticeSendJsonText
  // chan theo do dai text + JSON hong -> 400 nhu cu).
  const contentLength = Number(req.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > NOTICE_SEND_MAX_BODY_LENGTH) {
    return applySessionCookie(req, resolution, NextResponse.json(
      { ok: false, error: 'Dữ liệu gửi thông báo quá lớn' },
      { status: 413 },
    ));
  }
  const text = await req.text().catch(() => '');
  const json = parseNoticeSendJsonText(text);
  if (!json.ok) {
    return applySessionCookie(req, resolution, NextResponse.json(
      { ok: false, error: json.error },
      { status: 400 },
    ));
  }
  const body: unknown = json.body;
  const parsed = parseNoticeSendBody(body);
  if (!parsed.ok) {
    return applySessionCookie(req, resolution, NextResponse.json(
      { ok: false, error: parsed.error },
      { status: 400 },
    ));
  }
  try {
    const rawOrgId = sessionOrganizeId(operator);
    if (!rawOrgId) return applySessionCookie(req, resolution, organizeIdMissingResponse());
    // dot-2761: org session la nua khoa hub orgId:usercode
    // cua FindUser — chuan hoa NFC khop phien noi dot-2755
    // (org NFD tung la phantom ack SUCCESS), fail-closed
    // 403 khi chua ":"/ky tu hong (trung khoa cap danh tinh
    // khac/gui nham co so), khong fallback co so khac.
    const orgId = canonicalNoticeHubKeyPart(rawOrgId);
    if (!orgId) {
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
    await sendNoticeToUser(orgId, parsed.user, parsed.message, parsed.msgid);
    return applySessionCookie(req, resolution, NextResponse.json({
      ok: true,
      data: { recipientCount: parsed.recipients.length },
    }));
  } catch {
    return applySessionCookie(req, resolution, NextResponse.json(
      {
        ok: false,
        kind: 'UPSTREAM',
        error: 'Không gửi được thông báo qua API gốc',
      },
      { status: 502 },
    ));
  }
}
