import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { blockKindExplainer, findBlocked } from '@/lib/blocked';

/**
 * GET /api/cis/patients — danh sách bệnh nhân ngoại trú (mzh / xm / ksrq / jsrq).
 *
 * TRẠNG THÁI THẬT: BLOCKED-NO-API. Đường gốc là PatientListController đọc thẳng DB CIS qua domain service (chỉ CIS Web 5234 đọc được); CIS.API PatInfo cũng có dữ liệu bệnh nhân thật nhưng cần token Redis do CIS.API Auth/GetToken cấp (app đăng ký + Authorized()). BFF trả 503 + lý do chặn thay vì danh sách bệnh nhân giả. Tham số đúng tên gốc: mzh (số khám bệnh), xm (họ tên), ksrq/jsrq (khoảng ngày khám).
 */
const QuerySchema = z.object({mzh: z.string().optional(), xm: z.string().optional(), ksrq: z.string().optional(), jsrq: z.string().optional()});

export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  QuerySchema.parse({mzh: sp.get('mzh') ?? undefined, xm: sp.get('xm') ?? undefined, ksrq: sp.get('ksrq') ?? undefined, jsrq: sp.get('jsrq') ?? undefined});
  const blocked = findBlocked('cis-patients');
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
