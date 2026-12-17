import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ORGANIZE_ID, getHisDoctors } from '@/lib/manage-api';

/**
 * GET /api/qc/bac-si — danh sách bác sĩ (Manage api/lis/HisDoctorQuery,
 * selector người nhận tin QC, dot-143).
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const data = await getHisDoctors(operator.topOrganizeId ?? DEMO_ORGANIZE_ID);
    return NextResponse.json({ ok: true, data, count: data.length });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được danh sách bác sĩ') },
      { status: 502 },
    );
  }
}
