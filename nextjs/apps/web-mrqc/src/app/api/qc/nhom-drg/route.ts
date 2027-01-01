import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { requireApiOperator } from '@/lib/require-operator';
import { normalizedUserOrganizeId } from '@/lib/user-token';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';
import { groupByMedRecord, groupByMedRecordList } from '@/lib/manage-api';
import { buildDrgRecord, DrgRecordNotFoundError, VENDOR_EXAMPLE_RECORD } from '@/lib/drg-group';

/**
 * GET /api/qc/nhom-drg — Nhóm DRG (dot-86 #90, chỉ đọc).
 * BFF gọi WebAPI.Manage 8016 `POST api/DRGGrouper/DrgGroupByMedRecord` /
 * `DrgGroupByMedRecordList` bằng app-token AuthCenter (xem lib/manage-api.ts).
 * Yêu cầu đã login.
 *
 * - `?zyh=<zyh>`: dựng record thật từ zyh (nhân khẩu + chẩn đoán qua 8016)
 *   rồi nhóm 1 hồ sơ. Trả {ok, zyh, input, result} — KHÔNG trả tên DRG
 *   (engine chỉ trả mã), KHÔNG tự dịch status/messages (chuỗi engine
 *   tiếng Trung giữ nguyên văn).
 * - `?batch=1`: nhóm hàng loạt 2 hồ sơ đã xác minh ở probe: (a) hồ sơ thật
 *   01000 dựng live từ 8016, (b) ví dụ vendor 22058878 trong comment
 *   controller — kèm cờ isVendorExample để UI ghi rõ (b) là dữ liệu mẫu
 *   của vendor, KHÔNG phải hồ sơ thật.
 * - zyh không có trong hệ thống → 404 trung thực (không bịa record).
 * - zyh sai định dạng → 400; upstream lỗi → 502.
 */
const ZYH_RE = /^[A-Za-z0-9]{1,20}$/;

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
  if (hasInvalidQueryParams(sp, ['zyh', 'batch'])) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1729: body GET lạ trước đây bị bỏ qua, trả dữ liệu phiên như
  // đã lọc theo body (xem lib/request-body); client thật GET không body.
  if (await hasUnexpectedBody(req)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }

  // dot-1676: batch chỉ '1' hoặc vắng (như tyzkxm dot-1668); giá trị
  // lạ ('0'/'2'/''/'abc') trước đây lặng lẽ rơi về nhóm đơn, batch=1
  // kèm zyh thì zyh bị bỏ qua im lặng. Client chỉ gửi một trong hai.
  const batch = sp.get('batch');
  if ((batch !== null && batch !== '1') || (batch === '1' && sp.get('zyh') !== null)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }

  try {
    if (batch === '1') {
      const real = await buildDrgRecord('01000', organizeId);
      const results = await groupByMedRecordList([real, VENDOR_EXAMPLE_RECORD], organizeId);
      return withRefresh(NextResponse.json({
        ok: true,
        results: results.map((r) => ({
          ...r,
          isVendorExample: r.Index === VENDOR_EXAMPLE_RECORD.Index,
        })),
      }));
    }

    const zyh = sp.get('zyh');
    if (!zyh || !ZYH_RE.test(zyh)) {
      return withRefresh(NextResponse.json(
        { ok: false, error: 'Tham số zyh bắt buộc: 1–20 ký tự chữ/số (trừ khi batch=1)' },
        { status: 400 },
      ));
    }
    const record = await buildDrgRecord(zyh, organizeId);
    const result = await groupByMedRecord(record, organizeId);
    return withRefresh(NextResponse.json({
      ok: true,
      zyh,
      input: {
        gender: record.gender,
        age: record.age,
        dept: record.dept,
        inHospitalTime: record.inHospitalTime,
        zdList: record.zdList,
      },
      result: {
        Index: result.Index,
        status: result.status,
        mdc: result.mdc,
        adrg: result.adrg,
        drg: result.drg,
        messages: result.messages,
      },
    }));
  } catch (e) {
    if (e instanceof DrgRecordNotFoundError) {
      return withRefresh(NextResponse.json({ ok: false, error: e.message }, { status: 404 }));
    }
    return withRefresh(NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không nhóm được DRG') },
      { status: 502 },
    ));
  }
}
