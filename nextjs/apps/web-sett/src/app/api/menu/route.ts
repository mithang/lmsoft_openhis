import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getMenuList } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/menu — menu theo vai trò (BaseAPI POST api/system/GetMenuList).
 * Gốc Sett: ClientsDataController kế thừa ClientsDataBaseController
 * (GetModuleDataJson đọc Sys_Module qua domain service; BFF tương đương là
 * BaseAPI GetMenuList). Đã nối JWT dịch vụ (dot-160): getMenuList enrich
 * vai trò thật của người đăng nhập qua BuildLoginStatusOpr khi session
 * CheckPwd chưa có roleIdList, rồi xin menu theo vai trò — không menu giả.
 * Chỉ khi upstream thật sự lỗi mới trả 503 kind BLOCKED-JWT kèm unlock;
 * menu không còn nằm trong catalog chặn tĩnh (dot-2002 prune).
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
        error: 'Chưa kết nối được — kiểm tra mã truy cập dịch vụ.',
        detail,
        unlock: 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực.',
      },
      { status: 503 },
    );
  }
}
