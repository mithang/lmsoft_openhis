import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { SettApiError } from '@/lib/settapi';

/**
 * GET /api/sett/order-detail?orderNo= — chi tiết đơn hàng THẬT qua Sett.API
 * 7002 (POST api/OrderCenter/OrderDetailQuery — KHÔNG cần JWT).
 */
import { getOrderDetailQuery } from '@/lib/settapi';

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const orderNo = (req.nextUrl.searchParams.get('orderNo') ?? '').trim();
  if (!orderNo) {
    return NextResponse.json({ ok: false, error: 'Cần số đơn hàng' }, { status: 400 });
  }
  try {
    const data = await getOrderDetailQuery(operator.topOrganizeId ?? '', orderNo);
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    if (e instanceof SettApiError && e.code === 40004) {
      return NextResponse.json({ ok: true, data: [], note: e.message });
    }
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502 });
  }
}
