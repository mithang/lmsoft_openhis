import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getMenuList } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/menu — menu theo vai trò (BaseAPI POST api/system/GetMenuList).
 * Gốc Sett: ClientsDataController kế thừa ClientsDataBaseController
 * (GetModuleDataJson đọc Sys_Module qua domain service; BFF tương đương là
 * BaseAPI GetMenuList). Endpoint cần JWT nên ở đợt 3 hạn chế luôn trả
 * 503 BLOCKED-JWT với lý do thật — không trả menu giả.
 * Lưu ý: GetMenuList còn yêu cầu OrganizeId + RoleIdList không rỗng; session
 * BFF hiện chỉ có danh tính CheckPwd (không có vai trò vì BuildLoginStatusOpr
 * cũng cần JWT) nên kể cả khi có JWT, route này vẫn cần operator đầy đủ.
 * Tên menu trong Sys_Module (deferred, LOOP-1000) — nhãn Next.js
 * dùng tiếng Việt có dấu đã dịch, không đổi dữ liệu gốc.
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
      {
        ok: false,
        kind: 'BLOCKED-JWT',
        error: 'Chưa kết nối được — kiểm tra JWT dịch vụ/AuthCenter',
        detail,
        unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter; nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.',
      },
      { status: 503 },
    );
  }
}
