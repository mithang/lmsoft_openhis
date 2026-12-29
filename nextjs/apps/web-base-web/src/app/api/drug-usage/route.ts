import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getMediUsageList } from '@/lib/baseapi';
import { intParamOf } from '@/lib/int-param';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/drug-usage?q=&page=&rows=&yplx= — cách dùng thuốc thật từ BaseAPI.
 * API gốc không có phân trang: BFF lọc + phân trang trên danh sách trả về
 * (ghi rõ trong response: `pagedByBff: true`).
 *
 * dot-3348 (parity B, fail-closed như dot-2088 ở route danh mục khác):
 * trước đây page/rows hỏng bị nuốt thành mặc định/clamp và yplx hỏng
 * thành undefined = bỏ lọc, trả toàn bộ cách dùng như thể không lọc.
 * Nay tham số có mặt mà không phải nguyên thập phân thuần trong miền
 * (page>=1, rows 1..50, yplx nguyên) -> 400; vắng mặt giữ mặc định cũ
 * (page=1, rows=10, không lọc yplx). Client thật gửi page=1&rows=50.
 */
const intQuery = (min: number, max?: number) =>
  z
    .union([z.string(), z.number()])
    .transform((v) => (typeof v === 'number' ? v : intParamOf(v, NaN)))
    .pipe(max === undefined ? z.number().int().min(min) : z.number().int().min(min).max(max));

const QuerySchema = z.object({
  q: z.string().optional(),
  page: intQuery(1).default(1),
  rows: intQuery(1, 50).default(10),
  yplx: intQuery(-2147483648, 2147483647).optional(),
});

export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  const parsed = QuerySchema.safeParse({
    q: sp.get('q') ?? undefined,
    page: sp.get('page') ?? undefined,
    rows: sp.get('rows') ?? undefined,
    yplx: sp.get('yplx') ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 });
  }
  const q = (parsed.data.q ?? '').trim().toLowerCase();
  const { page, rows, yplx } = parsed.data;
  try {
    const all = await getMediUsageList(undefined, yplx);
    const filtered = q
      ? all.filter((r) => `${r.yfmc ?? ''} ${r.yfCode ?? ''} ${r.py ?? ''}`.toLowerCase().includes(q))
      : all;
    const total = filtered.length;
    const pageRows = filtered.slice((page - 1) * rows, page * rows);
    return NextResponse.json({ ok: true, pagedByBff: true, data: { rows: pageRows, total, page, records: total } });
  } catch (e) {
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502 });
  }
}
