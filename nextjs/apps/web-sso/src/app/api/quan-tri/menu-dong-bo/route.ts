import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getMenuList, getMenuListbyAppId } from '@/lib/baseapi';
import { joinMenuSync } from '@/lib/menu-admin';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/quan-tri/menu-dong-bo?appId=CIS&showSync=false — lưới đồng bộ
 * menu theo app (dot-63 #85, mục 3).
 * Không có endpoint lưới riêng trên BaseAPI: BFF gọi 2 nguồn rồi GroupJoin
 * theo `{Name, UrlAddress}` như code SSO (`GetAppMenuTreeGridJson`):
 * `GetMenuListbyAppId` theo app + `GetMenuList` theo role.
 * Demo CIS: 69 dòng, sync=0 / nonsync=69 → với showSync=false (mặc định
 * SSO) hiện đủ 69 dòng, IsSync=false toàn bộ. 401 khi chưa login.
 * Caveat: join theo tên+URL nên tên trùng / URL đổi làm lệch cờ sync.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const appId = (req.nextUrl.searchParams.get('appId') ?? 'CIS').trim() || 'CIS';
  const showSync = req.nextUrl.searchParams.get('showSync') === 'true';
  try {
    const [appNodes, roleNodes] = await Promise.all([
      getMenuListbyAppId(operator, appId),
      getMenuList(operator),
    ]);
    const joined = joinMenuSync(appNodes, roleNodes);
    const syncCount = joined.filter((r) => r.isSync).length;
    const rows = showSync ? joined.filter((r) => r.isSync) : joined;
    return NextResponse.json({
      ok: true,
      appId,
      showSync,
      data: rows,
      total: rows.length,
      totalApp: joined.length,
      syncCount,
      nonsyncCount: joined.length - syncCount,
    });
  } catch (e) {
    const detail = friendlyErrorMessage(e, 'Lỗi máy chủ');
    return NextResponse.json({ ok: false, error: 'Không tải được lưới đồng bộ menu', detail }, { status: 502 });
  }
}
