import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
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
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const organizeId = sessionOrganizeId(operator);
    if (!organizeId) return organizeIdMissingResponse();
    const data = await getWardDeptRelations(organizeId);
    return NextResponse.json({
      ok: true,
      data,
      total: data.length,
      found: data.length > 0,
      source: { endpoint: 'GetsysWardDeptRelation' },
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') },
      { status: 502 },
    );
  }
}
