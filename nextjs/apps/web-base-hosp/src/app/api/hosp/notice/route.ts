import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { sendNoticeToUser } from '@/lib/hosp-api';
import { getSession, SESSION_COOKIE } from '@/lib/session';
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
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  return NextResponse.json(
    {
      ok: false,
      kind: 'METHOD_NOT_ALLOWED',
      error: 'API gốc không có API đọc thông báo; dùng POST để gửi hoặc mục thông báo để đọc nhóm/hộp tin.',
    },
    { status: 405 },
  );
}

export async function POST(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const body = (await req.json().catch(() => null)) as { user?: unknown; message?: unknown; msgid?: unknown } | null;
  const user = typeof body?.user === 'string' ? body.user.trim() : '';
  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  const msgid = typeof body?.msgid === 'string' ? body.msgid.trim() : '';
  if (!user || !message) {
    return NextResponse.json(
      { ok: false, error: 'Thiếu người nhận hoặc nội dung thông báo' },
      { status: 400 },
    );
  }
  try {
    const orgId = sessionOrganizeId(operator);
    if (!orgId) return organizeIdMissingResponse();
    const sent = await sendNoticeToUser(orgId, user, message, msgid || undefined);
    return NextResponse.json({ ok: true, data: { user, message: sent } });
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        kind: 'UPSTREAM',
        error: 'Không gửi được thông báo qua API gốc',
        detail: friendlyErrorMessage(e, 'Lỗi máy chủ'),
      },
      { status: 502 },
    );
  }
}
