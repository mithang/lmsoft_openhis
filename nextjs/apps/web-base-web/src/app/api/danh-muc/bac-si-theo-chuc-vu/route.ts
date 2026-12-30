import { NextRequest, NextResponse } from 'next/server';
import {
  catalogError,
  catalogOk,
  catalogUnauthorized,
  DutyStaffRowsSchema,
  DutyStaffSchema,
  fetchCatalog,
  getCatalogOperator,
} from '@/lib/catalog';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { withSessionRefresh } from '@/lib/session';

/**
 * GET /api/danh-muc/bac-si-theo-chuc-vu?dutyCode=… — bác sĩ theo chức vụ
 * (BaseAPI GetStaffByDutyCode).
 *
 * BUG VENDOR — endpoint LUÔN TRẢ RỖNG, không phải lỗi BFF: controller chỉ
 * truyền OrganizeId, không truyền DutyCode (OrgServiceController.cs:127);
 * service cần DutyCode làm @searchkeyword nên luôn NULL. Probe lại với
 * Data="gatjys" (DutyCode thật) vẫn 0 dòng. Vì vậy `dutyCode` trên query
 * chỉ được ghi nhận, KHÔNG gửi lên vendor (gửi cũng không đổi kết quả),
 * và response luôn kèm `note` giải thích — trả rỗng trung thực, KHÔNG 404,
 * KHÔNG bịa nhân viên.
 */
export async function GET(req: NextRequest) {
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  const mustChange = mustChangeForbidden(req, operator);
  if (mustChange) return mustChange;
  const dutyCode = req.nextUrl.searchParams.get('dutyCode')?.trim() || undefined;
  // dot-r17-s2: giới hạn độ dài mã chức vụ fail-closed như BFF chẩn đoán
  // (vòng 15) — mã khổng lồ không được phản hồi nguyên văn trong JSON.
  if (dutyCode && dutyCode.length > 200) {
    // Vòng 34 S5: 400 validation sau guard no-store + cookie trượt
    // như nhánh catalog builder (vòng 33 S4).
    return withSessionRefresh(
      req,
      NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400, headers: { 'Cache-Control': 'no-store' } }),
    );
  }
  try {
    const rows = await fetchCatalog(
      operator,
      { path: 'api/organize/GetStaffByDutyCode', name: 'GetStaffByDutyCode', withOrganizeId: true },
      DutyStaffSchema,
      // Vòng 27 S4: chốt tầng mảng trùng DISTINCT/mảng thưa.
      DutyStaffRowsSchema,
    );
    return catalogOk(rows, 'GetStaffByDutyCode', {
      dutyCode: dutyCode ?? null,
      note: 'Hệ thống gốc bỏ qua mã chức vụ nên danh sách luôn trống (đã kiểm chứng: gửi mã chức vụ thật vẫn trả 0 dòng).',
    });
  } catch (e) {
    return catalogError(e, 'danh sách bác sĩ theo chức vụ');
  }
}
