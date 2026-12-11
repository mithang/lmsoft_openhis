import { NextRequest, NextResponse } from 'next/server';
import { getMenuList } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { blockKindExplainer, findBlocked } from '@/lib/blocked';

/**
 * GET /api/menu — menu theo vai trò (ClientsData/GetModuleDataJson).
 *
 * TRẠNG THÁI THẬT: BLOCKED-JWT. BFF tương đương là BaseAPI
 * `POST api/system/GetMenuList` — cần JWT Bearer (401 “Xác thực token thất bại”
 * khi không có). BFF không tự mint JWT, không đoán credential. Route tồn tại để
 * các trang shell gọi và nhận đúng trạng thái chặn (không menu giả).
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
    const blocked = findBlocked('menu');
    return NextResponse.json(
      {
        ok: false,
        blocked: true,
        kind: 'BLOCKED-JWT',
        error: 'Chưa kết nối được — chờ credential app nội bộ (BLOCKED-JWT)',
        detail: blockKindExplainer('BLOCKED-JWT'),
        cause: String(e),
        endpoint: blocked?.endpoint ?? '',
        unlock: blocked?.unlock ?? '',
      },
      { status: 503 },
    );
  }
}
