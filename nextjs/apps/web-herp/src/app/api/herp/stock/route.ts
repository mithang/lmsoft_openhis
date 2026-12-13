import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { blockKindExplainer, findBlocked } from '@/lib/blocked';

/**
 * GET /api/herp/stock — tồn kho vật tư (kf_kcxx).
 *
 * TRẠNG THÁI THẬT: BLOCKED-NO-API. Đường duy nhất là Herp Web .NET 5236
 * `StorageController.WarehouseStorageQuery / GetWarehouseStorage` đọc thẳng
 * DB NewtouchHIS_herp qua StorageManageDmnService — Herp.API 5336 không có
 * endpoint tồn kho nào. BFF trả 503 + lý do chặn thay vì danh sách giả.
 * Route tồn tại để trang /kho/ton-kho submit form lọc và nhận đúng trạng thái
 * chặn (không nút chết, không thành công giả).
 *
 * Tham số đúng QueryRequest của WarehouseStorageQuery: kf (kho), productCode
 * (mã vật tư), ksrq/jsrq (khoảng ngày).
 */
const QuerySchema = z.object({
  kf: z.string().optional(),
  productCode: z.string().optional(),
  ksrq: z.string().optional(),
  jsrq: z.string().optional(),
});

export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  QuerySchema.parse({
    kf: sp.get('kf') ?? undefined,
    productCode: sp.get('productCode') ?? undefined,
    ksrq: sp.get('ksrq') ?? undefined,
    jsrq: sp.get('jsrq') ?? undefined,
  });
  const blocked = findBlocked('herp-stock');
  return NextResponse.json(
    {
      ok: false,
      blocked: true,
      kind: 'BLOCKED-NO-API',
      error: 'Chưa có đường API — chờ chạy lại dịch vụ .NET hoặc thêm endpoint (BLOCKED-NO-API)',
      detail: blockKindExplainer('BLOCKED-NO-API'),
      endpoint: blocked?.endpoint ?? '',
      unlock: blocked?.unlock ?? '',
    },
    { status: 503 },
  );
}
