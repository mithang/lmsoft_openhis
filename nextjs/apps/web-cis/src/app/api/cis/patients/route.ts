import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { invokeCis } from '@/lib/cis-api';

/**
 * GET /api/cis/patients — danh sách lượt khám ngoại trú thật (dot-148).
 * Gốc: PatientListController.SelectPatientVisitList → ITreatmentDmnService.GetPatientVisitList.
 */
export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  try {
    const data = await invokeCis('ITreatmentDmnService', 'GetPatientVisitList', {
      rows: 20, page: 1,
      xm: sp.get('xm') ?? undefined,
      kssj: sp.get('ksrq') ?? undefined,
      jssj: sp.get('jsrq') ?? undefined,
    });
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi API gốc') }, { status: 502 });
  }
}
