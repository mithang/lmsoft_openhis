import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { resolveTopOrganizeId } from '@/lib/catalog';
import { SettApiError, isSettNotFound, getBookingSchedule } from '@/lib/settapi';
import { hasNonexistentIsoDate, intParamOf } from '@/lib/money';

/**
 * GET /api/sett/booking-schedule?ksrq=&jsrq=&ks=&ysgh=&page=&rows= — lịch
 * trực bác sĩ (BookingESB Y009 optype=1, CHỈ ĐỌC — user duyệt 2026-12-12
 * ~16:53 ICT). Phân trang phía server (mặc định page=1, rows=20); trả thêm
 * pagination {page, rows, records} từ sub_msg của Sett.API.
 * 40004 "không tìm thấy bản ghi" -> 200 với danh sách rỗng + note (demo
 * TRỐNG THẬT: 206 dòng lịch trực toàn 2024, đã qua — xem
 * booking-esb-probe-report.md §2 Y009).
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  const page = intParamOf(sp.get('page'), 1); // dot-1675: hex/exponent không thành trang giả
  const rows = intParamOf(sp.get('rows'), 20);
  // dot-1675: ksrq/jsrq 31/02 gửi xuống gốc lăn tháng thành khoảng lọc
  // khác — 400 rõ như ywlx lis-report, ngày thật giữ nguyên.
  const badDate = ['ksrq', 'jsrq'].find((k) => {
    const v = (sp.get(k) ?? '').trim();
    return v !== '' && (!/^\d{4}-\d{2}-\d{2}$/.test(v) || hasNonexistentIsoDate(v));
  });
  if (badDate) {
    return NextResponse.json({ ok: false, error: 'Ngày lọc phải là ngày hợp lệ (yyyy-MM-dd)' }, { status: 400 });
  }
  try {
    const { rows: data, pagination } = await getBookingSchedule(resolveTopOrganizeId(operator), {
      fromDate: (sp.get('ksrq') ?? '').trim() || undefined,
      toDate: (sp.get('jsrq') ?? '').trim() || undefined,
      ks: (sp.get('ks') ?? '').trim() || undefined,
      ysgh: (sp.get('ysgh') ?? '').trim() || undefined,
      page: Number.isFinite(page) && page >= 1 ? page : 1,
      rows: Number.isFinite(rows) && rows >= 1 ? rows : 20,
    });
    return NextResponse.json({ ok: true, data, pagination });
  } catch (e) {
    if (isSettNotFound(e)) {
      return NextResponse.json({ ok: true, data: [], pagination: { page: 1, rows: 20, records: 0 }, note: e.message });
    }
    if (e instanceof SettApiError) {
      return NextResponse.json({ ok: false, error: e.message, code: e.code }, { status: 502 });
    }
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502 });
  }
}
