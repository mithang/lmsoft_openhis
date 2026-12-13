import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/hosp/notice — thông báo qua HOSP.API (Notice/Get).
 * HOSP.API 5333 có Notice/Get + SendNoticeToUser nhưng [DefaultAuthorize]
 * (token HOSP.API qua Auth/GetToken — chỉ cấp cho app đã đăng ký, kiểm tra
 * xt_accessregistor) nên luôn trả 503 BLOCKED-JWT với lý do thật.
 * BFF KHÔNG tự mint token, KHÔNG đoán credential.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  return NextResponse.json(
    {
      ok: false,
      kind: 'BLOCKED-JWT',
      error: 'Chưa kết nối được — chờ credential app nội bộ (BLOCKED-JWT)',
      detail: 'HOSP.API 5333 Notice/Get yêu cầu token HOSP.API ([DefaultAuthorize]); token chỉ cấp qua Auth/GetToken cho app đã đăng ký.',
      unlock: 'Cần credential app nội bộ đã đăng ký (xt_accessregistor) + chạy lại HOSP.API 5333. Cùng chờ quyết credential app nội bộ như JWT BaseAPI.',
    },
    { status: 503 },
  );
}
