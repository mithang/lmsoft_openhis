import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { blockKindExplainer, findBlocked } from '@/lib/blocked';

/**
 * GET /api/emr/patients — danh sách bệnh nhân / bệnh án (DB Newtouch_EMR).
 *
 * TRẠNG THÁI THẬT: BLOCKED-NO-API. Dữ liệu nằm ở DB `Newtouch_EMR` qua
 * `PatInfoDmnService` (GetzbqPatientList / GetycqPatientList / GetmyPatientList)
 * của EMR Web 5235 — không có endpoint API nào cho BFF gọi. EMR.API 5335 cũng
 * không cứu được: endpoint duy nhất có dữ liệu bệnh án là
 * `POST api/BljgData/BljghDataDealwith` — HARD-BAN vì SQLi (LOOP-1000 cycle 65),
 * không bao giờ gọi. BFF trả 503 + lý do chặn thay vì danh sách giả. Route tồn
 * tại để trang /benh-an submit form lọc và nhận đúng trạng thái chặn (không nút
 * chết, không thành công giả).
 *
 * Tham số đúng của PatInfo: zyh (số nhập viện), xm (họ tên), blh (số bệnh án),
 * bq (khoa), ksrq/jsrq (khoảng ngày).
 */
const QuerySchema = z.object({
  zyh: z.string().optional(),
  xm: z.string().optional(),
  blh: z.string().optional(),
  bq: z.string().optional(),
  ksrq: z.string().optional(),
  jsrq: z.string().optional(),
});

export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  QuerySchema.parse({
    zyh: sp.get('zyh') ?? undefined,
    xm: sp.get('xm') ?? undefined,
    blh: sp.get('blh') ?? undefined,
    bq: sp.get('bq') ?? undefined,
    ksrq: sp.get('ksrq') ?? undefined,
    jsrq: sp.get('jsrq') ?? undefined,
  });
  const blocked = findBlocked('emr-patients');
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
