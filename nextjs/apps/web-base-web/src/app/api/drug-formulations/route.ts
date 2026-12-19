import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getDrugFormulationUsageList } from '@/lib/baseapi';
import { fetchMedicineUsageNameMap } from '@/lib/code-lookups-server';
import { linkedUsageLabel } from '@/lib/drug-dictionary';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/drug-formulations — dạng bào chế ↔ cách dùng, dữ liệu thật
 * từ BaseAPI. dot-1515: gắn thêm `yfLabel` ("Tên cách dùng (mã)")
 * tra từ SysMedicine_GetUsageFloat đã allowlist; lookup lỗi giữ mã
 * thô trong yfLabel, `yfCode` gốc không đổi.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const [all, yfNames] = await Promise.all([
      getDrugFormulationUsageList(),
      fetchMedicineUsageNameMap(operator),
    ]);
    const data = all.map((r) => ({ ...r, yfLabel: linkedUsageLabel(r.yfCode, yfNames) }));
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502 });
  }
}
