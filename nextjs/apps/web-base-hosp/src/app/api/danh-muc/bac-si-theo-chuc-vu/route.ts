import { NextRequest } from 'next/server';
import {
  catalogError,
  catalogOk,
  catalogUnauthorized,
  DutyStaffSchema,
  fetchCatalog,
  getCatalogOperator,
} from '@/lib/catalog';

/**
 * GET /api/danh-muc/bac-si-theo-chuc-vu?dutyCode=… — bác sĩ theo chức vụ
 * (BaseAPI GetStaffByDutyCode, dot-112 #124).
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
  const dutyCode = req.nextUrl.searchParams.get('dutyCode') ?? undefined;
  try {
    const rows = await fetchCatalog(
      operator,
      { path: 'api/organize/GetStaffByDutyCode', name: 'GetStaffByDutyCode', withOrganizeId: true },
      DutyStaffSchema,
    );
    return catalogOk(rows, 'GetStaffByDutyCode', {
      dutyCode: dutyCode ?? null,
      note: 'Nhà cung cấp bỏ qua bản gốc nên luôn trả rỗng (lỗi nhà cung cấp đã xác minh bằng kiểm tra: gửi ="gatjys" vẫn 0 dòng).',
    });
  } catch (e) {
    return catalogError(e, 'danh sách bác sĩ theo chức vụ');
  }
}
