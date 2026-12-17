import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getMenuList } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/menu — menu theo vai trò (ClientsData/GetModuleDataJson → BaseAPI
 * POST api/system/GetMenuList).
 * ĐÃ MỞ KHÓA ở dot-63 (#85, mục 4): `getMenuList` giờ gọi bằng JWT theo user
 * thật + OrganizeId ở mức request, tự enrich roleIdList qua
 * BuildLoginStatusOpr khi session thiếu. Trả 88 node thô (trùng 2×) — client
 * dedupe theo `id` → 44 distinct (xem `@/lib/menu-admin`); route chuyên
 * biệt `/api/quan-tri/menu-luoi` đã dedupe sẵn.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const menu = await getMenuList(operator);
    return NextResponse.json({ ok: true, data: menu });
  } catch (e) {
    const detail = friendlyErrorMessage(e, 'Lỗi máy chủ');
    return NextResponse.json(
      { ok: false, error: 'Không tải được menu theo vai trò', detail },
      { status: 502 },
    );
  }
}
