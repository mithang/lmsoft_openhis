import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { resolveTopOrganizeId } from '@/lib/catalog';
import { isSettNotFound } from '@/lib/settapi';

/**
 * GET /api/sett/orders?orderNo=&cardNo=&visitNo= — đơn hàng THẬT qua Sett.API
 * 7002 (POST api/OrderCenter/OrderQuery — KHÔNG cần JWT). Cần 1 trong 3 khóa
 * (Sett.API trả 40004 "Thông tin khám bệnh không được để trống" nếu thiếu —
 * đã probe live). Không có đơn khớp -> 40004 "Không tìm thấy đơn hàng" ->
 * danh sách rỗng + ghi rõ (demo chưa có đơn hàng nào — kết quả đúng).
 */
import { getOrderQuery } from '@/lib/settapi';

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  const params = {
    OrderNo: (sp.get('orderNo') ?? '').trim() || undefined,
    CardNo: (sp.get('cardNo') ?? '').trim() || undefined,
    VisitNo: (sp.get('visitNo') ?? '').trim() || undefined,
  };
  if (!params.OrderNo && !params.CardNo && !params.VisitNo) {
    return NextResponse.json({ ok: false, error: 'Cần số đơn hàng, số thẻ hoặc số khám bệnh' }, { status: 400 });
  }
  try {
    const data = await getOrderQuery(resolveTopOrganizeId(operator), params);
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    if (isSettNotFound(e)) {
      return NextResponse.json({ ok: true, data: [], note: e.message });
    }
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502 });
  }
}
