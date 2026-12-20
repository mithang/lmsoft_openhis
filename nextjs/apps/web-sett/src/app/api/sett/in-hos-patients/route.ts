import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { resolveTopOrganizeId } from '@/lib/catalog';
import { isSettNotFound } from '@/lib/settapi';

/**
 * GET /api/sett/in-hos-patients?kh=&zjh=&xm=&zyh= — bệnh nhân nội trú THẬT qua
 * Sett.API 7002 (POST api/PatientAnon/InHosPatientQuery — KHÔNG cần JWT).
 * Không có bản ghi khớp -> Sett.API trả 40004, BFF chuyển thành danh sách
 * rỗng + ghi rõ (kết quả đúng, không phải lỗi kết nối).
 */
import { getInHosPatientQuery } from '@/lib/settapi';

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  const params = {
    kh: (sp.get('kh') ?? '').trim() || undefined,
    zjh: (sp.get('zjh') ?? '').trim() || undefined,
    xm: (sp.get('xm') ?? '').trim() || undefined,
    zyh: (sp.get('zyh') ?? '').trim() || undefined,
  };
  try {
    const data = await getInHosPatientQuery(resolveTopOrganizeId(operator), params);
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    if (isSettNotFound(e)) {
      return NextResponse.json({ ok: true, data: [], note: e.message });
    }
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502 });
  }
}
