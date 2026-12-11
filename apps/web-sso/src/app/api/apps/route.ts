import { NextRequest, NextResponse } from 'next/server';
import { getRegAppList } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/apps — ứng dụng đã đăng ký (Common/GetRegAppList → BaseAPI
 * POST api/system/GetRegAppList). Endpoint cần JWT nên ở P2 hạn chế luôn trả
 * 503 BLOCKED-JWT với lý do thật — không trả danh sách ứng dụng giả.
 * Khi mở khóa (có JWT), route này trả danh sách thật cho cổng chọn ứng dụng.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const apps = await getRegAppList();
    return NextResponse.json({ ok: true, data: apps });
  } catch (e) {
    const detail = e instanceof Error ? e.message : 'Lỗi máy chủ';
    return NextResponse.json(
      {
        ok: false,
        kind: 'BLOCKED-JWT',
        error: 'Chưa kết nối được — chờ credential app nội bộ (BLOCKED-JWT)',
        detail,
        unlock: 'Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016).',
      },
      { status: 503 },
    );
  }
}
