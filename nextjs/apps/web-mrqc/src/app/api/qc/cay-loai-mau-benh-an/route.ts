import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { requireApiOperator } from '@/lib/require-operator';
import { normalizedUserOrganizeId } from '@/lib/user-token';
import { getBllxTreeRecord } from '@/lib/manage-api';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';

/**
 * GET /api/qc/cay-loai-mau-benh-an — Cây loại mẫu bệnh án (dot-60 #7).
 * BFF gọi WebAPI.Manage 8016 `POST api/MedicalBl/MedicalbllxTreeRecord` bằng
 * app-token AuthCenter (xem lib/manage-api.ts). Chỉ đọc, yêu cầu đã login.
 * Endpoint gốc không nhận param (Data="" theo mẫu SysItemController) — đã
 * probe PASS, trả bllxmbRecord 6 dòng.
 */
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
    const data = await getBllxTreeRecord(organizeId);
    return withRefresh(NextResponse.json({ ok: true, data, count: data.length }));
  } catch (e) {
    return withRefresh(NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được cây loại mẫu bệnh án') },
      { status: 502 },
    ));
  }
}
