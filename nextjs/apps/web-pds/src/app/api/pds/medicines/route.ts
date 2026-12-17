import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ORGANIZE_ID, getMedicineList, paginateRows } from '@/lib/pds-api';

/**
 * GET /api/pds/medicines?keyword=&page=1&pageSize=10 — danh mục thuốc để chọn
 * thuốc tra cứu (dot-73 #82: lấy ypId thật cho trang bộ phận nhà thuốc).
 * BFF gọi WebAPI.Manage 8016 `GetMedicineList` (300 dòng demo), cache 60s,
 * lọc BFF-side theo tên/mã/mã PY. Chỉ đọc, yêu cầu đã login.
 */
const QuerySchema = z.object({
  keyword: z.string().optional().default(''),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(10),
});

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  const parsed = QuerySchema.safeParse({
    keyword: sp.get('keyword') ?? undefined,
    page: sp.get('page') ?? undefined,
    pageSize: sp.get('pageSize') ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 });
  }
  const { keyword, page, pageSize } = parsed.data;
  const organizeId = operator.topOrganizeId ?? DEMO_ORGANIZE_ID;
  try {
    const all = await getMedicineList(organizeId);
    const q = keyword.trim().toLowerCase();
    const filtered = q
      ? all.filter(
          (m) =>
            (m.ypmc ?? '').toLowerCase().includes(q) ||
            (m.ypCode ?? '').toLowerCase().includes(q) ||
            (m.py ?? '').toLowerCase().includes(q),
        )
      : all;
    const paged = paginateRows(
      filtered.map((m) => ({ ypId: m.ypId, ypCode: m.ypCode, ypmc: m.ypmc, ypgg: m.ypgg, zxdw: m.zxdw, py: m.py })),
      page,
      pageSize,
    );
    return NextResponse.json({ ok: true, pagedByBff: true, ...paged });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được danh mục thuốc') },
      { status: 502 },
    );
  }
}
