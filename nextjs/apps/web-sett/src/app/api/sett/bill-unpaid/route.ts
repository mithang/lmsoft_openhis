import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { resolveTopOrganizeId } from '@/lib/catalog';
import { SettApiError, isSettNotFound, getBillUnpaidByMzh } from '@/lib/settapi';

/**
 * GET /api/sett/bill-unpaid?mzh= — đơn thuốc ngoại trú chưa thanh toán
 * theo mzh (BookingESB Y028, CHỈ ĐỌC — user duyệt 2026-12-12 ~16:53 ICT).
 * 40004 "không có hóa đơn chưa thanh toán" -> 200 với danh sách rỗng + note
 * (demo TRỐNG THẬT: 4 đơn thuốc demo đều đã thu phí — xem
 * booking-esb-probe-report.md §2 Y028).
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const mzh = (req.nextUrl.searchParams.get('mzh') ?? '').trim();
  if (!mzh) {
    return NextResponse.json({ ok: false, error: 'Cần số khám bệnh' }, { status: 400 });
  }
  try {
    const data = await getBillUnpaidByMzh(resolveTopOrganizeId(operator), mzh);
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
