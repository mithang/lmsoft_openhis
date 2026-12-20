import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { resolveTopOrganizeId } from '@/lib/catalog';
import { SettApiError, isSettNotFound } from '@/lib/settapi';

/**
 * GET /api/sett/reg-record?kh=&mzh= — hồ sơ đăng ký THẬT qua Sett.API 7002
 * (POST api/PatientAnon/OutpatRegRecord — KHÔNG cần JWT, đã probe live với
 * kh=10000: 4 dòng thật, tiền ghf/zlf thật). Cần OrganizeId (lấy từ session
 * CheckPwd — không gửi thì Sett.API trả 40004, đã đo trực tiếp).
 * 40004 "không có bản ghi" -> 200 với danh sách rỗng + note (nhất quán với
 * 7 BFF còn lại; sửa ở vòng dot-7 — trước đó trả 502, làm cổng tra cứu tổng
 * hợp phải coi 502 là rỗng).
 */
import { getOutpatRegRecord } from '@/lib/settapi';

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  const kh = (sp.get('kh') ?? '').trim();
  const mzh = (sp.get('mzh') ?? '').trim();
  if (!kh && !mzh) {
    return NextResponse.json({ ok: false, error: 'Cần số thẻ hoặc số khám bệnh' }, { status: 400 });
  }
  try {
    const data = await getOutpatRegRecord(resolveTopOrganizeId(operator), kh || undefined, mzh || undefined);
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    if (isSettNotFound(e)) {
      return NextResponse.json({ ok: true, data: [], note: e.message });
    }
    if (e instanceof SettApiError) {
      return NextResponse.json({ ok: false, error: e.message, code: e.code }, { status: 502 });
    }
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502 });
  }
}
