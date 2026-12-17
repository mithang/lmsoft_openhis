import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { DEMO_ORGANIZE_ID, getMedicalTemplates } from '@/lib/manage-api';
import { filterTemplates } from '@/lib/emr-record';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/** GET /api/benh-an/mau?bllx=&keyword= — mẫu bệnh án chỉ-đọc dot-144 (14 mẫu probe). Không sửa nội dung mẫu gốc. */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  try {
    const all = await getMedicalTemplates(operator.topOrganizeId ?? DEMO_ORGANIZE_ID);
    const data = filterTemplates(all, req.nextUrl.searchParams.get('bllx') ?? '', req.nextUrl.searchParams.get('keyword') ?? '');
    return NextResponse.json({ ok: true, data, count: data.length, total: all.length });
  } catch (e) {
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Không tải được mẫu bệnh án') }, { status: 502 });
  }
}
