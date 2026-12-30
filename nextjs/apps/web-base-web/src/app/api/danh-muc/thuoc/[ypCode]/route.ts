import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE, withSessionRefresh } from '@/lib/session';
import { getMedicineByCode, resolveManageOrganizeId } from '@/lib/manage-api';
import { mustChangeForbidden } from '@/lib/must-change-password';

/**
 * GET /api/danh-muc/thuoc/[ypCode] — Chi tiết 1 thuốc (dot-62 #81).
 * BFF gọi WebAPI.Manage 8016 `GetMedicineList` với `ypdm=ypCode`
 * (probe ep2b → đúng 1 dòng). 404 thật khi không có thuốc nào khớp mã.
 * Chỉ đọc, yêu cầu đã login.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ ypCode: string }> }) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    // Vòng 34 S1: 401 guard không qua withSessionRefresh nên
    // no-store tường minh như response auth khác.
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }
  const mustChange = mustChangeForbidden(req, operator);
  if (mustChange) return mustChange;
  const { ypCode } = await params;
  // dot-3348: params Next đã giải mã 1 lần; decodeURIComponent lần 2
  // làm hỏng mã chứa '%' (URIError -> 500) và biến '%20' thành khoảng trắng.
  const code = ypCode.trim();
  if (!code) {
    return withSessionRefresh(req, NextResponse.json({ ok: false, error: 'Thiếu mã thuốc' }, { status: 400 }));
  }
  try {
    const row = await getMedicineByCode(code, resolveManageOrganizeId(operator));
    if (!row) {
      return withSessionRefresh(
        req,
        NextResponse.json(
          { ok: false, error: `Không tìm thấy thuốc có mã ${code}` },
          { status: 404 },
        ),
      );
    }
    return withSessionRefresh(req, NextResponse.json({ ok: true, data: row }));
  } catch (e) {
    return withSessionRefresh(
      req,
      NextResponse.json(
        { ok: false, error: friendlyErrorMessage(e, 'Không tải được chi tiết thuốc') },
        { status: 502 },
      ),
    );
  }
}
