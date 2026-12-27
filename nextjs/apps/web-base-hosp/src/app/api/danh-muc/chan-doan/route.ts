import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';
import { intParamOf } from '@/lib/int-param';
import {
  filterDiagnoseByKeyword,
  getCachedHisDiagnose,
  paginateDiagnose,
} from '@/lib/manage-api';
import { organizeIdMissingResponse, sessionOrganizeId } from '@/lib/org-scope';

/**
 * GET /api/danh-muc/chan-doan?keyword=&page=&pageSize= — danh mục chẩn đoán
 * thật (dot-119 #131). BFF gọi WebAPI.Manage 8016 `POST api/lis/HisDiagnoseQuery`
 * bằng app-token His.NextJS → API.Manage (xem lib/manage-api.ts; probe-gate
 * dot-119: 37781 dòng). Chỉ đọc, yêu cầu đã login.
 * TUYỆT ĐỐI không trả full list về browser: BFF cache full list tối đa 60s,
 * lọc keyword rồi phân trang server-side (mặc định 15 dòng/trang).
 */
const QuerySchema = z.object({
  keyword: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(15),
});

export async function GET(req: NextRequest) {
  // dot-2418: guard adopt/sliding như base dispatch (dot-2416/2390) —
  // BFF hết hạn + SSO còn sống thì mint session mới, SSO chết/thiếu 401 trần;
  // mọi response sau guard bọc applySessionCookie (refresh Max-Age).
  const resolution = await getOrAdoptSession(req);
  if (!resolution) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  // dot-2878 (review156 X-26 residual): phiên hạn chế must-change
  // chặn 403 trước validate/upstream (lib/must-change-password).
  const mustChange = mustChangeForbidden(req, resolution);
  if (mustChange) return mustChange;
  const operator = resolution.operator;
  const sp = req.nextUrl.searchParams;
  // dot-2089: z.coerce.number nhận page=0x10/limit=1e2 thành phân trang
  // giả (mẫu sett dot-1683) — chỉ nguyên thập phân thuần, hỏng -> NaN -> 400.
  const parsed = QuerySchema.safeParse({
    keyword: sp.get('keyword') ?? undefined,
    page: sp.has('page') ? intParamOf(sp.get('page'), NaN) : undefined,
    pageSize: sp.has('pageSize') ? intParamOf(sp.get('pageSize'), NaN) : undefined,
  });
  if (!parsed.success) {
    return applySessionCookie(req, resolution, NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  try {
    const organizeId = sessionOrganizeId(operator);
    if (!organizeId) return applySessionCookie(req, resolution, organizeIdMissingResponse());
    const rows = await getCachedHisDiagnose(organizeId);
    const filtered = filterDiagnoseByKeyword(rows, parsed.data.keyword ?? '');
    const page = paginateDiagnose(filtered, parsed.data.page, parsed.data.pageSize);
    return applySessionCookie(req, resolution, NextResponse.json({ ok: true, ...page }));
  } catch (e) {
    return applySessionCookie(req, resolution, NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được danh mục chẩn đoán') },
      { status: 502 },
    ));
  }
}
