import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { callHerp } from '@/lib/herp-api';
import { herpContextFromSession, herpResultCount } from '@/lib/herp-bff';
import { withSessionRefresh } from '@/lib/session';
import { intParamOf } from '@/lib/int-param';

/**
 * GET /api/herp/stock — tồn kho vật tư thật qua Herp.API WarehouseStorage
 * (dot-146, bọc StorageController.GetWarehouseStorage gốc). Tham số:
 * kf/warehouseId, keyWord/productCode, page, rows.
 */
export async function GET(req: NextRequest) {
  const ctx = herpContextFromSession(req);
  if (!ctx) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  try {
    const data = await callHerp(
      'WarehouseStorage',
      {
        warehouseId: sp.get('warehouseId') ?? sp.get('kf') ?? '',
        keyWord: sp.get('keyWord') ?? sp.get('productCode') ?? '',
        page: Math.max(1, intParamOf(sp.get('page'), 1) || 1),
        rows: Math.min(500, Math.max(1, intParamOf(sp.get('rows'), 20) || 20)),
      },
      ctx,
      'paged',
    );
    return withSessionRefresh(req, NextResponse.json({ ok: true, data, count: herpResultCount(data) }));
  } catch (e) {
    return withSessionRefresh(
      req,
      NextResponse.json(
        { ok: false, error: friendlyErrorMessage(e, 'Không gọi được API gốc') },
        { status: 502 },
      ),
    );
  }
}
