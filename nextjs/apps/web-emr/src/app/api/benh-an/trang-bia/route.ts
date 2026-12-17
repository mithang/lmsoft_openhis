import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { DEMO_ORGANIZE_ID, getMedicalHomeRecord } from '@/lib/manage-api';
import { parseZyhQuery } from '@/lib/emr-record';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/** GET /api/benh-an/trang-bia?zyh= — trang bìa BASY chỉ-đọc dot-144. Chưa có trang bìa (40004) → data null trung thực. */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  const query = parseZyhQuery(req.nextUrl.searchParams);
  if (!query) return NextResponse.json({ ok: false, error: 'Tham số không hợp lệ (zyh không được rỗng)' }, { status: 400 });
  try {
    const data = await getMedicalHomeRecord(query.zyh, operator.topOrganizeId ?? DEMO_ORGANIZE_ID);
    return NextResponse.json({ ok: true, data, count: data ? 1 : 0 });
  } catch (e) {
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Không tải được trang bìa bệnh án') }, { status: 502 });
  }
}
