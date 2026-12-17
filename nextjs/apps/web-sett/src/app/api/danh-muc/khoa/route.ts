import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getDepartList } from '@/lib/admin-ops';
import { filterByOrg, resolveOrganizeId, sortDepartments } from '@/lib/catalog';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/danh-muc/khoa — danh sách khoa/phòng THẬT qua BaseAPI 7001
 * (POST api/organize/GetsysDepartList — cần JWT; BFF xin app-token
 * AuthCenter 8015 GetAppToken His.NextJS → HIS.BaseAPI, xem lib/admin-ops.ts;
 * probe live 2026-12-13: 18 khoa zt=1).
 *
 * dot-116 #128: vendor trả TOÀN BỘ khoa mọi tổ chức (service bỏ qua
 * OrganizeId; probe research-14 14e: 18 dòng = 17 org demo + 1 org khác)
 * → BFF lọc theo org của user (`filterByOrg`, kỳ vọng 17) và sắp xếp
 * theo mã. Dashboard vận hành (dot-79) dùng chung route này nên số khoa
 * hiển thị đổi 18 → 17 đúng tổ chức của user.
 * Rỗng thật -> 200 với `data: []` + note (kết quả đúng, không phải lỗi).
 * Chưa login → 401; lỗi upstream → 502. Không mock.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const organizeId = resolveOrganizeId(operator);
    const rows = await getDepartList(organizeId);
    const data = sortDepartments(filterByOrg(rows, organizeId));
    return NextResponse.json({
      ok: true,
      data,
      total: data.length,
      orgFiltered: true,
      source: { endpoint: 'GetsysDepartList' },
      note: data.length === 0 ? 'BaseAPI không trả khoa nào cho tổ chức của bạn — kết quả đúng, không phải lỗi.' : undefined,
    });
  } catch (e) {
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502 });
  }
}
