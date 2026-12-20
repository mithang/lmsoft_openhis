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
      // dot-1857 + fix-forward dot-1868 (verify dot-1857 CONDITIONAL
      // PASS): BFF trim keyword chi la lop chuan hoa phong thu tai
      // bien cho nhat quan route anh em — keyword chua bao gio toi
      // GetChargeItemPage dang tho vi buildChargeItemPageQuery
      // (lib/manage-api.ts) da trim + bo keyword blank tu truoc
      // (test sett-catalog-128 khoa), client cung trim. Khong phai
      // sua loi rong gia nao dang ton tai; keyword that giu nguyen.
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
