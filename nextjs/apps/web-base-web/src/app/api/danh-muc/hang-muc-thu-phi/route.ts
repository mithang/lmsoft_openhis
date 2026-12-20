import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { intParamOf } from '@/lib/int-param';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ORGANIZE_ID, getChargeItemPage } from '@/lib/manage-api';

/**
 * GET /api/danh-muc/hang-muc-thu-phi?keyword&code&offset&limit — Hạng mục thu phí,
 * phân trang server (dot-62 #81). BFF gọi WebAPI.Manage 8016
 * `POST /api/BaseData/GetChargeItemPage` bằng app-token AuthCenter
 * (xem lib/manage-api.ts). Chỉ đọc, yêu cầu đã login.
 * Mặc định: limit=15, offset=0. `code` lọc theo sfdlCode (nhóm) hoặc sfxmCode;
 * `keyword` tìm theo tên hạng mục. Trả `{ok, data, total, offset, limit}`.
 * CẢNH BÁO: tổng 23949 dòng — BFF này KHÔNG BAO GIỜ dùng GetChargeItemList.
 */
// dot-2088: z.coerce.number nhan hex/exponent/rong (0x10->16, 1e2->100, ''->0)
// thanh phan trang gia (mau sett dot-1683/cis dot-1756) — chi nguyen thap
// phan thuan qua intParamOf, dang hong -> NaN -> 400 nhu gia tri am/0 cu.
const QuerySchema = z.object({
  keyword: z.string().optional(),
  code: z.string().optional(),
  offset: z.union([z.string(), z.number()]).transform((v) => (typeof v === 'number' ? v : intParamOf(v, NaN))).pipe(z.number().int().min(0)).optional(),
  limit: z.union([z.string(), z.number()]).transform((v) => (typeof v === 'number' ? v : intParamOf(v, NaN))).pipe(z.number().int().min(1).max(100)).optional(),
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
    const page = await getChargeItemPage(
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
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được hạng mục thu phí') },
      { status: 502 },
    );
  }
}
