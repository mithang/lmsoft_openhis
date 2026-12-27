import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getMediUsageList } from '@/lib/baseapi';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';
import { intParamOf, optionalIntParamOf } from '@/lib/int-param';

/**
 * GET /api/drug-usage?q=&page=&rows=&yplx= — cách dùng thuốc thật từ BaseAPI.
 * API gốc không có phân trang: BFF lọc + phân trang trên danh sách trả về
 * (ghi rõ trong response: `pagedByBff: true`).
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
  const sp = req.nextUrl.searchParams;
  const q = (sp.get('q') ?? '').trim().toLowerCase();
  const page = Math.max(1, intParamOf(sp.get('page'), 1) || 1);
  const rows = Math.min(50, Math.max(1, intParamOf(sp.get('rows'), 10) || 10));
  const yplx = optionalIntParamOf(sp.get('yplx'));
  try {
    const all = await getMediUsageList(undefined, yplx);
    const filtered = q
      ? all.filter((r) => `${r.yfmc ?? ''} ${r.yfCode ?? ''} ${r.py ?? ''}`.toLowerCase().includes(q))
      : all;
    const total = filtered.length;
    const pageRows = filtered.slice((page - 1) * rows, page * rows);
    return applySessionCookie(req, resolution, NextResponse.json({ ok: true, pagedByBff: true, data: { rows: pageRows, total, page, records: total } }));
  } catch (e) {
    return applySessionCookie(req, resolution, NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502 }));
  }
}
