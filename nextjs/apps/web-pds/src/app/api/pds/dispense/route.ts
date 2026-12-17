import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import {
  callOutpatientPharmacy,
  OutpatientPharmacyError,
} from '@/lib/outpatient-pharmacy';

/**
 * GET /api/pds/dispense — đơn thuốc ngoại trú chờ phát (cfh / xm / mzh).
 *
 * dot-163: đọc thật qua Sett.API api/OutpatientPharmacy/
 * WaitingDispenseMedicineQuery (BFF inject OrganizeId/user từ session,
 * gửi X-Parity-Key nếu env SETT_PARITY_KEY có). Backend lọc theo
 * yfbmCode/yxq; cfh/xm/mzh lọc tiếp phía BFF trên kết quả thật.
 * Ghi Updatefyzt vẫn chờ quyết token/F-API-01 (xem
 * POST /api/pds/outpatient-pharmacy).
 */
const QuerySchema = z.object({
  cfh: z.string().optional(),
  xm: z.string().optional(),
  mzh: z.string().optional(),
  yfbmCode: z.string().optional(),
  yxq: z.string().optional(),
});

type Row = Record<string, unknown>;

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  const q = QuerySchema.parse({
    cfh: sp.get('cfh') ?? undefined,
    xm: sp.get('xm') ?? undefined,
    mzh: sp.get('mzh') ?? undefined,
    yfbmCode: sp.get('yfbmCode') ?? undefined,
    yxq: sp.get('yxq') ?? undefined,
  });
  try {
    const data = await callOutpatientPharmacy<Row[]>(
      {
        organizeId: operator.organizeId ?? operator.topOrganizeId,
        topOrganizeId: operator.topOrganizeId,
        userCode: operator.userCode,
      },
      'WaitingDispenseMedicineQuery',
      { yfbmCode: q.yfbmCode ?? '', yxq: q.yxq ?? '' },
    );
    let rows = Array.isArray(data) ? data : [];
    const match = (row: Row, key: string, needle?: string) =>
      !needle || String(row[key] ?? '').toLowerCase().includes(needle.trim().toLowerCase());
    rows = rows.filter(
      (r) => match(r, 'cfh', q.cfh) && match(r, 'xm', q.xm) && match(r, 'mzh', q.mzh),
    );
    return NextResponse.json({ ok: true, data: rows, count: rows.length });
  } catch (e) {
    const status = e instanceof OutpatientPharmacyError ? 422 : 502;
    return NextResponse.json(
      {
        ok: false,
        error: friendlyErrorMessage(e, 'Không gọi được Sett.API'),
        code: e instanceof OutpatientPharmacyError ? e.code : undefined,
      },
      { status },
    );
  }
}
