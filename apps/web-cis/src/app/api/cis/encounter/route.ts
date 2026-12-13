import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { blockKindExplainer, findBlocked } from '@/lib/blocked';

/**
 * GET /api/cis/encounter — lượt khám ngoại trú (jzId / mzh / xm).
 *
 * TRẠNG THÁI THẬT: BLOCKED-NO-API. Đường gốc là MedicalRecordController.OutpatientPatientQuery / GetPatJzJson đọc thẳng DB CIS (chỉ CIS Web 5234 đọc được). BFF trả 503 + lý do chặn thay vì bệnh án giả. Tham số đúng tên gốc: jzId (mã lượt khám), mzh (số khám bệnh), xm (họ tên).
 */
const QuerySchema = z.object({jzId: z.string().optional(), mzh: z.string().optional(), xm: z.string().optional()});

export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  QuerySchema.parse({jzId: sp.get('jzId') ?? undefined, mzh: sp.get('mzh') ?? undefined, xm: sp.get('xm') ?? undefined});
  const blocked = findBlocked('cis-encounter');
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
