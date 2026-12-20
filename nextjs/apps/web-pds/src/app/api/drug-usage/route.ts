import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getMediUsageList } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { filterDrugUsage } from '@/lib/drug-usage-dict';
import type { YplxFilter } from '@/lib/drug-usage-dict';
import { intParamOf } from '@/lib/int-param';

/**
 * GET /api/drug-usage?q=&page=&rows=&yplx= — cách dùng thuốc thật từ BaseAPI.
 * API gốc không có phân trang: BFF lọc + phân trang trên danh sách trả về
 * (ghi rõ trong response: `pagedByBff: true`).
 * LƯU Ý (mẫu web-sett #8, áp dụng cho PDS #26 dot-17): service gốc chỉ áp dụng
 * `yplx` khi gửi kèm `code` (SysMedicineService.cs:77-85) nên BFF PHẢI tự lọc
 * yplx phía client — bản PDS đợt 3 đẩy yplx xuống service nên lọc yplx không
 * có hiệu lực (trả đủ 43 dòng dù chọn tây/đông y); đã sửa sang filterDrugUsage.
 */
export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  const q = (sp.get('q') ?? '').trim().toLowerCase();
  const page = Math.max(1, intParamOf(sp.get('page'), 1) || 1);
  const rows = Math.min(50, Math.max(1, intParamOf(sp.get('rows'), 10) || 10));
  const rawYplx = sp.get('yplx') ?? '';
  const yplx: YplxFilter = rawYplx === '1' || rawYplx === '2' ? rawYplx : '';
  try {
    const all = await getMediUsageList();
    const filtered = filterDrugUsage(all, q, yplx);
    const total = filtered.length;
    const pageRows = filtered.slice((page - 1) * rows, page * rows);
    return NextResponse.json({ ok: true, pagedByBff: true, data: { rows: pageRows, total, page, records: total } });
  } catch (e) {
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502 });
  }
}
