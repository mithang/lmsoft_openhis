import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ORGANIZE_ID } from '@/lib/manage-api';
import { getStaffByDutyCode } from '@/lib/mrqc-api';

/**
 * GET /api/qc/nhan-vien — nhân viên theo chức vụ
 * (SystemManage/Common/GetStaffListByDutyCode gốc, dot-143).
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const data = await getStaffByDutyCode(
      req.nextUrl.searchParams.get('dutyCode') ?? '',
      req.nextUrl.searchParams.get('keyword') ?? '',
      operator.topOrganizeId ?? DEMO_ORGANIZE_ID,
    );
    return NextResponse.json({ ok: true, data, count: data.length });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được danh sách nhân viên') },
      { status: 502 },
    );
  }
}
