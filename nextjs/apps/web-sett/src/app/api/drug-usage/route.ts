import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getMediUsageList } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { intParamOf } from '@/lib/money';
import { filterDrugUsage, paginate } from '@/lib/drug-usage-dict';
import { parseYplxFilter } from '@/lib/drug-usage-dict';

/**
 * GET /api/drug-usage?q=&page=&rows=&yplx= — cách dùng thuốc thật từ BaseAPI.
 * API gốc không có phân trang: BFF lọc + phân trang trên danh sách trả về
 * (ghi rõ trong response: `pagedByBff: true`).
 * LƯU Ý (dot-9): service gốc chỉ áp dụng `yplx` khi gửi kèm `code`
 * (SysMedicineService.cs:77-85) nên BFF PHẢI tự lọc yplx phía client —
 * trước dot-9 route này nhận yplx nhưng không lọc, trả đủ 43 dòng.
 */
export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  const q = (sp.get('q') ?? '').trim().toLowerCase();
  const page = Math.max(1, intParamOf(sp.get('page'), 1) || 1); // dot-1675: page=0x10/1e2 không thành trang giả
  const rows = Math.min(50, Math.max(1, intParamOf(sp.get('rows'), 10) || 10));
  // dot-1878: yplx quanh khoang trang loc dung loai, khong roi ve tat ca.
  const yplx = parseYplxFilter(sp.get('yplx'));
  try {
    const all = await getMediUsageList();
    const filtered = filterDrugUsage(all, q, yplx);
    // dot-1633: page=1e999 -> Infinity (JSON page:null, slice rỗng giả),
    // page/rows lẻ slice lệch dòng — dùng paginate() như
    // drug-formulations: trunc + clamp trang về totalPages thật.
    const { pageRows, total, page: safePage, totalPages } = paginate(filtered, page, rows);
    return NextResponse.json({
      ok: true,
      pagedByBff: true,
      data: { rows: pageRows, total, page: safePage, records: total, totalPages },
    });
  } catch (e) {
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502 });
  }
}
