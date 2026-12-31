import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getDrugFormulationUsageList } from '@/lib/baseapi';
import { requireApiOperator } from '@/lib/require-operator';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';

/** GET /api/drug-formulations — dạng bào chế ↔ cách dùng, dữ liệu thật từ BaseAPI. */
export async function GET(req: NextRequest) {
  const guard = requireApiOperator(req);
  if (!guard) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const { withRefresh } = guard;
  // dot-1688: route không nhận query — khóa lạ (vd organizeId=...,
  // dryRun=1 ở POST ghi) trước đây bị bỏ qua im lặng, trả/ghi dữ liệu
  // của phiên như đã lọc/chạy thử đúng ý người gọi (dot-1681 mới chặn
  // route có param). Client thật không gửi query; 401 giữ trước 400.
  if (hasInvalidQueryParams(req.nextUrl.searchParams, [])) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1729: body GET lạ trước đây bị bỏ qua, trả dữ liệu phiên như
  // đã lọc theo body (xem lib/request-body); client thật GET không body.
  if (await hasUnexpectedBody(req)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  try {
    const all = await getDrugFormulationUsageList();
    return withRefresh(NextResponse.json({ ok: true, data: all }));
  } catch (e) {
    return withRefresh(NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502 }));
  }
}
