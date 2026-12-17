import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { baseApiAppId } from '@/lib/env';
import { getMenuListbyAppId, getOrgList } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/menu — menu thật theo ứng dụng (BaseAPI
 * POST api/system/GetMenuListbyAppId).
 * ĐÃ MỞ KHÓA ở dot-54 (#59, phần admin): BFF gọi BaseAPI bằng JWT theo user
 * thật (AuthCenter GetUserToken, caller His.NextJS) — không dùng token app,
 * token chỉ giữ ở server, không trả ra client. 401 khi chưa login.
 *
 * Giới hạn thật: endpoint chỉ dùng được với user HospAdmin và trả toàn bộ
 * Sys_Module zt=1, KHÔNG lọc theo role (xem getMenuListbyAppId) — route này
 * trả menu thật cho admin; user thường vẫn dùng menu tĩnh tới khi #62 xong.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const organizeId = operator.topOrganizeId ?? null;
    const [nodes, orgs] = await Promise.all([
      getMenuListbyAppId(operator),
      // Tên cơ sở thật thay GUID thô (dot-179); OrgList lỗi thì menu vẫn trả.
      getOrgList(operator).catch(() => []),
    ]);
    const organizeName =
      orgs.find((o) => o.organizeId && organizeId && o.organizeId.toLowerCase() === organizeId.toLowerCase())?.name ??
      orgs[0]?.name ??
      null;
    return NextResponse.json({
      ok: true,
      data: {
        nodes,
        total: nodes.length,
        appId: baseApiAppId(),
        organization: { organizeId, organizeName },
      },
    });
  } catch (e) {
    const detail = friendlyErrorMessage(e, 'Lỗi máy chủ');
    return NextResponse.json(
      { ok: false, error: 'Không tải được menu hệ thống (chỉ dành cho quản trị viên)', detail },
      { status: 502 },
    );
  }
}
