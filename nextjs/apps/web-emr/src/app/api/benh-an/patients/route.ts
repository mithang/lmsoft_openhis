import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { DEMO_ORGANIZE_ID, getMedicalPatients } from '@/lib/manage-api';
import { parsePatientQuery } from '@/lib/emr-record';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/** GET /api/benh-an/patients — EMR chỉ-đọc dot-144, Manage 8016 app-token. Session 401, tham số sai 400, upstream lỗi 502. */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  const query = parsePatientQuery(req.nextUrl.searchParams);
  if (!query) return NextResponse.json({ ok: false, error: 'Tham số không hợp lệ (ksrq/jsrq dạng yyyy-MM-dd, ksrq ≤ jsrq)' }, { status: 400 });
  try {
    const data = await getMedicalPatients(query, operator.topOrganizeId ?? DEMO_ORGANIZE_ID);
    return NextResponse.json({ ok: true, data, count: data.length });
  } catch (e) {
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Không tải được dữ liệu bệnh án') }, { status: 502 });
  }
}
