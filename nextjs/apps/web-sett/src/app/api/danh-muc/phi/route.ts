import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { resolveOrganizeId } from '@/lib/catalog';
import { DEMO_ORGANIZE_ID, getChargeItemPage, parsePageParams } from '@/lib/manage-api';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/danh-muc/phi — danh mục phí / giá dịch vụ THẬT qua
 * WebAPI.Manage 8016 `POST /api/BaseData/GetChargeItemPage`
 * (app-token His.NextJS → API.Manage, dot-116 #128; probe research-14
 * 14f total 23949). Phân trang server-side + tìm kiếm keyword phía API
 * (không tải toàn bộ về browser). Cùng mã phí có thể lặp nhiều dòng do
 * join `dllx` — trả nguyên văn, không khử trùng.
 * Chưa login → 401; tham số phân trang sai → 400; lỗi upstream → 502.
 * Token chỉ ở server, không trả ra browser. Không mock.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  let params: { page: number; pageSize: number };
  try {
    params = parsePageParams(req.nextUrl.searchParams);
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Tham số không hợp lệ') },
      { status: 400 },
    );
  }
  try {
    const organizeId = resolveOrganizeId(operator) || DEMO_ORGANIZE_ID;
    const page = await getChargeItemPage(organizeId, {
      // dot-1857: client da trim nhung BFF la noi duy nhat chua trim
      // keyword (moi route anh em deu trim) — keyword quanh khoang
      // trang gui thang xuong GetChargeItemPage: goc .NET
      // ChargeItemService chi IsNullOrWhiteSpace roi sfxmCode == /
      // sfxmmc.Contains(keyword tho -> rong gia. Trim tai BFF nhu
      // nguoi-dung z.string().trim(); keyword that giu nguyen.
      keyword: (req.nextUrl.searchParams.get('keyword') ?? '').trim(),
      page: params.page,
      pageSize: params.pageSize,
    });
    return NextResponse.json({
      ok: true,
      data: page.rows,
      total: page.total,
      page: page.page,
      pageSize: page.pageSize,
      totalPages: page.totalPages,
      found: page.rows.length > 0,
      source: { endpoint: 'GetChargeItemPage' },
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') },
      { status: 502 },
    );
  }
}
