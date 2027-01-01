import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireApiOperator } from '@/lib/require-operator';
import { normalizedUserOrganizeId } from '@/lib/user-token';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';
import { isInvertedDateRange, queryDateParam } from '@/lib/date-param';
import { getCenterPatients } from '@/lib/manage-api';

/**
 * GET /api/qc/benh-nhan-trung-tam — DS bệnh nhân trung tâm (dot-60 #1).
 * BFF gọi WebAPI.Manage 8016 `POST api/MedicalBl/MedicalCenterPatInfo` bằng
 * app-token AuthCenter (xem lib/manage-api.ts). Chỉ đọc, yêu cầu đã login.
 * Param mặc định = giá trị probe PASS (brbz=1 đang nằm viện, khoảng ngày
 * 2024-10-01 → 2024-12-31, demo có 1 BN nội trú zyh=01000).
 */
const QuerySchema = z.object({
  // dot-1654: brbz chỉ 1/2/3 (radio gốc); giá trị khác/rỗng backend
  // MedicalCenterPatInfo không lọc trạng thái+ngày = trả mọi bệnh nhân.
  brbz: z.enum(['1', '2', '3']).optional(),
  // dot-1659: ksrq/jsrq phải là ngày/giờ có thật (lib/date-param);
  // chuỗi lạ/rỗng trước đây lên gốc thành 502 hoặc rơi về mặc định.
  ksrq: queryDateParam,
  jsrq: queryDateParam,
  // dot-1840: srz đệm khoảng trắng (ô tìm kiếm nhập tay/dán)
  // trước đây gửi nguyên văn lên gốc lọc exact/Contains nên
  // ' 01000' trả rỗng như không có bệnh nhân; nay trim như
  // keyword dot-1681/1827, rỗng/toàn khoảng trắng thành ''
  // (không lọc) như vắng param.
  srz: z.string().trim().optional(),
});

function toDateTime(v: string | undefined, endOfDay: boolean): string | undefined {
  if (!v) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return endOfDay ? `${v} 23:59:59` : `${v} 00:00:00`;
  return v;
}

export async function GET(req: NextRequest) {
  const guard = requireApiOperator(req);
  if (!guard) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const { operator, withRefresh } = guard;
  // Vòng 62 S1 (residual vòng 61): tổ chức phiên chuẩn hóa như
  // menu route — topOrganizeId thật -> organizeId thật, mã cấp
  // trên trắng/vô hình/bẩn lùi organizeId sạch; cả hai thiếu là
  // phiên không dùng được -> 401 fail-closed trước 400/upstream,
  // không gia hạn cookie, thay vì đọc/ghi dưới tổ chức demo.
  const organizeId = normalizedUserOrganizeId(operator);
  if (!organizeId) {
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập thiếu mã tổ chức, vui lòng đăng nhập lại', kind: 'AUTH' },
      { status: 401 },
    );
  }
  const sp = req.nextUrl.searchParams;
  // dot-1681: khóa query trùng/lạ bị bỏ qua im lặng + rơi mặc định.
  if (hasInvalidQueryParams(sp, ['brbz', 'ksrq', 'jsrq', 'srz'])) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1729: body GET lạ trước đây bị bỏ qua, trả dữ liệu phiên như
  // đã lọc theo body (xem lib/request-body); client thật GET không body.
  if (await hasUnexpectedBody(req)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  const parsed = QuerySchema.safeParse({
    brbz: sp.get('brbz') ?? undefined,
    ksrq: sp.get('ksrq') ?? undefined,
    jsrq: sp.get('jsrq') ?? undefined,
    srz: sp.get('srz') ?? undefined,
  });
  if (!parsed.success) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  const ksrq = toDateTime(parsed.data.ksrq, false) ?? '2024-10-01 00:00:00';
  const jsrq = toDateTime(parsed.data.jsrq, true) ?? '2024-12-31 23:59:59';
  // dot-1676: khoảng hiệu lực ngược (kể cả một đầu vắng rơi mặc định)
  // trước đây lên gốc trả rỗng như không có bệnh nhân; nay 400.
  if (isInvertedDateRange(ksrq, jsrq)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Từ ngày phải trước hoặc bằng Đến ngày' }, { status: 400 }));
  }
  try {
    const data = await getCenterPatients(
      {
        brbz: parsed.data.brbz ?? '1',
        ksrq,
        jsrq,
        srz: parsed.data.srz ?? '',
      },
      organizeId,
    );
    return withRefresh(NextResponse.json({ ok: true, data, count: data.length }));
  } catch (e) {
    return withRefresh(NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được danh sách bệnh nhân') },
      { status: 502 },
    ));
  }
}
