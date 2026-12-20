import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { sessionOrgCode } from '@/lib/session-org';
import {
  DEMO_ORGANIZE_ID,
  filterByKeyword,
  getCachedFullList,
  getHisOperation,
  LIS_PACS_SEARCH_FIELDS,
  paginateRows,
} from '@/lib/manage-api';
import { cleanQueryParam, conflictingQueryParams, parseDecimalIntParam } from '@/lib/text-normalize';

/**
 * GET /api/lis-pacs/his-operation?keyword=&page=&pageSize= — 13470 phẫu thuật
 * HIS thật (dot-72 #89). BFF gọi WebAPI.Manage 8016
 * `POST api/lis/HisOperationQuery` bằng app-token AuthCenter
 * (xem lib/manage-api.ts). Chỉ đọc, yêu cầu đã login.
 * TUYỆT ĐỐI không trả full list về browser: BFF lọc theo keyword rồi phân
 * trang server-side; full list cache trong bộ nhớ tối đa 60s
 * (getCachedFullList) để không gọi lại 8016 mỗi lần đổi trang.
 */
const QuerySchema = z.object({
  keyword: z.string().optional(),
  page: z.union([z.string(), z.number()]).transform((v) => parseDecimalIntParam(v)).pipe(z.number().int().min(1)).default(1),
  pageSize: z.union([z.string(), z.number()]).transform((v) => parseDecimalIntParam(v)).pipe(z.number().int().min(1).max(100)).default(15),
});

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  // dot-1690: param lặp mâu thuẫn từng bị sp.get() bỏ giá trị sau
  // im lặng (tra nhầm bệnh nhân/trang) — 400 tường minh.
  const conflicting = conflictingQueryParams(sp, ['keyword', 'page', 'pageSize']);
  if (conflicting.length > 0) {
    return NextResponse.json(
      { ok: false, error: `Tham số truy vấn bị lặp với giá trị khác nhau: ${conflicting.join(', ')}` },
      { status: 400 },
    );
  }
  const parsed = QuerySchema.safeParse({
    keyword: cleanQueryParam(sp.get('keyword')),
    page: cleanQueryParam(sp.get('page')),
    pageSize: cleanQueryParam(sp.get('pageSize')),
  });
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 });
  }
  try {
    const organizeId = sessionOrgCode(operator) || DEMO_ORGANIZE_ID;
    const rows = await getCachedFullList(`his-operation:${organizeId}`, () => getHisOperation(organizeId));
    const filtered = filterByKeyword(rows, parsed.data.keyword ?? '', LIS_PACS_SEARCH_FIELDS['his-operation']);
    const page = paginateRows(filtered, parsed.data.page, parsed.data.pageSize);
    return NextResponse.json({ ok: true, ...page });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được danh sách phẫu thuật HIS') },
      { status: 502 },
    );
  }
}
