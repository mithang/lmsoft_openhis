import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { SettApiError } from '@/lib/settapi';

/**
 * GET /api/sett/registration?q=&page=&rows= — danh sách đăng ký chờ khám THẬT
 * qua Sett.API 7002 (POST api/Patient/OutPatientRegistrationQuery — KHÔNG cần
 * JWT, đã probe live: 1 dòng mzh 2410120860003 "A Binh"). Không mock.
 * Lỗi Sett.API 40004 (không có bản ghi khớp) -> 200 với danh sách rỗng + ghi
 * rõ, vì proc trả 0 dòng là kết quả đúng (xem settapi.ts).
 */
import { getOutPatientRegistration } from '@/lib/settapi';

export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  const q = (sp.get('q') ?? '').trim();
  const page = Math.max(1, Number(sp.get('page') ?? '1') || 1);
  const rows = Math.min(50, Math.max(1, Number(sp.get('rows') ?? '10') || 10));
  try {
    const data = await getOutPatientRegistration(q, page, rows);
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    if (e instanceof SettApiError) {
      return NextResponse.json({ ok: false, error: e.message, code: e.code }, { status: 502 });
    }
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502 });
  }
}
