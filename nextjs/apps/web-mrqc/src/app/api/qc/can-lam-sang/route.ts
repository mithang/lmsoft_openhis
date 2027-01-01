import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireApiOperator } from '@/lib/require-operator';
import { normalizedUserOrganizeId } from '@/lib/user-token';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';
import { isInvertedDateRange, queryDateParam } from '@/lib/date-param';
import { getInspectionExamination } from '@/lib/manage-api';

/**
 * GET /api/qc/can-lam-sang — đơn xét nghiệm/kiểm tra
 * (MedicalCenter/GetInspectionExaminationRecore gốc, dot-143).
 * reportType jy=xét nghiệm, jc=kiểm tra; mzzybz zy=nội trú (jzh=zyh),
 * mz=ngoại trú (jzh=mzh). Chỉ đọc.
 */
const QuerySchema = z.object({
  // dot-1668: jzh=''/' ' tường minh trước đây qua ?? mặc định và đi lên
  // gốc thành mã trống (rỗng khó hiểu); vắng param vẫn mặc định cũ,
  // ManageBrowse bỏ param rỗng nên client thật không bị chặn.
  // dot-1840: jzh đệm khoảng trắng (nhập tay/dán mã, kiểm
  // trim phía client vẫn qua) trước đây gửi nguyên văn lên gốc so
  // khớp exact nên trả rỗng như hồ sơ không có dữ liệu; nay trim
  // như cham-diem dot-1827, rỗng/toàn khoảng trắng vẫn 400 như cũ.
  jzh: z.string().trim().refine((v) => v.length > 0).optional(),
  // dot-1659: ksrq/jsrq phải là ngày/giờ có thật (lib/date-param);
  // chuỗi lạ/rỗng trước đây lên gốc thành 502 hoặc rơi về mặc định.
  ksrq: queryDateParam,
  jsrq: queryDateParam,
  reportType: z.enum(['jy', 'jc']).optional(),
  mzzybz: z.enum(['mz', 'zy']).optional(),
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
  if (hasInvalidQueryParams(sp, ['jzh', 'ksrq', 'jsrq', 'reportType', 'mzzybz'])) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1729: body GET lạ trước đây bị bỏ qua, trả dữ liệu phiên như
  // đã lọc theo body (xem lib/request-body); client thật GET không body.
  if (await hasUnexpectedBody(req)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  const parsed = QuerySchema.safeParse({
    jzh: sp.get('jzh') ?? undefined,
    ksrq: sp.get('ksrq') ?? undefined,
    jsrq: sp.get('jsrq') ?? undefined,
    reportType: sp.get('reportType') ?? undefined,
    mzzybz: sp.get('mzzybz') ?? undefined,
  });
  if (!parsed.success) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  const ksrq = toDateTime(parsed.data.ksrq, false) ?? '2024-01-01 00:00:00';
  const jsrq = toDateTime(parsed.data.jsrq, true) ?? '2026-12-31 23:59:59';
  // dot-1676: khoảng hiệu lực ngược trước đây lên gốc trả rỗng như
  // không có cận lâm sàng; nay 400.
  if (isInvertedDateRange(ksrq, jsrq)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Từ ngày phải trước hoặc bằng Đến ngày' }, { status: 400 }));
  }
  try {
    const data = await getInspectionExamination(
      {
        jzh: parsed.data.jzh ?? '01000',
        ksrq,
        jsrq,
        reportType: parsed.data.reportType ?? 'jy',
        mzzybz: parsed.data.mzzybz ?? 'zy',
      },
      organizeId,
    );
    return withRefresh(NextResponse.json({ ok: true, data, count: data.length }));
  } catch (e) {
    return withRefresh(NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được cận lâm sàng') },
      { status: 502 },
    ));
  }
}
