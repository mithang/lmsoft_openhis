import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireApiOperator } from '@/lib/require-operator';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';
import { normalizedIdentityText } from '@/lib/user-token';
import { getRecordContent, sanitizeRecordHtml } from '@/lib/emr-record-content';

/**
 * GET /api/qc/toan-van-ho-so?blid=..&bllx=..&zyh=.. — toàn văn một
 * văn bản hồ sơ (MedicalCenter/PreView gốc, vòng 18 S5).
 * BFF gọi EMR.API GetRecordContent bằng tài khoản dịch vụ
 * (TokenType=EMR) kèm identity/tổ chức từ phiên đã kiểm chứng;
 * backend kiểm tra quan hệ hồ sơ theo tổ chức + số nhập viện nên
 * blid của tổ chức/hồ sơ khác không đọc được. Chỉ đọc, không ghi.
 * HTML được làm sạch phía server; meta chỉ trả subset hiển thị
 * (không trả đường dẫn file trên đĩa).
 */
const QuerySchema = z.object({
  blid: z.string().trim().refine((v) => v.length > 0),
  bllx: z.string().trim().optional().default(''),
  zyh: z.string().trim().refine((v) => v.length > 0),
});

export async function GET(req: NextRequest) {
  const guard = requireApiOperator(req);
  if (!guard) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const { operator, withRefresh } = guard;
  const sp = req.nextUrl.searchParams;
  if (hasInvalidQueryParams(sp, ['blid', 'bllx', 'zyh'])) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  if (await hasUnexpectedBody(req)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  const parsed = QuerySchema.safeParse({
    blid: sp.get('blid') ?? undefined,
    bllx: sp.get('bllx') ?? undefined,
    zyh: sp.get('zyh') ?? undefined,
  });
  if (!parsed.success) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  try {
    const userCode = (operator.userCode ?? operator.rygh ?? '').trim();
    // Vòng 19 S2: tổ chức phải từ phiên (chuẩn hóa như clients-data
    // vòng 18) — thiếu/trắng thì lỗi rõ, không fallback lặng sang
    // tổ chức demo để đọc hồ sơ của tổ chức khác.
    const organizeId =
      normalizedIdentityText(operator.topOrganizeId) ||
      normalizedIdentityText(operator.organizeId);
    if (!organizeId) throw new Error('Phiên đăng nhập thiếu mã tổ chức');
    const data = await getRecordContent(
      parsed.data,
      { userCode, rygh: (operator.rygh ?? userCode).trim() },
      organizeId,
    );
    const meta = data.meta as Record<string, unknown>;
    const str = (v: unknown) => (typeof v === 'string' ? v : null);
    return withRefresh(
      NextResponse.json({
        ok: true,
        data: {
          html: sanitizeRecordHtml(data.html),
          meta: {
            blmc: str(meta.blmc),
            zyh: str(meta.zyh),
            bllx: str(meta.bllx),
            ysxm: str(meta.ysxm),
            blrq: str(meta.blrq),
          },
        },
      }),
    );
  } catch (e) {
    return withRefresh(
      NextResponse.json(
        { ok: false, error: friendlyErrorMessage(e, 'Không tải được toàn văn hồ sơ') },
        { status: 502 },
      ),
    );
  }
}
