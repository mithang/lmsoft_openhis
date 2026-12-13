import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { blockKindExplainer, findBlocked } from '@/lib/blocked';

/**
 * GET /api/records/patients — danh sách trang đầu bệnh án.
 *
 * TRẠNG THÁI THẬT: BLOCKED-NO-API. Gốc .NET `MainRecord.GetGridList` đọc DB
 * MRMS nội bộ qua `MainRecordDmnService.PatMainList` (MRMS Web 5232, đang
 * dừng) và MRMS.API 5332 không có endpoint hồ sơ. BFF không ghi/đọc trực
 * tiếp DB — trả 503 + lý do chặn thay vì danh sách giả. Route tồn tại để
 * trang /trang-dau-benh-an submit form lọc và nhận đúng trạng thái chặn
 * (không nút chết, không thành công giả).
 */
const QuerySchema = z.object({
  ksrq: z.string().optional(),
  jsrq: z.string().optional(),
  bazt: z.string().optional(),
  keyword: z.string().optional(),
  sfzh: z.string().optional(),
  cykb: z.string().optional(),
});

export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  QuerySchema.parse({
    ksrq: sp.get('ksrq') ?? undefined,
    jsrq: sp.get('jsrq') ?? undefined,
    bazt: sp.get('bazt') ?? undefined,
    keyword: sp.get('keyword') ?? undefined,
    sfzh: sp.get('sfzh') ?? undefined,
    cykb: sp.get('cykb') ?? undefined,
  });
  const blocked = findBlocked('mrms-mainrecord');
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
