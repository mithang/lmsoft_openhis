import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { resolveTopOrganizeId } from '@/lib/catalog';
import { SettApiError, isSettNotFound, getBookRecord } from '@/lib/settapi';
import { hasNonexistentIsoDate } from '@/lib/money';

/**
 * GET /api/sett/book-record?kh=&ksrq=&jsrq=&ks=&ysgh=&yyzt=&bookId= — bản
 * ghi đặt lịch (BookingESB Y021, CHỈ ĐỌC — user duyệt 2026-12-12 ~17:01
 * ICT). Nguồn đúng cho "lịch hẹn sắp tới của bệnh nhân" (mz_gh_book):
 * trạng thái yyzt đã là chữ Việt ('Đã đặt hẹn'/'Đã hết hạn'/'Đã đăng ký'/
 * 'Đã hủy đặt hẹn'), OutDate, khoa/bác sĩ, QueueNo, RegFee/PayFee.
 * 40004 "không tìm thấy bản ghi đặt hẹn" -> 200 với danh sách rỗng + note
 * (demo TRỐNG THẬT: mz_gh_book 0 dòng — đã đối chiếu DB trực tiếp + probe
 * live; xem booking-esb-probe-report.md §2 Y021).
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  // dot-1675: ksrq/jsrq không tồn tại không gửi xuống gốc lăn tháng.
  const badDate = ['ksrq', 'jsrq'].find((k) => {
    const v = (sp.get(k) ?? '').trim();
    return v !== '' && (!/^\d{4}-\d{2}-\d{2}$/.test(v) || hasNonexistentIsoDate(v));
  });
  if (badDate) {
    return NextResponse.json({ ok: false, error: 'Ngày lọc phải là ngày hợp lệ (yyyy-MM-dd)' }, { status: 400 });
  }
  try {
    const data = await getBookRecord(resolveTopOrganizeId(operator), {
      kh: (sp.get('kh') ?? '').trim() || undefined,
      ksrq: (sp.get('ksrq') ?? '').trim() || undefined,
      jsrq: (sp.get('jsrq') ?? '').trim() || undefined,
      ks: (sp.get('ks') ?? '').trim() || undefined,
      ysgh: (sp.get('ysgh') ?? '').trim() || undefined,
      yyzt: (sp.get('yyzt') ?? '').trim() || undefined,
      bookId: (sp.get('bookId') ?? '').trim() || undefined,
    });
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
