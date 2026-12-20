import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getDepartmentDictionary } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/dictionary/department — dot-1623: danh mục khoa thật
 * ({code, name}[]) để FE join ks/DeptCode -> tên khoa (residual
 * dot-1574/1586/1594/1606/1615). Nguồn BaseAPI
 * `POST api/organize/GetsysDepartList` (Sys_Department; đã có sẵn,
 * web-or getDepartList trang chủ + web-base-web/hosp probe live).
 * Vendor GetList bỏ qua OrganizeId, trả khoa mọi org -> BFF lọc chặt
 * theo org session (organizeId/topOrganizeId, client không lái được,
 * không fallback org demo). Session thiếu -> 401; thiếu org/upstream
 * lỗi -> 502 để FE giữ mã khoa gốc. Chỉ trả {code, name} của org mình.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  // dot-1833: org đệm khoảng trắng qua filter trim nhưng gửi trần vào
  // envelope/token svc (cqfs/relative-type đã trim dot-1750, extract
  // khoa đã trim khi lọc) -> trim từng org, thứ tự/rỗng nguyên.
  const orgIds = [operator.organizeId, operator.topOrganizeId]
    .map((o) => (typeof o === 'string' ? o.trim() : ''))
    .filter((o) => o !== '');
  if (orgIds.length === 0) {
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập thiếu mã tổ chức' },
      { status: 502 },
    );
  }
  try {
    const data = await getDepartmentDictionary(orgIds);
    return NextResponse.json({ ok: true, data, source: { endpoint: 'GetsysDepartList' } });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được danh mục khoa') },
      { status: 502 },
    );
  }
}
