import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { SettApiError } from '@/lib/settapi';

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
      { ok: false, error: 'Ngoại trú (ywlx=1) cần số khám bệnh (mzh) hoặc số thẻ (kh)' },
      { status: 400 },
    );
  }
  if (ywlx === '2' && !params.zyh && !params.kh) {
    return NextResponse.json(
      { ok: false, error: 'Nội trú (ywlx=2) cần số nhập viện (zyh) hoặc số thẻ (kh)' },
      { status: 400 },
    );
  }
  try {
    const data = await getPatientLisReport(operator.topOrganizeId ?? '', params);
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    if (e instanceof SettApiError && e.code === 40004) {
      return NextResponse.json({ ok: true, data: [], note: e.message });
    }
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : 'Lỗi máy chủ' }, { status: 502 });
  }
}
