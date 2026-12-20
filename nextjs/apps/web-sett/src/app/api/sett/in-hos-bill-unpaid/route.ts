import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { resolveTopOrganizeId } from '@/lib/catalog';
import { isSettNotFound } from '@/lib/settapi';

/**
 * GET /api/sett/in-hos-bill-unpaid?kh=&zyh=&xm= — hóa đơn nội trú chưa thanh
 * toán THẬT qua Sett.API 7002 (POST api/PatientAnon/InHosBillUnpaid — KHÔNG
 * cần JWT). 40004 khi không có bản ghi khớp -> danh sách rỗng + ghi rõ.
 */
import { getInHosBillUnpaid } from '@/lib/settapi';

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  const params = {
    kh: (sp.get('kh') ?? '').trim() || undefined,
    zyh: (sp.get('zyh') ?? '').trim() || undefined,
    xm: (sp.get('xm') ?? '').trim() || undefined,
  };
  try {
    const data = await getInHosBillUnpaid(resolveTopOrganizeId(operator), params);
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    if (isSettNotFound(e)) {
      return NextResponse.json({ ok: true, data: [], note: e.message });
    }
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502 });
  }
}
