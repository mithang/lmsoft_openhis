import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { getChargeItemByCode } from '@/lib/manage-api';
import { organizeIdMissingResponse, sessionOrganizeId } from '@/lib/org-scope';

/**
 * GET /api/danh-muc/thu-phi/[sfxmCode] — 1 hạng mục thu phí THẬT qua WebAPI.Manage 8016
 * `GetChargeItemPage` với queryParams.keyword = sfxmCode (dot-81, đã verify live).
 * Cùng mã có thể lặp nhiều dòng (join nhiều dllx) — trả thêm duplicateCount để UI ghi rõ.
 * Chưa login → 401; không tìm thấy → 404 (found:false); lỗi upstream → 502.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ sfxmCode: string }> }) {
  const operator = getSession(_req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const { sfxmCode } = await params;
  const code = decodeURIComponent(sfxmCode);
  try {
    const organizeId = sessionOrganizeId(operator);
    if (!organizeId) return organizeIdMissingResponse();
    const found = await getChargeItemByCode(organizeId, code);
    if (!found) {
      return NextResponse.json(
        { ok: false, found: false, error: `Không tìm thấy hạng mục thu phí với mã ${code}` },
        { status: 404 },
      );
    }
    return NextResponse.json({
      ok: true,
      data: found.item,
      duplicateCount: found.duplicateCount,
      found: true,
      source: { endpoint: 'GetChargeItemPage', queryParams: { keyword: code } },
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') },
      { status: 502 },
    );
  }
}
