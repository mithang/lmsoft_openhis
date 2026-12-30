import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getMenuList } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE, withSessionRefresh } from '@/lib/session';
import { mustChangeForbidden } from '@/lib/must-change-password';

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
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    // Vòng 33 S4: 401 guard không qua withSessionRefresh nên
    // no-store tường minh như response auth khác.
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập không hợp lệ' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  const mustChange = mustChangeForbidden(req, operator);
  if (mustChange) return mustChange;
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
    // Vòng 33 S4: menu theo vai trò đã xác thực qua
    // withSessionRefresh — no-store + cookie trượt theo hoạt động.
    return withSessionRefresh(req, NextResponse.json({ ok: true, data }));
  } catch (e) {
    return withSessionRefresh(
      req,
      NextResponse.json(
        {
          ok: false,
          kind: 'UPSTREAM',
          error: 'Không lấy được danh mục theo vai trò từ BaseAPI',
          detail: friendlyErrorMessage(e, 'Lỗi máy chủ'),
        },
        { status: 502 },
      ),
    );
  }
}
