import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getMediUsageList } from '@/lib/baseapi';
import { requireApiOperator } from '@/lib/require-operator';
import { normalizeSearchText } from '@/lib/browse-filter';
import { intParamOf } from '@/lib/int-param';

/**
 * GET /api/drug-usage?q=&page=&rows=&yplx= — cách dùng thuốc thật từ BaseAPI.
 * API gốc không có phân trang: BFF lọc + phân trang trên danh sách trả về
 * (ghi rõ trong response: `pagedByBff: true`).
 */
export async function GET(req: NextRequest) {
  const guard = requireApiOperator(req);
  if (!guard) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const { withRefresh } = guard;
  const sp = req.nextUrl.searchParams;
  const q = normalizeSearchText(sp.get('q') ?? '').trim();
  // dot-1629: page/rows số nguyên kẹp biên (2.5/Infinity trước đây cắt
  // dòng lệch hoặc rỗng); yplx chỉ nhận 1/2 như trang chủ, giá trị khác
  // bỏ qua thay vì gửi NaN lên hệ thống gốc thành lỗi 502.
  // dot-2087: guard finite/floor cũ vẫn cho '0x10'->16/'1e2'->100 qua;
  // intParamOf (mẫu sett dot-1675/dot-2086) chỉ nhận thập phân thuần,
  // còn lại fallback rồi kẹp biên như cũ.
  const page = Math.max(1, intParamOf(sp.get('page'), 1) || 1);
  const rows = Math.min(50, Math.max(1, intParamOf(sp.get('rows'), 10) || 10));
  const yplxParam = sp.get('yplx');
  const yplx = yplxParam === '1' || yplxParam === '2' ? Number(yplxParam) : undefined;
  try {
    const all = await getMediUsageList(undefined, yplx);
    const filtered = q
      ? all.filter((r) => normalizeSearchText(`${r.yfmc ?? ''} ${r.yfCode ?? ''} ${r.py ?? ''}`).includes(q))
      : all;
    const total = filtered.length;
    const pageRows = filtered.slice((page - 1) * rows, page * rows);
    return withRefresh(NextResponse.json({ ok: true, pagedByBff: true, data: { rows: pageRows, total, page, records: total } }));
  } catch (e) {
    return withRefresh(NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502 }));
  }
}
