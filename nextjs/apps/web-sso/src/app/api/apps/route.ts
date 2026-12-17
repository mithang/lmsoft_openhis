import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getRegAppList } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/apps — ứng dụng đã đăng ký (Common/GetRegAppList → BaseAPI
 * POST api/system/GetRegAppList).
 * ĐÃ MỞ KHÓA ở dot-53 (#58): BFF gọi BaseAPI bằng JWT theo user thật
 * (AuthCenter GetUserToken, caller His.NextJS) — không dùng token app.
 * Trả danh sách thật (12 app trên demo, gồm His.NextJS). 401 khi chưa login.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const apps = await getRegAppList(operator);
    return NextResponse.json({ ok: true, data: apps });
  } catch (e) {
    const detail = friendlyErrorMessage(e, 'Lỗi máy chủ');
    return NextResponse.json(
      { ok: false, error: 'Không tải được danh sách ứng dụng đã đăng ký', detail },
      { status: 502 },
    );
  }
}
