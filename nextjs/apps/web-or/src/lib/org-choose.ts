/**
 * dot-2232 (partial-fix184): trạng thái trang /chon-co-so — mẫu web-emr
 * dot-2230 / web-cis dot-2231 (gốc web-mrqc dot-1592), đối chiếu spec
 * trực tiếp, không copy mù:
 * - .NET: OrgServiceController.GetOrgListAsync
 *   (Newtouch.HIS.SSO/HIS.BaseAPI/Controllers/OrgServiceController.cs:41-52)
 *   trả FAIL khi request null hoặc OrganizeId trống/toàn khoảng trắng,
 *   ngược lại SUCCESS + Data = SysOrgDmnService.GetOrganizeList(
 *   OrganizeId, showTopOrg: true)
 *   (Newtouch.HIS.Center/.../SysOrgDmnService.cs:11-33) — Adapt từ query
 *   zt="1" (Id == topOrgId hoặc TopOrganizeId/ParentId == topOrgId) nên
 *   luôn là List<SysOrgVo>: rỗng thật [] khi không tổ chức nào khớp,
 *   không bao giờ null; OrganizeId của mỗi dòng được gán tay từ Id.
 * - BFF web-or: getOrgList (lib/baseapi.ts) POST /api/organize/OrgList,
 *   envelope AppId His.NextJS + OrganizeId = topOrganizeId ||
 *   organizeId || tổ chức demo (svcOrganizeId), Data='', JWT dịch vụ
 *   (svcAuth), schema SysOrgVoRowsSchema (mảng dòng strict dot-2216;
 *   field SysOrgVo organizeId/topOrganizeId/name đều nullable qua
 *   nullableStr ở shared-types org.ts). Mọi lỗi FAIL/401 token/mạng/
 *   lệch schema đều ném lỗi ở getOrgList.
 * Trước đây page catch-trả-rỗng nuốt mọi lỗi thành rỗng giả rồi vẫn
 * khẳng định "chỉ có một cơ sở". Nay phân biệt tường minh: lỗi tải /
 * rỗng thật / không khớp phiên / đúng một cơ sở / nhiều cơ sở — không
 * khẳng định điều dữ liệu không nói.
 *
 * Khác web-emr/web-cis (giữ semantics web-or đã chốt): web-or đã bỏ
 * fallback orgs[0] từ dot-1750 nên không còn trình bày cơ sở đầu danh
 * sách là cơ sở hiện tại; resolver phiên khớp CẢ topOrganizeId lẫn
 * organizeId của phiên (trim, không phân biệt hoa/thường — dot-1750,
 * cùng cách /api/menu dot-1763) với cả organizeId lẫn topOrganizeId
 * của từng dòng, lấy dòng khớp đầu tiên — không đổi sang khóa đơn
 * topOrganizeId của web-emr hay sessionOrgCode/resolveSessionOrg chặt
 * hơn của web-cis. Id null/rỗng/toàn khoảng trắng không tự khớp; name
 * nullable/trống giữ nguyên (page hiện '—' qua plainCellText, ghi chú
 * nói rõ tên đang trống thay vì bịa tên hay lùi sang cơ sở khác).
 * Khác /api/menu (dot-179): ở đó tên cơ sở chỉ là trang trí phụ cho
 * menu nên catch-trả-rỗng là degradation có chủ đích, giữ nguyên;
 * ở trang này cơ sở là nội dung chính nên lỗi phải tường minh.
 */
export interface OrgChooseOrg {
  organizeId?: string | null;
  topOrganizeId?: string | null;
  name?: string | null;
}

export interface OrgChooseOperator {
  topOrganizeId?: string | null;
  organizeId?: string | null;
}

export type OrgChooseKind = 'load-error' | 'empty' | 'no-match' | 'single' | 'multiple';

export interface OrgChooseState {
  kind: OrgChooseKind;
  /** Cơ sở khớp phiên đăng nhập; null khi chưa xác định được — không fallback orgs[0]. */
  org: OrgChooseOrg | null;
  orgCount: number;
  note: string;
}

export function resolveOrgChooseState(
  orgs: readonly OrgChooseOrg[],
  operator: OrgChooseOperator | null | undefined,
  loadError: boolean,
): OrgChooseState {
  if (loadError) {
    return {
      kind: 'load-error',
      org: null,
      orgCount: 0,
      note: 'Không tải được danh sách cơ sở từ hệ thống gốc nên chưa xác định được tên cơ sở hiện tại; điều này không có nghĩa là chỉ có một cơ sở. Tải lại trang để thử lại.',
    };
  }
  if (orgs.length === 0) {
    return {
      kind: 'empty',
      org: null,
      orgCount: 0,
      note: 'Hệ thống gốc không trả cơ sở nào cho tài khoản này nên chưa xác định được tên cơ sở hiện tại; điều này không có nghĩa là chỉ có một cơ sở.',
    };
  }
  // dot-1750: khớp trim/không phân biệt hoa-thường theo cả
  // topOrganizeId lẫn organizeId của phiên.
  const sessionOrgIds = [operator?.topOrganizeId, operator?.organizeId]
    .filter((o): o is string => typeof o === 'string' && o.trim() !== '')
    .map((o) => o.trim().toLowerCase());
  if (sessionOrgIds.length === 0) {
    return {
      kind: 'no-match',
      org: null,
      orgCount: orgs.length,
      note: `Phiên đăng nhập hiện tại không có mã tổ chức nên trang này không khẳng định cơ sở nào trong số ${orgs.length} cơ sở hệ thống gốc trả về là cơ sở hiện tại.`,
    };
  }
  const org =
    orgs.find(
      (o) =>
        (o.organizeId != null && sessionOrgIds.includes(o.organizeId.trim().toLowerCase())) ||
        (o.topOrganizeId != null && sessionOrgIds.includes(o.topOrganizeId.trim().toLowerCase())),
    ) ?? null;
  if (!org) {
    return {
      kind: 'no-match',
      org: null,
      orgCount: orgs.length,
      note: `Hệ thống gốc trả ${orgs.length} cơ sở nhưng không cơ sở nào khớp phiên đăng nhập hiện tại nên trang này không khẳng định cơ sở nào là cơ sở hiện tại.`,
    };
  }
  const nameNote = org.name?.trim()
    ? ''
    : ' Tên cơ sở trong dữ liệu trả về đang trống nên chưa hiển thị được tên.';
  if (orgs.length === 1) {
    return {
      kind: 'single',
      org,
      orgCount: 1,
      note: `Tên cơ sở tra từ hệ thống gốc (gồm cả tổ chức gốc). Hệ thống chỉ trả một cơ sở cho tài khoản này nên không có lựa chọn khác để chuyển đổi.${nameNote}`,
    };
  }
  return {
    kind: 'multiple',
    org,
    orgCount: orgs.length,
    note: `Tên cơ sở tra từ hệ thống gốc (gồm cả tổ chức gốc). Hệ thống trả ${orgs.length} cơ sở cho tài khoản này; trang này chưa hỗ trợ chuyển sang cơ sở khác.${nameNote}`,
  };
}
