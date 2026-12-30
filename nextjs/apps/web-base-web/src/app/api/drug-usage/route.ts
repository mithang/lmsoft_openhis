import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getMediUsageList } from '@/lib/baseapi';
import { foldSearchText, searchTextOf } from '@/lib/drug-dictionary';
import { intParamOf } from '@/lib/int-param';
import { getSession, SESSION_COOKIE, withSessionRefresh } from '@/lib/session';
import { mustChangeForbidden } from '@/lib/must-change-password';

/**
 * GET /api/drug-usage?q=&page=&rows=&yplx= — cách dùng thuốc thật từ BaseAPI.
 * API gốc không có phân trang: BFF lọc + phân trang trên danh sách trả về
 * (ghi rõ trong response: `pagedByBff: true`).
 *
 * dot-3348 (parity B, fail-closed như dot-2088 ở route danh mục khác):
 * trước đây page/rows hỏng bị nuốt thành mặc định/clamp và yplx hỏng
 * thành undefined = bỏ lọc, trả toàn bộ cách dùng như thể không lọc.
 * Nay tham số có mặt mà không phải nguyên thập phân thuần trong miền
 * -> 400; vắng mặt giữ mặc định cũ (page=1, rows=10, không lọc yplx).
 *
 * Vòng 17 S1 (F4): trần rows 50 -> 1000 để trang cách dùng lấy hết
 * danh sách bệnh viện thật trong một lần gọi (trần 50 cắt cụt lặng
 * khi dữ liệu vượt dữ liệu mẫu 43 dòng); yplx chỉ nhận 1 (thuốc Tây)
 * hoặc 2 (thuốc Đông y) theo biểu mẫu gốc — ngoài miền -> 400 thay
 * vì danh sách rỗng như không có dữ liệu; `q` so khớp không dấu và
 * mỗi dòng gắn `searchText` không dấu cho tìm kiếm phía trình duyệt
 * (trường cộng thêm, trường gốc không đổi).
 */
const intQuery = (min: number, max?: number) =>
  z
    .union([z.string(), z.number()])
    .transform((v) => (typeof v === 'number' ? v : intParamOf(v, NaN)))
    .pipe(max === undefined ? z.number().int().min(min) : z.number().int().min(min).max(max));

const QuerySchema = z.object({
  q: z.string().optional(),
  page: intQuery(1).default(1),
  rows: intQuery(1, 1000).default(10),
  yplx: intQuery(1, 2).optional(),
});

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
  const sp = req.nextUrl.searchParams;
  const parsed = QuerySchema.safeParse({
    q: sp.get('q') ?? undefined,
    page: sp.get('page') ?? undefined,
    rows: sp.get('rows') ?? undefined,
    yplx: sp.get('yplx') ?? undefined,
  });
  if (!parsed.success) {
    return withSessionRefresh(
      req,
      NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400, headers: { 'Cache-Control': 'no-store' } }),
    );
  }
  const q = foldSearchText((parsed.data.q ?? '').trim());
  const { page, rows, yplx } = parsed.data;
  try {
    const all = await getMediUsageList(undefined, yplx);
    const filtered = q
      ? all.filter((r) => searchTextOf([r.yfmc, r.yfCode, r.py]).includes(q))
      : all;
    const total = filtered.length;
    const pageRows = filtered.slice((page - 1) * rows, page * rows).map((r) => ({
      ...r,
      searchText: searchTextOf([
        r.yfmc,
        r.yfCode,
        r.py,
        r.yplx === '1' ? 'Thuốc Tây' : r.yplx === '2' ? 'Thuốc Đông y' : null,
        r.zt === '1' ? 'Đang dùng' : r.zt === '0' ? 'Ngừng dùng' : null,
      ]),
    }));
    return withSessionRefresh(
      req,
      NextResponse.json({ ok: true, pagedByBff: true, data: { rows: pageRows, total, page, records: total } }, { headers: { 'Cache-Control': 'no-store' } }),
    );
  } catch (e) {
    return withSessionRefresh(
      req,
      NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502, headers: { 'Cache-Control': 'no-store' } }),
    );
  }
}
