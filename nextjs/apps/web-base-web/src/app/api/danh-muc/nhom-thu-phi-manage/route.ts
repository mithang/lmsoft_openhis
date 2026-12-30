import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE, withSessionRefresh } from '@/lib/session';
import { getChargeCategory, resolveManageOrganizeId } from '@/lib/manage-api';
import { mustChangeForbidden } from '@/lib/must-change-password';

/**
 * GET /api/danh-muc/nhom-thu-phi-manage?keyword — 57 nhóm thu phí thật
 * (dot-62 #81). BFF gọi WebAPI.Manage 8016 `POST /api/BaseData/GetChargeCategory`
 * bằng app-token AuthCenter (xem lib/manage-api.ts). Chỉ đọc, yêu cầu đã login.
 * Tên route thêm hậu tố `-manage` để khỏi va chạm route dot-55
 * `/api/danh-muc/nhom-thu-phi` (BaseAPI GetsysMajorClassList).
 * `keyword` khớp `dlCode ==` hoặc `dlmc Contains`.
 */
const QuerySchema = z.object({ keyword: z.string().optional() });

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    // Vòng 34 S1: 401 guard không qua withSessionRefresh nên
    // no-store tường minh như response auth khác.
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }
  const mustChange = mustChangeForbidden(req, operator);
  if (mustChange) return mustChange;
  const parsed = QuerySchema.safeParse({ keyword: req.nextUrl.searchParams.get('keyword') ?? undefined });
  if (!parsed.success) {
    return withSessionRefresh(req, NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  try {
    const rows = await getChargeCategory(
      parsed.data.keyword ?? '',
      resolveManageOrganizeId(operator),
    );
    return withSessionRefresh(req, NextResponse.json({ ok: true, data: rows, count: rows.length }));
  } catch (e) {
    return withSessionRefresh(
      req,
      NextResponse.json(
        { ok: false, error: friendlyErrorMessage(e, 'Không tải được nhóm thu phí') },
        { status: 502 },
      ),
    );
  }
}
