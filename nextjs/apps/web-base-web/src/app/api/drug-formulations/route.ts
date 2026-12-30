import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getDrugFormulationUsageList } from '@/lib/baseapi';
import { fetchFormulationNameMap, fetchMedicineUsageNameMap } from '@/lib/code-lookups-server';
import { formulationLabel, linkedUsageItems, linkedUsageLabel, searchTextOf } from '@/lib/drug-dictionary';
import { getSession, SESSION_COOKIE, withSessionRefresh } from '@/lib/session';
import { mustChangeForbidden } from '@/lib/must-change-password';

/**
 * GET /api/drug-formulations — dạng bào chế ↔ cách dùng, dữ liệu thật
 * từ BaseAPI. dot-1515: gắn thêm `yfLabel` ("Tên cách dùng (mã)")
 * tra từ SysMedicine_GetUsageFloat đã allowlist; lookup lỗi giữ mã
 * thô trong yfLabel, `yfCode` gốc không đổi. dot-1525: gắn thêm
 * `jxLabel` ("Tên dạng bào chế (mã)", tra
 * SysMedicineFormulation_GetListSelectJson đã allowlist) và
 * `yfLabels` (nhãn từng mã cho chip tab liên hệ); lookup lỗi/mã
 * ngoài danh sách zt='1' giữ nguyên mã, field gốc không đổi.
 * Vòng 17 S1 (F4): gắn thêm `searchText` không dấu để tìm kiếm
 * phía trình duyệt khớp khi gõ không dấu ("vien nen" ra "Viên nén").
 */
export async function GET(req: NextRequest) {
  // Vòng 34 S5 (residual vòng 33 S4): 401 guard no-store tường
  // minh; nhánh sau guard bọc withSessionRefresh (no-store +
  // cookie trượt) kèm header tường minh để phiên chết giữa
  // lúc chờ upstream cũng không để response dữ liệu vào cache.
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập không hợp lệ' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  const mustChange = mustChangeForbidden(req, operator);
  if (mustChange) return mustChange;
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
      searchText: searchTextOf([
        formulationLabel(r.jxCode, jxNames),
        linkedUsageLabel(r.yfCode, yfNames),
        r.jxCode,
        r.yfCode,
        r.zt === '1' ? 'Đang dùng' : r.zt === '0' ? 'Ngừng dùng' : null,
      ]),
    }));
    return withSessionRefresh(
      req,
      NextResponse.json({ ok: true, data }, { headers: { 'Cache-Control': 'no-store' } }),
    );
  } catch (e) {
    return withSessionRefresh(
      req,
      NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502, headers: { 'Cache-Control': 'no-store' } }),
    );
  }
}
