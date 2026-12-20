import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getMenuListbyAppId, getOrgList } from '@/lib/baseapi';
import { baseApiAppId } from '@/lib/env';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { stripCisSensitive } from '@/lib/cis-sensitive';
import { resolveSessionOrgName, sessionOrgCode } from '@/lib/session-org';

/**
 * GET /api/menu — menu thật theo AppId CIS (BaseAPI POST api/System/GetMenuListbyAppId).
 * ĐÃ MỞ KHÓA ở dot-54 (#59, phần admin): BFF xin JWT theo user thật từ AuthCenter
 * (GetUserToken, caller His.NextJS) rồi gọi kèm Bearer; token chỉ giữ ở server
 * (cache in-memory theo user trong user-token.ts, tự xin lại theo exp 1h),
 * KHÔNG BAO GIỜ trả token ra browser. UserId + OrganizeId lấy từ session
 * server-side — KHÔNG BAO GIỜ lấy từ client/body request.
 * Đã probe sống 2026-12-13: AppId CIS → code 10000, 69 node, tất cả zt=1.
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
    // dot-1578: top trắng lùi organizeId, mã đệm trim, trống -> null.
    const organizeId = sessionOrgCode(operator) || null;
    const [nodes, orgs] = await Promise.all([
      getMenuListbyAppId(operator),
      // Tên cơ sở thật thay GUID thô (dot-179); OrgList lỗi thì menu vẫn trả,
      // organizeName=null để UI fallback GUID cắt ngắn.
      getOrgList(operator).catch(() => []),
    ]);
    // dot-1519: khớp chặt qua resolver chung (exact trước, mơ hồ/không
    // khớp -> null để UI fallback mã cắt ngắn); bỏ fallback tổ chức đầu danh sách
    // từng hiện tên cơ sở khác khi phiên không khớp tổ chức nào.
    const organizeName = resolveSessionOrgName(orgs, operator);
    return NextResponse.json({
      ok: true,
      data: {
        // dot-1376: node organizeId/appId không consumer; appId/organizeId
        // cấp trên giữ (RealMenu hiện tổ chức hiện tại). dot-1392: parentId
        // vào denylist (khoa/dinh dưỡng không consumer) nhưng menu giữ qua
        // keep — RealMenu groupMenuByWorkspace dựng cây theo parentId.
        nodes: stripCisSensitive(nodes, new Set(['parentid'])),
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
