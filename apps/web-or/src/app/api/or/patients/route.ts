import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { blockKindExplainer, findBlocked } from '@/lib/blocked';

/**
 * GET /api/or/patients — danh sách bệnh nhân đăng ký mổ (bảng OR_Registration).
 *
 * TRẠNG THÁI THẬT: BLOCKED-NO-API. Đường duy nhất là OR.API
 * `POST api/ORPatient/ORPatList` ([DefaultAuthorize] — cần token Redis), mà
 * token đó chỉ `POST api/Auth/GetToken` cấp — endpoint này đã bị khóa có chủ
 * đích (`GETTOKEN_DISABLED`, xem OR.API README) vì bản gốc cấp token mà không
 * kiểm tra credential. Không có token thì không có dữ liệu thật; BFF trả 503
 * + lý do chặn thay vì danh sách giả. Route tồn tại để trang /lich-mo submit
 * form lọc và nhận đúng trạng thái chặn (không nút chết, không thành công giả).
 *
 * Tham số đúng QueryRequest của ORPatList: zyh (số nhập viện), ksrq/jsrq
 * (khoảng ngày), djzt (1 chờ đăng ký, 2 đã đăng ký, 3 đăng ký đã hủy).
 */
const QuerySchema = z.object({
  zyh: z.string().optional(),
  ksrq: z.string().optional(),
  jsrq: z.string().optional(),
  djzt: z.string().optional(),
});

export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  QuerySchema.parse({
    zyh: sp.get('zyh') ?? undefined,
    ksrq: sp.get('ksrq') ?? undefined,
    jsrq: sp.get('jsrq') ?? undefined,
    djzt: sp.get('djzt') ?? undefined,
  });
  const blocked = findBlocked('or-patients');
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
