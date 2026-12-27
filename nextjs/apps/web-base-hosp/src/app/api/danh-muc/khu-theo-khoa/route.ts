import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';
import { getWardDeptRelations } from '@/lib/ward-bed';
import { organizeIdMissingResponse, sessionOrganizeId } from '@/lib/org-scope';

/**
 * GET /api/danh-muc/khu-theo-khoa — quan hệ khoa–khu THẬT qua BaseAPI
 * POST api/organize/GetsysWardDeptRelation bằng app-token AuthCenter
 * (His.NextJS → HIS.BaseAPI, dot-78, probe 4 dòng).
 * LỆCH VENDOR: endpoint chỉ nhận OrganizeId, KHÔNG lọc theo DeptId nên
 * bảng liệt kê toàn bộ quan hệ của tổ chức hiện tại.
 * Chưa login → 401; lỗi upstream → 502; rỗng → found:false + data [].
 */
export async function GET(req: NextRequest) {
  // dot-2418: guard adopt/sliding như base dispatch (dot-2416/2390) —
  // BFF hết hạn + SSO còn sống thì mint session mới, SSO chết/thiếu 401 trần;
  // mọi response sau guard bọc applySessionCookie (refresh Max-Age).
  const resolution = await getOrAdoptSession(req);
  if (!resolution) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  // dot-2878 (review156 X-26 residual): phiên hạn chế must-change
  // chặn 403 trước validate/upstream (lib/must-change-password).
  const mustChange = mustChangeForbidden(req, resolution);
  if (mustChange) return mustChange;
  const operator = resolution.operator;
  try {
    const organizeId = sessionOrganizeId(operator);
    if (!organizeId) return applySessionCookie(req, resolution, organizeIdMissingResponse());
    const data = await getWardDeptRelations(organizeId);
    return applySessionCookie(req, resolution, NextResponse.json({
      ok: true,
      data,
      total: data.length,
      found: data.length > 0,
      source: { endpoint: 'GetsysWardDeptRelation' },
    }));
  } catch (e) {
    return applySessionCookie(req, resolution, NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') },
      { status: 502 },
    ));
  }
}
