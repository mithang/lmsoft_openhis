import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getMenuList } from '@/lib/baseapi';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';

/**
 * GET /api/menu — menu theo vai trò thật (BaseAPI POST api/system/GetMenuList).
 * dot-160: BFF gọi bằng JWT dịch vụ His.NextJS qua AuthCenter
 * (`getServiceToken`, env SVC_NEXTJS_*), enrich vai trò người dùng đã đăng
 * nhập qua BuildLoginStatusOpr trước khi xin menu — không menu giả, không
 * còn 503 BLOCKED-JWT. Session bắt buộc (401 khi chưa đăng nhập); upstream
 * lỗi trả 502 kèm lỗi thật. Vendor có thể trả node trùng 2× (dot-63) nên
 * BFF dedupe theo `id` khi có.
 */
export async function GET(req: NextRequest) {
  // dot-2418: guard adopt/sliding như base dispatch (dot-2416/2390) —
  // BFF hết hạn + SSO còn sống thì mint session mới, SSO chết/thiếu 401 trần;
  // mọi response sau guard bọc applySessionCookie (refresh Max-Age).
  const resolution = await getOrAdoptSession(req);
  if (!resolution) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const operator = resolution.operator;
  try {
    const menu = await getMenuList(operator);
    const seen = new Set<string>();
    const data = menu.filter((node) => {
      const id = (node as Record<string, unknown>)?.id;
      if (typeof id !== 'string' || !id) return true;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
    return applySessionCookie(req, resolution, NextResponse.json({ ok: true, data }));
  } catch (e) {
    return applySessionCookie(req, resolution, NextResponse.json(
      {
        ok: false,
        kind: 'UPSTREAM',
        error: 'Không lấy được menu theo vai trò từ BaseAPI',
        detail: friendlyErrorMessage(e, 'Lỗi máy chủ'),
      },
      { status: 502 },
    ));
  }
}
