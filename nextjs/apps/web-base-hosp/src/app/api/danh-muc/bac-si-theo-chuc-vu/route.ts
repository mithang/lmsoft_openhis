import { NextRequest } from 'next/server';
import {
  catalogError,
  catalogOk,
  catalogUnauthorized,
  DutyStaffSchema,
  fetchCatalog,
} from '@/lib/catalog';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';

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
  // dot-2519 (X-05): guard adopt/sliding như dot-2416/2418 — BFF hết
  // hạn/mất cookie + SSO còn sống thì mint session mới, SSO chết/thiếu
  // 401 trần; mọi response sau guard bọc applySessionCookie (refresh).
  const resolution = await getOrAdoptSession(req);
  if (!resolution) return catalogUnauthorized();
  // dot-2878 (review156 X-26 residual): phiên hạn chế must-change
  // chặn 403 trước validate/upstream (lib/must-change-password).
  const mustChange = mustChangeForbidden(req, resolution);
  if (mustChange) return mustChange;
  const operator = resolution.operator;
  const dutyCode = req.nextUrl.searchParams.get('dutyCode') ?? undefined;
  try {
    const rows = await fetchCatalog(
      operator,
      { path: 'api/organize/GetStaffByDutyCode', name: 'GetStaffByDutyCode', withOrganizeId: true },
      DutyStaffSchema,
    );
    return applySessionCookie(req, resolution, catalogOk(rows, 'GetStaffByDutyCode', {
      dutyCode: dutyCode ?? null,
      note: 'Nhà cung cấp bỏ qua bản gốc nên luôn trả rỗng (lỗi nhà cung cấp đã xác minh bằng kiểm tra: gửi ="gatjys" vẫn 0 dòng).',
    }));
  } catch (e) {
    return applySessionCookie(req, resolution, catalogError(e, 'danh sách bác sĩ theo chức vụ'));
  }
}
