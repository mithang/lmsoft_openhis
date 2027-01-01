import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireApiOperator } from '@/lib/require-operator';
import { normalizedUserOrganizeId } from '@/lib/user-token';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';
import { getDoctorAdviceRecord } from '@/lib/manage-api';

/**
 * GET /api/qc/y-lenh?zyh=01000&yzlx=cq — Y lệnh bệnh nhân trung tâm (dot-60 #4).
 * BFF gọi WebAPI.Manage 8016 `POST api/MedicalDoctorsAdvice/GetDoctorAdviceRecore`
 * bằng app-token AuthCenter (xem lib/manage-api.ts). Chỉ đọc, yêu cầu đã login.
 * Mặc định zyh=01000, yzlx=cq (y lệnh dài hạn — đã probe PASS, 4 dòng).
 * yzlx: qb=tất cả, cq=dài hạn, ls=tạm thời, dr=trong ngày, zx=đang
 * thực hiện (radio gốc MedicalCenter/Index, qb là mặc định gốc).
 * dot-1654: yzlx ngoài tập này trước đây qua BFF và backend Manage
 * (MedicalDoctorsAdviceService chỉ lọc cq/ls/dr/zx) hiểu thành không
 * lọc = trả tất cả, người gọi tưởng đã lọc; nay 400 tại BFF.
 */
const QuerySchema = z.object({
  // dot-1668: zyh=''/' ' tường minh trước đây qua ?? mặc định và
  // đi lên gốc thành mã trống (rỗng khó hiểu); vắng param vẫn mặc định cũ,
  // ManageBrowse bỏ param rỗng nên client thật không bị chặn.
  // dot-1840: zyh đệm khoảng trắng (nhập tay/dán mã, kiểm
  // trim phía client vẫn qua) trước đây gửi nguyên văn lên gốc so
  // khớp exact nên trả rỗng như hồ sơ không có dữ liệu; nay trim
  // như cham-diem dot-1827, rỗng/toàn khoảng trắng vẫn 400 như cũ.
  zyh: z.string().trim().refine((v) => v.length > 0).optional(),
  yzlx: z.enum(['qb', 'cq', 'ls', 'dr', 'zx']).optional(),
});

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
  if (hasInvalidQueryParams(sp, ['zyh', 'yzlx'])) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1729: body GET lạ trước đây bị bỏ qua, trả dữ liệu phiên như
  // đã lọc theo body (xem lib/request-body); client thật GET không body.
  if (await hasUnexpectedBody(req)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  const parsed = QuerySchema.safeParse({
    zyh: sp.get('zyh') ?? undefined,
    yzlx: sp.get('yzlx') ?? undefined,
  });
  if (!parsed.success) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  try {
    const data = await getDoctorAdviceRecord(
      parsed.data.zyh ?? '01000',
      parsed.data.yzlx ?? 'cq',
      organizeId,
    );
    return withRefresh(NextResponse.json({ ok: true, data, count: data.length }));
  } catch (e) {
    return withRefresh(NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được danh sách y lệnh') },
      { status: 502 },
    ));
  }
}
