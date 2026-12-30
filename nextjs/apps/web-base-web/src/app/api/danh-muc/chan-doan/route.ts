import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { intParamOf } from '@/lib/int-param';
import { getSession, SESSION_COOKIE, withSessionRefresh } from '@/lib/session';
import {
  filterDiagnoseByKeyword,
  getCachedHisDiagnose,
  paginateDiagnose,
  resolveManageOrganizeId,
} from '@/lib/manage-api';
import { mustChangeForbidden } from '@/lib/must-change-password';

/**
 * GET /api/danh-muc/chan-doan?keyword=&page=&pageSize= — danh mục chẩn đoán
 * thật (dot-119 #131). BFF gọi WebAPI.Manage 8016 `POST api/lis/HisDiagnoseQuery`
 * bằng app-token His.NextJS → API.Manage (xem lib/manage-api.ts; probe-gate
 * dot-119: 37781 dòng). Chỉ đọc, yêu cầu đã login.
 * TUYỆT ĐỐI không trả full list về browser: BFF cache full list tối đa 60s,
 * lọc keyword rồi phân trang server-side (mặc định 15 dòng/trang).
 */
// dot-2088: z.coerce.number nhận hex/exponent/rỗng (0x10->16, 1e2->100, ''->0)
// thành phân trang giả (mẫu sett dot-1683/cis dot-1756) — chỉ nguyên thập
// phân thuần qua intParamOf, dạng hỏng -> NaN -> 400 như giá trị âm/0 cũ.
const QuerySchema = z.object({
  // dot-r15-s3: giới hạn độ dài từ khóa fail-closed (400) — từ khóa
  // khổng lồ không được đưa vào lọc toàn danh mục ở BFF.
  keyword: z.string().max(200).optional(),
  page: z.union([z.string(), z.number()]).transform((v) => (typeof v === 'number' ? v : intParamOf(v, NaN))).pipe(z.number().int().min(1)).default(1),
  pageSize: z.union([z.string(), z.number()]).transform((v) => (typeof v === 'number' ? v : intParamOf(v, NaN))).pipe(z.number().int().min(1).max(100)).default(15),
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
    keyword: sp.get('keyword') ?? undefined,
    page: sp.get('page') ?? undefined,
    pageSize: sp.get('pageSize') ?? undefined,
  });
  if (!parsed.success) {
    return withSessionRefresh(
      req,
      NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400, headers: { 'Cache-Control': 'no-store' } }),
    );
  }
  try {
    const organizeId = resolveManageOrganizeId(operator);
    const rows = await getCachedHisDiagnose(organizeId);
    const filtered = filterDiagnoseByKeyword(rows, parsed.data.keyword ?? '');
    const page = paginateDiagnose(filtered, parsed.data.page, parsed.data.pageSize);
    return withSessionRefresh(
      req,
      NextResponse.json({ ok: true, ...page }, { headers: { 'Cache-Control': 'no-store' } }),
    );
  } catch (e) {
    return withSessionRefresh(
      req,
      NextResponse.json(
        { ok: false, error: friendlyErrorMessage(e, 'Không tải được danh mục chẩn đoán') },
        { status: 502, headers: { 'Cache-Control': 'no-store' } },
      ),
    );
  }
}
