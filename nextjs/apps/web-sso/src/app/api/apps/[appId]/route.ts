import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { ApiError } from '@his-next/api-client';
import { getAppDetail } from '@/lib/manage-api';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/apps/[appId] — chi tiết 1 ứng dụng đã đăng ký (dot-103 #102).
 * BFF gọi WebAPI.Manage `POST api/AppManage/ApplicationQuery` bằng app-token
 * His.NextJS → API.Manage (AuthCenter 8015). Chỉ-đọc.
 * - 401 khi chưa login (theo mẫu /api/apps dot-53).
 * - 404 khi AppId không tồn tại (8016 trả code 40004 "Không tìm thấy ứng
 *   dụng đích"). Không lộ token, không lộ secret (response không có secret).
 */
export async function GET(req: NextRequest, ctx: { params: Promise<{ appId: string }> }) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  let cleanId = '';
  try {
    const { appId } = await ctx.params;
    cleanId = decodeURIComponent(appId ?? '').trim();
  } catch {
    // dot-530: appId hỏng mã hóa (%) ném URIError — trả 400, không 500.
    return NextResponse.json({ ok: false, error: 'Mã ứng dụng không hợp lệ' }, { status: 400 });
  }
  if (!cleanId) {
    return NextResponse.json({ ok: false, error: 'Thiếu ứng dụng cần xem chi tiết' }, { status: 400 });
  }
  try {
    const app = await getAppDetail(cleanId, operator);
    return NextResponse.json({ ok: true, data: app });
  } catch (e) {
    if (e instanceof ApiError && e.code === 40004) {
      return NextResponse.json(
        { ok: false, error: `Không tìm thấy ứng dụng “${cleanId}”` },
        { status: 404 },
      );
    }
    const detail = friendlyErrorMessage(e, 'Lỗi máy chủ');
    return NextResponse.json(
      { ok: false, error: 'Không tải được chi tiết ứng dụng đã đăng ký', detail },
      { status: 502 },
    );
  }
}
