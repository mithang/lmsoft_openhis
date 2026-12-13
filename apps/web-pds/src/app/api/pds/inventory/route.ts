import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { blockKindExplainer, findBlocked } from '@/lib/blocked';

/**
 * GET /api/pds/inventory — tra cứu tồn kho thuốc (ypCode / keyword / fybm).
 *
 * TRẠNG THÁI THẬT: BLOCKED-NO-API. Đường gốc là DrugStorageController
 * `GetYpKcslAndYpdw(ypCode, fybm)` đọc thẳng DB PDS qua DrugStorageApp
 * (chỉ PDS Web 5237 đọc được); PDS.API `POST api/Stock/Query` cũng có dữ liệu
 * tồn kho thật nhưng mang [DefaultAuthorize] — cần token Redis do PDS.API
 * GetToken cấp (cần app đăng ký + Authorized() qua AccessIdentity).
 * BFF trả 503 + lý do chặn thay vì số tồn giả. Route tồn tại để trang /ton-kho
 * submit form lọc và nhận đúng trạng thái chặn (không nút chết, không thành
 * công giả). PDS hardcode [NewtouchHIS_Base] nên trên STG nó đọc demo DB —
 * BFF KHÔNG bao giờ ghi/đọc trực tiếp DB.
 *
 * Tham số đúng tên gốc: ypCode (mã thuốc), keyword (tên/mã vạch), fybm (mã dược).
 */
const QuerySchema = z.object({
  ypCode: z.string().optional(),
  keyword: z.string().optional(),
  fybm: z.string().optional(),
});

export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  QuerySchema.parse({
    ypCode: sp.get('ypCode') ?? undefined,
    keyword: sp.get('keyword') ?? undefined,
    fybm: sp.get('fybm') ?? undefined,
  });
  const blocked = findBlocked('pds-stock');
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
