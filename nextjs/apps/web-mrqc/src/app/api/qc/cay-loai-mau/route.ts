import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { requireApiOperator } from '@/lib/require-operator';
import { normalizedUserOrganizeId } from '@/lib/user-token';
import { getBllxRecord, getBlmbRecord } from '@/lib/manage-api';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';

/**
 * GET /api/qc/cay-loai-mau — Cây loại bệnh án → mẫu con (dot-83 #86a).
 * BFF gọi song song WebAPI.Manage 8016 `MedicalbllxRecord` (6 loại) +
 * `MedicalblmbRecord` (14 mẫu) bằng app-token AuthCenter (xem lib/manage-api.ts),
 * trả cả hai danh sách để client ghép cây bằng mã loại `Bllx` (lib/bllx-tree.ts).
 * Chỉ đọc, yêu cầu đã login. Khác BFF dot-60 `/api/qc/cay-loai-mau-benh-an`
 * (chỉ trả 6 dòng `bllxmbRecord` phẳng) — route này giữ nguyên, không thay.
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
    const [types, templates] = await Promise.all([getBllxRecord(organizeId), getBlmbRecord(organizeId)]);
    return withRefresh(NextResponse.json({
      ok: true,
      data: { types, templates },
      counts: { types: types.length, templates: templates.length },
    }));
  } catch (e) {
    return withRefresh(NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được cây loại mẫu bệnh án') },
      { status: 502 },
    ));
  }
}
