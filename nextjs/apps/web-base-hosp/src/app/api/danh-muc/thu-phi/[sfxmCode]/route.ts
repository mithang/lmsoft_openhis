import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';
import { getChargeItemByCode } from '@/lib/manage-api';
import { organizeIdMissingResponse, sessionOrganizeId } from '@/lib/org-scope';

/**
 * GET /api/danh-muc/thu-phi/[sfxmCode] — 1 hạng mục thu phí THẬT qua WebAPI.Manage 8016
 * `GetChargeItemPage` với queryParams.keyword = sfxmCode (dot-81, đã verify live).
 * Cùng mã có thể lặp nhiều dòng (join nhiều dllx) — trả thêm duplicateCount để UI ghi rõ.
 * Chưa login → 401; không tìm thấy → 404 (found:false); lỗi upstream → 502.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ sfxmCode: string }> }) {
  // dot-2418: guard adopt/sliding như base dispatch (dot-2416/2390) —
  // BFF hết hạn + SSO còn sống thì mint session mới, SSO chết/thiếu 401 trần;
  // mọi response sau guard bọc applySessionCookie (refresh Max-Age).
  const resolution = await getOrAdoptSession(_req);
  if (!resolution) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  // dot-2878 (review156 X-26 residual): phiên hạn chế must-change
  // chặn 403 trước validate/upstream (lib/must-change-password).
  const mustChange = mustChangeForbidden(_req, resolution);
  if (mustChange) return mustChange;
  const operator = resolution.operator;
  const { sfxmCode } = await params;
  const code = decodeURIComponent(sfxmCode);
  try {
    const organizeId = sessionOrganizeId(operator);
    if (!organizeId) return applySessionCookie(_req, resolution, organizeIdMissingResponse());
    const found = await getChargeItemByCode(organizeId, code);
    if (!found) {
      return applySessionCookie(_req, resolution, NextResponse.json(
        { ok: false, found: false, error: `Không tìm thấy hạng mục thu phí với mã ${code}` },
        { status: 404 },
      ));
    }
    return applySessionCookie(_req, resolution, NextResponse.json({
      ok: true,
      data: found.item,
      duplicateCount: found.duplicateCount,
      found: true,
      source: { endpoint: 'GetChargeItemPage', queryParams: { keyword: code } },
    }));
  } catch (e) {
    return applySessionCookie(_req, resolution, NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') },
      { status: 502 },
    ));
  }
}
