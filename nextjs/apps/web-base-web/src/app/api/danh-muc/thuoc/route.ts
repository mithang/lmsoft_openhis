import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ORGANIZE_ID, getMedicinePage } from '@/lib/manage-api';

/**
 * GET /api/danh-muc/thuoc?keyword&code&offset&limit — Danh mục thuốc, phân trang
 * server (dot-62 #81). BFF gọi WebAPI.Manage 8016
 * `POST /api/BaseData/GetMedicinePage` bằng app-token AuthCenter
 * (xem lib/manage-api.ts). Chỉ đọc, yêu cầu đã login.
 * Mặc định: limit=15, offset=0. `keyword` khớp ypCode == hoặc ypmc Contains;
 * `code` lọc theo dlCode (nhóm thuốc). Trả `{ok, data, total, offset, limit}`.
 */
const QuerySchema = z.object({
  keyword: z.string().optional(),
  code: z.string().optional(),
  offset: z.coerce.number().int().min(0).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const parsed = QuerySchema.safeParse({
    keyword: req.nextUrl.searchParams.get('keyword') ?? undefined,
    code: req.nextUrl.searchParams.get('code') ?? undefined,
    offset: req.nextUrl.searchParams.get('offset') ?? undefined,
    limit: req.nextUrl.searchParams.get('limit') ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 });
  }
  try {
    const page = await getMedicinePage(
      {
        keyword: parsed.data.keyword ?? '',
        code: parsed.data.code,
        offset: parsed.data.offset ?? 0,
        limit: parsed.data.limit ?? 15,
      },
      operator.topOrganizeId ?? DEMO_ORGANIZE_ID,
    );
    return NextResponse.json({
      ok: true,
      data: page.rows,
      total: page.total,
      offset: parsed.data.offset ?? 0,
      limit: parsed.data.limit ?? 15,
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được danh mục thuốc') },
      { status: 502 },
    );
  }
}
