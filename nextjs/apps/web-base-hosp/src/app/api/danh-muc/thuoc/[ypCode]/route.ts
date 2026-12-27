import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';
import { getMedicineByCode } from '@/lib/manage-api';
import { organizeIdMissingResponse, sessionOrganizeId } from '@/lib/org-scope';

/**
 * GET /api/danh-muc/thuoc/[ypCode] — 1 thuốc THẬT qua WebAPI.Manage 8016
 * `GetMedicinePage` với queryParams.ypdm (dot-81, đã verify live).
 * Chưa login → 401; không tìm thấy → 404 (found:false); lỗi upstream → 502.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ ypCode: string }> }) {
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
  const { ypCode } = await params;
  const code = decodeURIComponent(ypCode);
  try {
    const organizeId = sessionOrganizeId(operator);
    if (!organizeId) return applySessionCookie(_req, resolution, organizeIdMissingResponse());
    const row = await getMedicineByCode(organizeId, code);
    if (!row) {
      return applySessionCookie(_req, resolution, NextResponse.json(
        { ok: false, found: false, error: `Không tìm thấy thuốc với mã ${code}` },
        { status: 404 },
      ));
    }
    return applySessionCookie(_req, resolution, NextResponse.json({
      ok: true,
      data: row,
      found: true,
      source: { endpoint: 'GetMedicinePage', queryParams: { ypdm: code } },
    }));
  } catch (e) {
    return applySessionCookie(_req, resolution, NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') },
      { status: 502 },
    ));
  }
}
