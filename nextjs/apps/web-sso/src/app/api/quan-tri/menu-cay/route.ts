import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getMenuListbyAppId } from '@/lib/baseapi';
import { buildMenuTree } from '@/lib/menu-admin';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/quan-tri/menu-cay?appId=His.SSO — cây menu theo ứng dụng
 * (dot-63 #85, mục 1/2: `GetMenuListbyAppId`).
 * Trả list phẳng 200 node (His.SSO) + số gốc / số mồ côi; client dựng cây
 * theo `parentId` (xem `@/lib/menu-admin` `buildMenuTree`). 401 khi chưa login.
 * Caveat: service luôn loại subtree "Quan ly he thong" (15 dòng).
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const appId = (req.nextUrl.searchParams.get('appId') ?? 'His.SSO').trim() || 'His.SSO';
  try {
    const nodes = await getMenuListbyAppId(operator, appId);
    const tree = buildMenuTree(nodes);
    return NextResponse.json({
      ok: true,
      appId,
      data: nodes,
      total: nodes.length,
      rootCount: tree.roots.length,
      orphanCount: tree.orphans.length,
    });
  } catch (e) {
    const detail = friendlyErrorMessage(e, 'Lỗi máy chủ');
    return NextResponse.json({ ok: false, error: 'Không tải được cây menu', detail }, { status: 502 });
  }
}
