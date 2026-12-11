import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { blockKindExplainer, findBlocked } from '@/lib/blocked';

/**
 * GET /api/qc/patients — danh sách hồ sơ chờ kiểm soát chất lượng.
 *
 * TRẠNG THÁI THẬT: BLOCKED-JWT. Gốc .NET gọi central API
 * `api/MedicalBl/MedicalCenterPatInfo` với token lấy từ AuthCenter
 * (`AuthenManageHelper.GetToken()`, port 8015/8016 — đang SHED) qua
 * `SiteConmonAPIHost`. Không có token thì không có dữ liệu thật; BFF trả 503
 * + lý do chặn thay vì danh sách giả. Route tồn tại để trang /ho-so submit
 * form lọc và nhận đúng trạng thái chặn (không nút chết, không thành công giả).
 */
const QuerySchema = z.object({
  brbz: z.string().optional(),
  ksrq: z.string().optional(),
  jsrq: z.string().optional(),
  srz: z.string().optional(),
});

export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  QuerySchema.parse({
    brbz: sp.get('brbz') ?? undefined,
    ksrq: sp.get('ksrq') ?? undefined,
    jsrq: sp.get('jsrq') ?? undefined,
    srz: sp.get('srz') ?? undefined,
  });
  const blocked = findBlocked('qc-patients');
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
