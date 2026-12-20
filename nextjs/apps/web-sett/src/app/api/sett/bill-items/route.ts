import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { resolveTopOrganizeId } from '@/lib/catalog';
import { SettApiError, isSettNotFound, getBillItemDetail } from '@/lib/settapi';

/**
 * GET /api/sett/bill-items?presId=&mzh= — chi tiết hạng mục đơn thuốc
 * (BookingESB Y029, CHỈ ĐỌC — user duyệt 2026-12-12 ~16:53 ICT).
 * presId = 1 hoặc nhiều mã đơn (cfnm) cách nhau bằng dấu phẩy, bắt buộc
 * (thiếu -> Sett.API 40004 "Tham số quan trọng không được để trống").
 * Dữ liệu thật đã probe: PresId=100000 -> 1 dòng (yp 00001899, dj 6.50,
 * sl 1.00, je 6.50); PresId=100001,100002 -> 6 dòng.
 * 40004 "không tìm thấy chi tiết" -> 200 với danh sách rỗng + note.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  const presId = (sp.get('presId') ?? '').trim();
  const mzh = (sp.get('mzh') ?? '').trim();
  if (!presId) {
    return NextResponse.json({ ok: false, error: 'Cần mã đơn thuốc' }, { status: 400 });
  }
  try {
    const data = await getBillItemDetail(resolveTopOrganizeId(operator), presId, mzh || undefined);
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
