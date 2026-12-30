import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { intParamOf } from '@/lib/int-param';
import { getSession, SESSION_COOKIE, withSessionRefresh } from '@/lib/session';
import { getMedicinePage, resolveManageOrganizeId } from '@/lib/manage-api';
import { mustChangeForbidden } from '@/lib/must-change-password';

/**
 * GET /api/danh-muc/thuoc?keyword&code&offset&limit — Danh mục thuốc, phân trang
 * server (dot-62 #81). BFF gọi WebAPI.Manage 8016
 * `POST /api/BaseData/GetMedicinePage` bằng app-token AuthCenter
 * (xem lib/manage-api.ts). Chỉ đọc, yêu cầu đã login.
 * Mặc định: limit=15, offset=0. `keyword` khớp ypCode == hoặc ypmc Contains;
 * `code` lọc theo dlCode (nhóm thuốc). Trả `{ok, data, total, offset, limit}`.
 */
// dot-2088: z.coerce.number nhận hex/exponent/rỗng (0x10->16, 1e2->100, ''->0)
// thành phân trang giả (mẫu sett dot-1683/cis dot-1756) — chỉ nguyên thập
// phân thuần qua intParamOf, dạng hỏng -> NaN -> 400 như giá trị âm/0 cũ.
const QuerySchema = z.object({
  keyword: z.string().optional(),
  code: z.string().optional(),
  offset: z.union([z.string(), z.number()]).transform((v) => (typeof v === 'number' ? v : intParamOf(v, NaN))).pipe(z.number().int().min(0)).optional(),
  limit: z.union([z.string(), z.number()]).transform((v) => (typeof v === 'number' ? v : intParamOf(v, NaN))).pipe(z.number().int().min(1).max(100)).optional(),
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
  const parsed = QuerySchema.safeParse({
    keyword: req.nextUrl.searchParams.get('keyword') ?? undefined,
    code: req.nextUrl.searchParams.get('code') ?? undefined,
    offset: req.nextUrl.searchParams.get('offset') ?? undefined,
    limit: req.nextUrl.searchParams.get('limit') ?? undefined,
  });
  if (!parsed.success) {
    return withSessionRefresh(
      req,
      NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400, headers: { 'Cache-Control': 'no-store' } }),
    );
  }
  try {
    const page = await getMedicinePage(
      {
        keyword: parsed.data.keyword ?? '',
        code: parsed.data.code,
        offset: parsed.data.offset ?? 0,
        limit: parsed.data.limit ?? 15,
      },
      resolveManageOrganizeId(operator),
    );
    return withSessionRefresh(
      req,
      NextResponse.json(
        {
          ok: true,
          data: page.rows,
          total: page.total,
          offset: parsed.data.offset ?? 0,
          limit: parsed.data.limit ?? 15,
        },
        { headers: { 'Cache-Control': 'no-store' } },
      ),
    );
  } catch (e) {
    return withSessionRefresh(
      req,
      NextResponse.json(
        { ok: false, error: friendlyErrorMessage(e, 'Không tải được danh mục thuốc') },
        { status: 502, headers: { 'Cache-Control': 'no-store' } },
      ),
    );
  }
}
