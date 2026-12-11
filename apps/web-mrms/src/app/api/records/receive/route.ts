import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { blockKindExplainer, findBlocked } from '@/lib/blocked';

/**
 * GET /api/records/receive — danh sách hồ sơ chờ ký nhận.
 *
 * TRẠNG THÁI THẬT: BLOCKED-NO-API. Gốc .NET `Record.PatList` đọc DB MRMS
 * nội bộ qua `EMRDmnService.GetPagintionList` (MRMS Web 5232, đang dừng) và
 * MRMS.API 5332 không có endpoint nhận hồ sơ. BFF không ghi/đọc trực tiếp
 * DB — trả 503 + lý do chặn thay vì danh sách giả.
 */
const QuerySchema = z.object({
  keyword: z.string().optional(),
  zyh: z.string().optional(),
  type: z.string().optional(),
  cyts: z.string().optional(),
  blzt: z.string().optional(),
  kssj: z.string().optional(),
  jssj: z.string().optional(),
});

export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  QuerySchema.parse({
    keyword: sp.get('keyword') ?? undefined,
    zyh: sp.get('zyh') ?? undefined,
    type: sp.get('type') ?? undefined,
    cyts: sp.get('cyts') ?? undefined,
    blzt: sp.get('blzt') ?? undefined,
    kssj: sp.get('kssj') ?? undefined,
    jssj: sp.get('jssj') ?? undefined,
  });
  const blocked = findBlocked('mrms-receive');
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
