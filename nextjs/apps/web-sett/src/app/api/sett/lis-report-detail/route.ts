import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { resolveTopOrganizeId } from '@/lib/catalog';
import { isSettNotFound } from '@/lib/settapi';

/**
 * GET /api/sett/lis-report-detail?sqdh=&ywlx= — chi tiết báo cáo xét nghiệm
 * THẬT qua Sett.API 7002 (POST api/PatientAnon/PatientLisReportDetail —
 * KHÔNG cần JWT). Tham số đúng code gốc
 * PatientAnonService.PatientLisReportDetail: bắt buộc sqdh + ywlx ("1" ngoại
 * trú đọc Lis_Report_MZ, "2" nội trú đọc Lis_Report_ZY). Không có dòng khớp
 * -> 40004 "Không tìm thấy chi tiết báo cáo xét nghiệm" -> danh sách rỗng +
 * note (kết quả đúng, không phải lỗi kết nối). Probe 2026-12-12:
 * sqdh=NOPE + ywlx=1 -> 40004 đúng thông điệp trên.
 */
import { getPatientLisReportDetail } from '@/lib/settapi';

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  const sqdh = (sp.get('sqdh') ?? '').trim();
  const ywlx = (sp.get('ywlx') ?? '1').trim();
  if (!sqdh) {
    return NextResponse.json({ ok: false, error: 'Cần số phiếu xét nghiệm' }, { status: 400 });
  }
  if (ywlx !== '1' && ywlx !== '2') {
    return NextResponse.json({ ok: false, error: 'ywlx phải là "1" (ngoại trú) hoặc "2" (nội trú)' }, { status: 400 });
  }
  try {
    const data = await getPatientLisReportDetail(resolveTopOrganizeId(operator), sqdh, ywlx as '1' | '2');
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    if (isSettNotFound(e)) {
      return NextResponse.json({ ok: true, data: [], note: e.message });
    }
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502 });
  }
}
