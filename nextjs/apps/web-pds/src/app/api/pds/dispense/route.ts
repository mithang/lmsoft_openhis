import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { blockKindExplainer, findBlocked } from '@/lib/blocked';

/**
 * GET /api/pds/dispense — đơn thuốc ngoại trú chờ phát (cfh / xm / mzh).
 *
 * TRẠNG THÁI THẬT: BLOCKED-JWT (token Sett.API). Đường gốc là
 * OutPatientPharmacyController.WaitingDispenseMedicineQuery gọi Sett.API
 * `api/OutpatientPharmacy/WaitingDispenseMedicineQuery` qua SiteSettAPIHelper;
 * token Sett.API do SiteSettAPIHelper.GetToken() cấp qua GetTokenFromApi
 * (F-API-01 localhost-trust — quyết đang chờ user từ 2026-10-27) và cache
 * Redis 19 phút theo user. BFF không tự mint token Sett.API, không đoán
 * credential — trả 503 + lý do chặn thay vì danh sách đơn giả.
 *
 * Tham số đúng tên gốc: cfh (số đơn thuốc), xm (tên bệnh nhân), mzh (số khám).
 */
const QuerySchema = z.object({
  cfh: z.string().optional(),
  xm: z.string().optional(),
  mzh: z.string().optional(),
});

export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  QuerySchema.parse({
    cfh: sp.get('cfh') ?? undefined,
    xm: sp.get('xm') ?? undefined,
    mzh: sp.get('mzh') ?? undefined,
  });
  const blocked = findBlocked('pds-dispense-out');
  return NextResponse.json(
    {
      ok: false,
      blocked: true,
      kind: 'BLOCKED-JWT',
      error: 'Chưa kết nối được — chờ credential app nội bộ (BLOCKED-JWT)',
      detail: blockKindExplainer('BLOCKED-JWT'),
      endpoint: blocked?.endpoint ?? '',
      unlock: blocked?.unlock ?? '',
    },
    { status: 503 },
  );
}
