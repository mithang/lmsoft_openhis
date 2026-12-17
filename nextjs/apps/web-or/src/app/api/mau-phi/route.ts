import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { parsePageParams } from '@/lib/manage-api';
import {
  chargeError,
  chargeOk,
  chargeUnauthorized,
  fetchChargeItemPage,
  getChargeOperator,
} from '@/lib/charge-items';

/**
 * GET /api/mau-phi?keyword?&page?&pageSize? — danh mục hạng mục phí
 * chỉ-đọc cho OR /mau-phi (dot-133 #146). Nguồn WebAPI.Manage 8016
 * `POST /api/BaseData/GetChargeItemPage` app-token His.NextJS→API.Manage
 * (mẫu HOSP dot-81/116, total 23949); OrganizeId lấy từ session
 * server-side, KHÔNG nhận từ client. Phân trang server-side; keyword
 * khớp sfxmCode hoặc sfxmmc.Contains. 401 chưa login, 400 tham số sai,
 * 502 upstream lỗi. Chuẩn {ok,data,total,page,pageSize,totalPages,source}.
 */
const QuerySchema = z.object({
  keyword: z.string().trim().max(100).default(''),
});

export async function GET(req: NextRequest) {
  const operator = getChargeOperator(req);
  if (!operator) return chargeUnauthorized();
  const parsed = QuerySchema.safeParse({
    keyword: req.nextUrl.searchParams.get('keyword') ?? '',
  });
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Tham số truy vấn không hợp lệ', kind: 'VALIDATION' },
      { status: 400 },
    );
  }
  let params: { page: number; pageSize: number };
  try {
    params = parsePageParams(req.nextUrl.searchParams);
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Tham số không hợp lệ'), kind: 'VALIDATION' },
      { status: 400 },
    );
  }
  try {
    return chargeOk(
      await fetchChargeItemPage(operator, {
        keyword: parsed.data.keyword,
        page: params.page,
        pageSize: params.pageSize,
      }),
    );
  } catch (e) {
    return chargeError(e);
  }
}
