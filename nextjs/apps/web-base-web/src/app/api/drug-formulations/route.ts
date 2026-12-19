import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getDrugFormulationUsageList } from '@/lib/baseapi';
import { fetchFormulationNameMap, fetchMedicineUsageNameMap } from '@/lib/code-lookups-server';
import { formulationLabel, linkedUsageItems, linkedUsageLabel } from '@/lib/drug-dictionary';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/drug-formulations — dạng bào chế ↔ cách dùng, dữ liệu thật
 * từ BaseAPI. dot-1515: gắn thêm `yfLabel` ("Tên cách dùng (mã)")
 * tra từ SysMedicine_GetUsageFloat đã allowlist; lookup lỗi giữ mã
 * thô trong yfLabel, `yfCode` gốc không đổi. dot-1525: gắn thêm
 * `jxLabel` ("Tên dạng bào chế (mã)", tra
 * SysMedicineFormulation_GetListSelectJson đã allowlist) và
 * `yfLabels` (nhãn từng mã cho chip tab liên hệ); lookup lỗi/mã
 * ngoài danh sách zt='1' giữ nguyên mã, field gốc không đổi.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const [all, yfNames, jxNames] = await Promise.all([
      getDrugFormulationUsageList(),
      fetchMedicineUsageNameMap(operator),
      fetchFormulationNameMap(operator),
    ]);
    const data = all.map((r) => ({
      ...r,
      jxLabel: formulationLabel(r.jxCode, jxNames),
      yfLabel: linkedUsageLabel(r.yfCode, yfNames),
      yfLabels: linkedUsageItems(r.yfCode, yfNames).map((i) => i.label),
    }));
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502 });
  }
}
