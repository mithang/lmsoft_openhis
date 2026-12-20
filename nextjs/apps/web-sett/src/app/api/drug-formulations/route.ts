import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getDrugFormulationUsageList, getMediUsageList } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { intParamOf } from '@/lib/money';
import { filterJoinedFormulations, joinFormulationUsage, paginate } from '@/lib/drug-usage-dict';
import { parseYplxFilter } from '@/lib/drug-usage-dict';

/**
 * GET /api/drug-formulations?q=&page=&rows=&yplx= — dạng bào chế ↔ cách dùng,
 * dữ liệu thật từ BaseAPI (AllowAnonymous, không JWT, không endpoint mới).
 * Gọi song song 2 endpoint rồi join tên cách dùng (yfmc) từ GetMediUsageList
 * qua từng mã trong chuỗi yfCode (xem lib/drug-usage-dict.ts — yfCode là chuỗi
 * nhiều mã cách nhau bởi dấu phẩy, không phải 1 mã).
 * Tên dạng bào chế (jxCode) không có nguồn đọc công khai -> trả mã thô + ghi
 * rõ trong `note`; API gốc không phân trang -> BFF lọc + phân trang
 * (`pagedByBff: true`). Đổi shape từ dot-8 (trả nguyên mảng) sang
 * {rows, total, page, records, totalPages} như /api/drug-usage — trong repo
 * không có client nào gọi route này nên không vỡ caller.
 */
export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  const q = (sp.get('q') ?? '').trim();
  const page = Math.max(1, intParamOf(sp.get('page'), 1) || 1); // dot-1675: page=0x10/1e2 không thành trang giả
  const rows = Math.min(50, Math.max(1, intParamOf(sp.get('rows'), 10) || 10));
  // dot-1878: yplx quanh khoang trang loc dung loai, khong roi ve tat ca.
  const yplx = parseYplxFilter(sp.get('yplx'));
  try {
    const [formulations, usages] = await Promise.all([getDrugFormulationUsageList(), getMediUsageList()]);
    const joined = joinFormulationUsage(formulations, usages);
    const filtered = filterJoinedFormulations(joined, q, yplx);
    const { pageRows, total, page: safePage, totalPages } = paginate(filtered, page, rows);
    return NextResponse.json({
      ok: true,
      pagedByBff: true,
      note: 'yfCode là chuỗi nhiều mã cách dùng cách nhau bởi dấu phẩy; yfmc đã join từ dữ liệu gốc. Chưa có tên dạng bào chế từ nguồn đọc công khai nên jxCode hiển thị mã thô.',
      data: { rows: pageRows, total, page: safePage, records: total, totalPages },
    });
  } catch (e) {
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502 });
  }
}
