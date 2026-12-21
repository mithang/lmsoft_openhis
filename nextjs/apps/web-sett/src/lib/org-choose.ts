import { pickOrganizeId } from './catalog';

/**
 * dot-2234 (partial-fix186): trạng thái trang /chon-co-so — mẫu web-emr
 * dot-2230 / web-cis dot-2231 / web-or dot-2232 / web-pds dot-2233 (gốc
 * web-mrqc dot-1592), đối chiếu spec trực tiếp, không copy mù:
 * - .NET: OrgServiceController.GetOrgListAsync
 *   (Newtouch.HIS.SSO/HIS.BaseAPI/Controllers/OrgServiceController.cs:41-52)
 *   trả FAIL khi request null hoặc OrganizeId trống/toàn khoảng trắng,
 *   ngược lại SUCCESS + Data = SysOrgDmnService.GetOrganizeList(
 *   OrganizeId, showTopOrg: true)
 *   (Newtouch.HIS.Center/.../SysOrgDmnService.cs:11-33) — Adapt từ query
 *   zt="1" (Id == topOrgId hoặc TopOrganizeId/ParentId == topOrgId) nên
 *   luôn là List<SysOrgVo>: rỗng thật [] khi không tổ chức nào khớp,
 *   không bao giờ null; OrganizeId của mỗi dòng được gán tay từ Id.
 * - BFF web-sett: getOrgList (lib/baseapi.ts) POST /api/organize/OrgList,
 *   envelope AppId His.NextJS + OrganizeId = pickOrganizeId(topOrganizeId,
 *   organizeId) || tổ chức demo (svcOrganizeId, dot-1651), Data='', JWT
 *   dịch vụ (svcAuth), schema SysOrgVoRowsSchema = baseApiTypedRows
 *   dot-2117 (lọc dòng rác; mảng có dòng mà 0 dòng hợp lệ hoặc data
 *   không phải mảng thì ném fail-closed; field SysOrgVo organizeId/
 *   topOrganizeId/name đều nullable qua nullableStr ở shared-types
 *   org.ts). Mọi lỗi FAIL/401 token/mạng/lệch schema đều ném ở
 *   getOrgList. Lưu ý envelope rơi về tổ chức demo khi phiên thiếu mã
 *   nên danh sách trả về khi đó không phải của phiên — helper không
 *   khẳng định dòng nào là cơ sở hiện tại (no-match đúng lý do).
 * Trước đây page catch-trả-rỗng nuốt mọi lỗi thành rỗng giả rồi vẫn
 * khẳng định "chỉ có một cơ sở". Nay phân biệt tường minh: lỗi tải /
 * rỗng thật / không khớp phiên / đúng một cơ sở / nhiều cơ sở — không
 * khẳng định điều dữ liệu không nói.
 *
 * Semantics phiên của web-sett (giữ, không đổi sang khóa của portal
 * khác): khóa khớp là resolveTopOrganizeId(operator) =
 * pickOrganizeId(topOrganizeId, organizeId) của phiên (dot-1651, top
 * trắng/thiếu rơi về organizeId thật) đối với organizeId hoặc
 * topOrganizeId của từng dòng, lấy dòng khớp đầu tiên, so trim +
 * không phân biệt hoa/thường như page cũ. Id null/rỗng/toàn khoảng
 * trắng không tự khớp; thiếu mã phiên là no-match đúng lý do (khác
 * không dòng nào khớp); name nullable/trống giữ nguyên (page hiện
 * formatTextValue(org?.name) = '—', ghi chú nói rõ tên đang trống
 * thay vì bịa tên hay lùi sang cơ sở khác — không fallback orgs[0],
 * đã bỏ từ dot-1651).
 * Khác web-pds/web-or: /api/menu của web-sett không tải OrgList và
 * không có catch-trả-rỗng degradation (dot-179 là của portal khác) —
 * lỗi menu trả 503 BLOCKED-JWT fail-closed, giữ nguyên, không đụng.
 */
export interface OrgChooseOrg {
  organizeId?: string | null;
  topOrganizeId?: string | null;
  name?: string | null;
}

export type OrgChooseKind = 'load-error' | 'empty' | 'no-match' | 'single' | 'multiple';

export interface OrgChooseState {
  kind: OrgChooseKind;
  /** Cơ sở khớp phiên đăng nhập; null khi chưa xác định được — không fallback orgs[0]. */
  org: OrgChooseOrg | null;
  orgCount: number;
  note: string;
}

function sameId(a: unknown, b: string): boolean {
  // GUID trim + không phân biệt hoa/thường (pickOrganizeId dot-1651);
  // id rỗng/null/toàn khoảng trắng không bao giờ "khớp" mã của phiên.
  const id = pickOrganizeId(a);
  return id !== '' && b !== '' && id.toLowerCase() === b.toLowerCase();
}

export function resolveOrgChooseState(
  orgs: readonly (OrgChooseOrg | null | undefined)[],
  currentOrgId: string | null | undefined,
  loadError: boolean,
): OrgChooseState {
  const list = Array.isArray(orgs) ? orgs : [];
  if (loadError) {
    return {
      kind: 'load-error',
      org: null,
      orgCount: 0,
      note: 'Không tải được danh sách cơ sở từ hệ thống gốc nên chưa xác định được tên cơ sở hiện tại; điều này không có nghĩa là chỉ có một cơ sở. Tải lại trang để thử lại.',
    };
  }
  if (list.length === 0) {
    return {
      kind: 'empty',
      org: null,
      orgCount: 0,
      note: 'Hệ thống gốc không trả cơ sở nào cho tài khoản này nên chưa xác định được tên cơ sở hiện tại; điều này không có nghĩa là chỉ có một cơ sở.',
    };
  }
  const sessionOrgId = pickOrganizeId(currentOrgId);
  if (sessionOrgId === '') {
    return {
      kind: 'no-match',
      org: null,
      orgCount: list.length,
      note: `Phiên đăng nhập hiện tại không có mã tổ chức nên trang này không khẳng định cơ sở nào trong số ${list.length} cơ sở hệ thống gốc trả về là cơ sở hiện tại.`,
    };
  }
  const org =
    list.find(
      (o) => o != null && (sameId(o.organizeId, sessionOrgId) || sameId(o.topOrganizeId, sessionOrgId)),
    ) ?? null;
  if (!org) {
    return {
      kind: 'no-match',
      org: null,
      orgCount: list.length,
      note: `Hệ thống gốc trả ${list.length} cơ sở nhưng không cơ sở nào khớp phiên đăng nhập hiện tại nên trang này không khẳng định cơ sở nào là cơ sở hiện tại.`,
    };
  }
  const nameNote =
    typeof org.name === 'string' && org.name.trim() !== ''
      ? ''
      : ' Tên cơ sở trong dữ liệu trả về đang trống nên chưa hiển thị được tên.';
  if (list.length === 1) {
    return {
      kind: 'single',
      org,
      orgCount: 1,
      note: `Tên cơ sở tra từ hệ thống gốc \`OrgList\` bằng mã truy cập dịch vụ (gồm cả tổ chức gốc). Hệ thống chỉ trả một cơ sở cho tài khoản này nên không có lựa chọn khác để chuyển đổi.${nameNote}`,
    };
  }
  return {
    kind: 'multiple',
    org,
    orgCount: list.length,
    note: `Tên cơ sở tra từ hệ thống gốc \`OrgList\` bằng mã truy cập dịch vụ (gồm cả tổ chức gốc). Hệ thống trả ${list.length} cơ sở cho tài khoản này; trang này chưa hỗ trợ chuyển sang cơ sở khác.${nameNote}`,
  };
}
