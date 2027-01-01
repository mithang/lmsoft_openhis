import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireApiOperator } from '@/lib/require-operator';
import { normalizedUserOrganizeId } from '@/lib/user-token';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';
import { isInvertedDateRange, queryDateParam } from '@/lib/date-param';
import { decimalIntParam } from '@/lib/int-param';
import { getBlApplyList } from '@/lib/mrqc-api';

/**
 * GET /api/qc/don-xin — danh sách đơn xin bệnh án
 * (Apply/GetBlApplyList gốc qua MRQC.API QcController, dot-143).
 * applyStutas: "" tất cả, "0" chưa phê duyệt, "1" đã phê duyệt.
 */
const QuerySchema = z.object({
  // dot-1654: applyStutas chỉ ''/0/1 (radio gốc Apply/Index); giá trị
  // khác backend lọc ApplyStatus=<giá trị lạ> = rỗng gây hiểu nhầm.
  applyStutas: z.enum(['', '0', '1']).optional(),
  // dot-1659: ksrq/jsrq phải là ngày/giờ có thật (lib/date-param);
  // chuỗi lạ/rỗng trước đây lên gốc thành 502 hoặc rơi về mặc định.
  ksrq: queryDateParam,
  jsrq: queryDateParam,
  // dot-1676: z.coerce nhận '0x2'=2/'1e2'=100/'+1' — chỉ thập phân
  // chuẩn, vắng giữ mặc định page=1/rows=50 như cũ.
  page: decimalIntParam(1).optional(),
  rows: decimalIntParam(1, 200).optional(),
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
  if (hasInvalidQueryParams(sp, ['applyStutas', 'ksrq', 'jsrq', 'page', 'rows'])) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1729: body GET lạ trước đây bị bỏ qua, trả dữ liệu phiên như
  // đã lọc theo body (xem lib/request-body); client thật GET không body.
  if (await hasUnexpectedBody(req)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  const parsed = QuerySchema.safeParse({
    applyStutas: sp.get('applyStutas') ?? undefined,
    ksrq: sp.get('ksrq') ?? undefined,
    jsrq: sp.get('jsrq') ?? undefined,
    page: sp.get('page') ?? undefined,
    rows: sp.get('rows') ?? undefined,
  });
  if (!parsed.success) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  const ksrq = toDateTime(parsed.data.ksrq, false) ?? '2020-01-01 00:00:00';
  const jsrq = toDateTime(parsed.data.jsrq, true) ?? '2030-12-31 23:59:59';
  // dot-1676: khoảng hiệu lực ngược trước đây lên gốc trả rỗng như
  // không có đơn xin; nay 400.
  if (isInvertedDateRange(ksrq, jsrq)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Từ ngày phải trước hoặc bằng Đến ngày' }, { status: 400 }));
  }
  try {
    const data = await getBlApplyList(
      {
        page: parsed.data.page ?? 1,
        rows: parsed.data.rows ?? 50,
        applyStutas: parsed.data.applyStutas ?? '',
        ksrq,
        jsrq,
      },
      organizeId,
    );
    return withRefresh(NextResponse.json({ ok: true, data: data.rows, count: data.rows.length, records: data.records, total: data.total }));
  } catch (e) {
    return withRefresh(NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được danh sách đơn xin') },
      { status: 502 },
    ));
  }
}
