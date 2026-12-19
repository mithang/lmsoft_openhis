import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getMenuListbyAppId, getOrgList } from '@/lib/baseapi';
import { baseApiAppId } from '@/lib/env';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/menu — menu thật theo AppId OR (BaseAPI POST api/System/GetMenuListbyAppId).
 * ĐÃ MỞ KHÓA ở dot-107 (#59, phần admin): BFF xin JWT theo user thật từ AuthCenter
 * (GetUserToken, caller His.NextJS) rồi gọi kèm Bearer; token chỉ giữ ở server
 * (cache in-memory theo user trong user-token.ts, tự xin lại theo exp 1h),
 * KHÔNG BAO GIỜ trả token ra browser. UserId + OrganizeId lấy từ session
 * server-side — KHÔNG BAO GIỜ lấy từ client/body request.
 * Đã probe sống 2026-12-13: AppId OR → code 10000, 17 node, tất cả zt=1.
 * GIỚI HẠN THẬT: endpoint chỉ dùng được với user HospAdmin và trả toàn bộ
 * module zt=1, KHÔNG lọc theo role — sidebar hiển thị ghi chú này; user thường
 * vẫn dùng menu tĩnh cho tới khi #62 (BuildLoginStatusOpr → GetMenuList) xong.
 * 401 khi chưa login. Không trả menu giả.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const organizeId = operator.topOrganizeId?.trim()
      ? operator.topOrganizeId.trim()
      : operator.organizeId?.trim() || null;
    const [nodes, orgs] = await Promise.all([
      getMenuListbyAppId(operator),
      // Tên cơ sở thật thay GUID thô (dot-179); OrgList lỗi thì menu vẫn trả,
      // organizeName=null để UI hiện '—' (dot-1606: không fallback GUID).
      getOrgList(operator).catch(() => []),
    ]);
    // dot-1750: bỏ fallback org đầu danh sách — org session không khớp danh sách thì
    // gắn tên cơ sở đầu tiên là sai cơ sở; null để UI hiện '—' (dot-1606).
    // dot-1763 (note verify dot-1750): khớp cả organizeId lẫn topOrganizeId
    // của org như chon-co-so (session top != org.organizeId trước đây hiện
    // '—' dù org đúng có trong danh sách); tên toàn khoảng trắng -> null.
    const matchedOrg = organizeId
      ? orgs.find((o) =>
          [o.organizeId, o.topOrganizeId].some(
            (id) => id?.trim() && id.trim().toLowerCase() === organizeId.toLowerCase(),
          ),
        )
      : undefined;
    const organizeName = matchedOrg?.name?.trim() ? matchedOrg.name.trim() : null;
    return NextResponse.json({
      ok: true,
      data: {
        nodes,
        total: nodes.length,
        appId: baseApiAppId(),
        organizeId,
        organizeName,
      },
    });
  } catch (e) {
    const detail = friendlyErrorMessage(e, 'Lỗi máy chủ');
    return NextResponse.json({ ok: false, error: 'Không tải được menu hệ thống', detail }, { status: 502 });
  }
}
