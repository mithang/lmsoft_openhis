import { NextRequest, NextResponse } from 'next/server';
import { sendNoticeToUser } from '@/lib/hosp-api';
import { parseNoticeRecipients } from '@/lib/notice';
import { parseNoticeSendBody } from '@/lib/notice-send';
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
  const body = (await req.json().catch(() => null)) as { user?: unknown; message?: unknown; msgid?: unknown } | null;
  // dot-2458: user chuan hoa theo Split(',') cua backend (segment
  // rong/dinh khoang trang tung thanh gui-thanh-cong-gia cho 0
  // nguoi); msgid co mat ma sai kieu khong bo lang thanh ''.
  const user = parseNoticeRecipients(body?.user);
  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  const msgid = typeof body?.msgid === 'string' ? body.msgid.trim() : '';
  if (body && body.msgid !== undefined && typeof body.msgid !== 'string') {
    return applySessionCookie(req, resolution, NextResponse.json(
      { ok: false, error: 'Mã thông báo (msgid) phải là chuỗi' },
      { status: 400 },
    ));
  }
  if (!user || !message) {
  const body: unknown = await req.json().catch(() => null);
  const parsed = parseNoticeSendBody(body);
  if (!parsed.ok) {
    return applySessionCookie(req, resolution, NextResponse.json(
      { ok: false, error: parsed.error },
      { status: 400 },
    ));
  }
  try {
    const orgId = sessionOrganizeId(operator);
    if (!orgId) return applySessionCookie(req, resolution, organizeIdMissingResponse());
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
