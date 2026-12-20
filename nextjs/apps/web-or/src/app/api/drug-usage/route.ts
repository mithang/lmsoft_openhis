import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getMediUsageList } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { filterDrugUsage, paginate } from '@/lib/drug-usage-dict';
import type { YplxFilter } from '@/lib/drug-usage-dict';
import { intParamOf } from '@/lib/int-param';

/**
 * GET /api/drug-usage?q=&page=&rows=&yplx= — cách dùng thuốc thật từ BaseAPI.
 * API gốc không có phân trang: BFF lọc + phân trang trên danh sách trả về
 * (ghi rõ trong response: `pagedByBff: true`).
 * LƯU Ý (dot-17, sửa theo mẫu web-sett dot-9): service gốc chỉ áp dụng
 * `yplx` khi gửi kèm `code` (SysMedicineService.cs:77-85) nên BFF PHẢI tự
 * lọc yplx phía client — bản OR trước đây truyền yplx xuống service nên
 * lọc tây/đông y không có tác dụng (trả đủ 43 dòng).
 */
export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  const q = (sp.get('q') ?? '').trim().toLowerCase();
  const page = Math.max(1, intParamOf(sp.get('page'), 1) || 1);
  const rows = Math.min(50, Math.max(1, intParamOf(sp.get('rows'), 10) || 10));
  // dot-1797: yplx=' 1 ' qua so khớp trần thành '' (bỏ lọc, trả mọi loại).
  const rawYplx = (sp.get('yplx') ?? '').trim();
  const yplx: YplxFilter = rawYplx === '1' || rawYplx === '2' ? rawYplx : '';
  try {
    const all = await getMediUsageList();
    const filtered = filterDrugUsage(all, q, yplx);
    // dot-1689: page vuot total truoc day slice rong + tra page tho
    // (trang 999/trong du total>0), lech /api/drug-formulations dung
    // paginate kep trang cuoi va dashboard clampListPage dot-1674.
    const { pageRows, total, page: safePage, totalPages } = paginate(filtered, page, rows);
    return NextResponse.json({ ok: true, pagedByBff: true, data: { rows: pageRows, total, page: safePage, records: total, totalPages } });
  } catch (e) {
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502 });
  }
}
