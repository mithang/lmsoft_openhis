import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { invokeCis } from '@/lib/cis-api';
import { firstNonBlank, isValidIsoDateParam } from '@/lib/text-normalize';

/**
 * GET /api/cis/patients — danh sách lượt khám ngoại trú thật (dot-148).
 * Gốc: PatientListController.SelectPatientVisitList → ITreatmentDmnService.GetPatientVisitList.
 */
export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  // dot-1631: ksrq/jsrq là DateTime? gốc — ngày rác/không tồn tại
  // hoặc khoảng đảo từng gửi thẳng upstream thành 502/rỗng khó hiểu.
  const ksrq = firstNonBlank(sp.get('ksrq'));
  const jsrq = firstNonBlank(sp.get('jsrq'));
  if (
    (ksrq && !isValidIsoDateParam(ksrq)) ||
    (jsrq && !isValidIsoDateParam(jsrq)) ||
    (ksrq && jsrq && ksrq.replace('T', ' ') > jsrq.replace('T', ' '))
  ) {
    return NextResponse.json(
      { ok: false, error: 'Khoảng ngày khám không hợp lệ (từ ngày phải trước hoặc bằng đến ngày)' },
      { status: 400 },
    );
  }
  try {
    // dot-1578: tham số trắng bỏ như thiếu, đệm trim trước upstream
    // (ngày trắng từng gửi nguyên văn cho tham số DateTime gốc).
    const data = await invokeCis('ITreatmentDmnService', 'GetPatientVisitList', {
      rows: 20, page: 1,
      xm: firstNonBlank(sp.get('xm')) || undefined,
      kssj: ksrq || undefined,
      jssj: jsrq || undefined,
    });
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi API gốc') }, { status: 502 });
  }
}
