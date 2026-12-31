import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { requireApiOperator } from '@/lib/require-operator';
import { DEMO_ORGANIZE_ID, getBlmbRecord } from '@/lib/manage-api';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';

/**
 * GET /api/qc/mau-benh-an — Mẫu bệnh án (dot-64 #86a).
 * BFF gọi WebAPI.Manage 8016 `POST api/MedicalBl/MedicalblmbRecord` bằng
 * app-token AuthCenter (xem lib/manage-api.ts). Chỉ đọc, yêu cầu đã login.
 * Route thật là `MedicalblmbRecord` (method vendor `MedicalblmbRecordgAsync`).
 * Endpoint gốc không nhận param (Data="" vì MedicalTypeItemRequest rỗng) —
 * đã probe PASS, trả blmbRecord 14 dòng (bl_mblb zt=1, tổ chức demo).
 */
export async function GET(req: NextRequest) {
  const guard = requireApiOperator(req);
  if (!guard) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const { operator, withRefresh } = guard;
  // dot-1688: route không nhận query — khóa lạ (vd organizeId=...,
  // dryRun=1 ở POST ghi) trước đây bị bỏ qua im lặng, trả/ghi dữ liệu
  // của phiên như đã lọc/chạy thử đúng ý người gọi (dot-1681 mới chặn
  // route có param). Client thật không gửi query; 401 giữ trước 400.
  if (hasInvalidQueryParams(req.nextUrl.searchParams, [])) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1729: body GET lạ trước đây bị bỏ qua, trả dữ liệu phiên như
  // đã lọc theo body (xem lib/request-body); client thật GET không body.
  if (await hasUnexpectedBody(req)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  try {
    const data = await getBlmbRecord(operator.topOrganizeId ?? DEMO_ORGANIZE_ID);
    return withRefresh(NextResponse.json({ ok: true, data, count: data.length }));
  } catch (e) {
    return withRefresh(NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được mẫu bệnh án') },
      { status: 502 },
    ));
  }
}
