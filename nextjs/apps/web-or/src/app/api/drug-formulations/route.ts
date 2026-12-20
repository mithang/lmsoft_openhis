import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getDrugFormulationUsageList, getMediUsageList } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { filterJoinedFormulations, joinFormulationUsage, paginate } from '@/lib/drug-usage-dict';
import type { YplxFilter } from '@/lib/drug-usage-dict';
import { intParamOf } from '@/lib/int-param';

/**
 * GET /api/drug-formulations?q=&page=&rows=&yplx= — dạng bào chế ↔ cách dùng,
 * dữ liệu thật từ BaseAPI (AllowAnonymous, không JWT, không endpoint mới).
 * Gọi song song 2 endpoint rồi join tên cách dùng (yfmc) từ GetMediUsageList
 * qua từng mã trong chuỗi yfCode (xem lib/drug-usage-dict.ts — yfCode là chuỗi
 * nhiều mã cách nhau bởi dấu phẩy, không phải 1 mã).
 * Tên dạng bào chế (jxCode) không có nguồn đọc công khai -> trả mã thô + ghi
 * rõ trong `note`; API gốc không phân trang -> BFF lọc + phân trang
 * (`pagedByBff: true`). Đổi shape từ bản OR trước (trả nguyên mảng) sang
 * {rows, total, page, records, totalPages} như /api/drug-usage và mẫu
 * web-sett — trong repo không có client nào gọi route này trước dot-17 nên
 * không vỡ caller.
 */
export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  const q = (sp.get('q') ?? '').trim();
  const page = Math.max(1, intParamOf(sp.get('page'), 1) || 1);
  const rows = Math.min(50, Math.max(1, intParamOf(sp.get('rows'), 10) || 10));
  // dot-1797: yplx=' 1 ' qua so khớp trần thành '' (bỏ lọc, trả mọi loại).
  const rawYplx = (sp.get('yplx') ?? '').trim();
  const yplx: YplxFilter = rawYplx === '1' || rawYplx === '2' ? rawYplx : '';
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
