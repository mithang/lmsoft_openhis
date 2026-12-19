import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { resolveTopOrganizeId } from '@/lib/catalog';
import { isSettNotFound } from '@/lib/settapi';

/**
 * GET /api/sett/lis-report?ywlx=1&mzh=&kh=&zyh= — báo cáo xét nghiệm THẬT
 * qua Sett.API 7002 (POST api/PatientAnon/PatientLisReport — KHÔNG cần JWT).
 * Tham số đúng code gốc PatientAnonService.PatientLisReport: ywlx "1" ngoại
 * trú cần mzh hoặc kh; ywlx "2" nội trú cần zyh hoặc kh. Demo KHÔNG có báo
 * cáo xét nghiệm nào (probe 2026-12-12: mzh 2410120860003, kh 10000 ngoại +
 * nội trú đều 40004 "Không tìm thấy báo cáo xét nghiệm") -> 40004 chuyển
 * thành danh sách rỗng + note (kết quả đúng, không phải lỗi kết nối).
 */
import { getPatientLisReport } from '@/lib/settapi';

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  const ywlx = (sp.get('ywlx') ?? '1').trim();
  if (ywlx !== '1' && ywlx !== '2') {
    return NextResponse.json({ ok: false, error: 'ywlx phải là "1" (ngoại trú) hoặc "2" (nội trú)' }, { status: 400 });
  }
  const params = {
    ywlx: ywlx as '1' | '2',
    mzh: (sp.get('mzh') ?? '').trim() || undefined,
    kh: (sp.get('kh') ?? '').trim() || undefined,
    zyh: (sp.get('zyh') ?? '').trim() || undefined,
  };
  if (ywlx === '1' && !params.mzh && !params.kh) {
    return NextResponse.json(
      { ok: false, error: 'Ngoại trú cần số khám bệnh hoặc số thẻ' },
      { status: 400 },
    );
  }
  if (ywlx === '2' && !params.zyh && !params.kh) {
    return NextResponse.json(
      { ok: false, error: 'Nội trú cần số nhập viện hoặc số thẻ' },
      { status: 400 },
    );
  }
  try {
    const data = await getPatientLisReport(resolveTopOrganizeId(operator), params);
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    if (isSettNotFound(e)) {
      return NextResponse.json({ ok: true, data: [], note: e.message });
    }
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502 });
  }
}
