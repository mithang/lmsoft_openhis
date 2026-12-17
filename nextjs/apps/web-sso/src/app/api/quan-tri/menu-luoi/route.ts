import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getMenuList } from '@/lib/baseapi';
import { dedupeMenuNodes, filterMenuByKeyword } from '@/lib/menu-admin';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/quan-tri/menu-luoi?keyword= — lưới menu theo vai trò, nhánh
 * non-root (dot-63 #85, mục 4: `GetMenuList`).
 * BaseAPI trả 88 node (trùng đúng 2×) — BFF dedupe theo `id` → 44 distinct
 * rồi lọc keyword client-side (tương đương `Name.Contains` phía SSO).
 * 401 khi chưa login. Nhánh root (IsRoot) không có user để probe — route này
 * chỉ trả nhánh non-root.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const keyword = req.nextUrl.searchParams.get('keyword') ?? '';
  try {
    const raw = await getMenuList(operator);
    const distinct = dedupeMenuNodes(raw);
    const rows = filterMenuByKeyword(distinct, keyword);
    return NextResponse.json({
      ok: true,
      data: rows,
      total: rows.length,
      totalDistinct: distinct.length,
      totalRaw: raw.length,
      keyword,
    });
  } catch (e) {
    const detail = friendlyErrorMessage(e, 'Lỗi máy chủ');
    return NextResponse.json({ ok: false, error: 'Không tải được lưới menu theo vai trò', detail }, { status: 502 });
  }
}
