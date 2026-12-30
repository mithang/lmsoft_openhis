import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE, withSessionRefresh } from '@/lib/session';
import { getChargeItemByCode, resolveManageOrganizeId } from '@/lib/manage-api';
import { mustChangeForbidden } from '@/lib/must-change-password';

/**
 * GET /api/danh-muc/hang-muc-thu-phi/[sfxmCode] — Chi tiết 1 hạng mục thu phí
 * (dot-62 #81). BFF gọi WebAPI.Manage 8016 `GetChargeItemPage` với
 * `code=sfxmCode` (probe ep5b chứng minh `code` khớp `sfxmCode`), lấy dòng
 * khớp đúng mã. 404 thật khi không có hạng mục nào khớp mã.
 * Chỉ đọc, yêu cầu đã login.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ sfxmCode: string }> }) {
  // Vòng 34 S5 (residual vòng 33 S4): 401 guard no-store tường
  // minh; nhánh sau guard bọc withSessionRefresh (no-store +
  // cookie trượt) kèm header tường minh để phiên chết giữa
  // lúc chờ upstream cũng không để response dữ liệu vào cache.
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập không hợp lệ' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  const mustChange = mustChangeForbidden(req, operator);
  if (mustChange) return mustChange;
  const { sfxmCode } = await params;
  // dot-3348: params Next đã giải mã 1 lần; decodeURIComponent lần 2
  // làm hỏng mã chứa '%' (URIError -> 500) và biến '%20' thành khoảng trắng.
  const code = sfxmCode.trim();
  if (!code) {
    return withSessionRefresh(
      req,
      NextResponse.json({ ok: false, error: 'Thiếu mã hạng mục' }, { status: 400, headers: { 'Cache-Control': 'no-store' } }),
    );
  }
  try {
    const row = await getChargeItemByCode(code, resolveManageOrganizeId(operator));
    if (!row) {
      return withSessionRefresh(
        req,
        NextResponse.json(
          { ok: false, error: `Không tìm thấy hạng mục thu phí có mã ${code}` },
          { status: 404, headers: { 'Cache-Control': 'no-store' } },
        ),
      );
    }
    return withSessionRefresh(
      req,
      NextResponse.json({ ok: true, data: row }, { headers: { 'Cache-Control': 'no-store' } }),
    );
  } catch (e) {
    return withSessionRefresh(
      req,
      NextResponse.json(
        { ok: false, error: friendlyErrorMessage(e, 'Không tải được chi tiết hạng mục') },
        { status: 502, headers: { 'Cache-Control': 'no-store' } },
      ),
    );
  }
}
