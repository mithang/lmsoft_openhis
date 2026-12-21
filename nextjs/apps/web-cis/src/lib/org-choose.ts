import {
  resolveSessionOrg,
  type SessionOrg,
  type SessionOrgOperator,
} from './session-org';

/**
 * dot-2231 (partial-fix183): trạng thái trang /chon-co-so — mẫu web-emr
 * dot-2230 (gốc web-mrqc dot-1592), đối chiếu spec trực tiếp:
 * OrgServiceController.GetOrgListAsync
 * (Newtouch.HIS.SSO/HIS.BaseAPI/Controllers/OrgServiceController.cs:41-52)
 * trả FAIL khi OrganizeId trống, ngược lại SUCCESS + Data =
 * SysOrgDmnService.GetOrganizeList(showTopOrg: true)
 * (Newtouch.HIS.Center/.../SysOrgDmnService.cs:11-33) — Adapt từ query
 * zt="1" nên luôn là List<SysOrgVo> (rỗng thật [] khi không tổ chức nào
 * khớp, không bao giờ null). web-cis lấy danh sách qua getOrgList
 * (lib/baseapi.ts): POST /api/organize/OrgList, envelope His.NextJS +
 * OrganizeId = sessionOrgCode(operator) lùi tổ chức demo, JWT dịch vụ,
 * schema SysOrgVoRowsSchema; mọi lỗi FAIL/401 token/mạng/lệch schema
 * đều ném lỗi ở getOrgList. Trước đây page catch-trả-rỗng nuốt mọi lỗi
 * thành rỗng giả rồi vẫn khẳng định "chỉ có một cơ sở".
 *
 * Khác web-emr dot-2230 (không copy mù): web-cis đã bỏ fallback
 * tổ-chức-đầu từ dot-1519 và resolver phiên chặt hơn helper find-đầu
 * của web-emr — exact organizeId trước con khớp topOrganizeId
 * (dot-1511), nhiều khớp top/trùng exact khác nhau là mơ hồ fail-closed
 * (dot-1527/1652), khóa phiên là sessionOrgCode (topOrganizeId trim,
 * trắng thì lùi organizeId, dot-1578) chứ không chỉ topOrganizeId, và
 * tên trống/null là org-name-empty chứ không trình bày org khớp kèm
 * tên null. Vì vậy helper này chỉ phân loại trạng thái trang và ủy
 * quyền khớp cho resolveSessionOrg (lib/session-org.ts) — GUID khớp
 * không phân biệt hoa/thường, id null/rỗng không tự khớp, mơ hồ và
 * thiếu mã phiên vẫn là no-match kèm ghi chú đúng lý do thay vì khẳng
 * định sai "không cơ sở nào khớp". Khác /api/menu (dot-179): ở đó tên
 * cơ sở chỉ là trang trí phụ cho menu nên degradation có chủ đích; ở
 * trang này cơ sở là nội dung chính.
 */
export type OrgChooseKind = 'load-error' | 'empty' | 'no-match' | 'single' | 'multiple';

export interface OrgChooseState {
  kind: OrgChooseKind;
  /** Tên cơ sở khớp duy nhất với phiên; null khi chưa xác định được — không fallback tổ chức đầu danh sách. */
  orgName: string | null;
  orgCount: number;
  note: string;
}

const BASE_NOTE =
  'Tên cơ sở tra từ danh sách tổ chức của hệ thống gốc bằng mã truy cập dịch vụ (gồm cả tổ chức gốc).';

export function resolveOrgChooseState(
  orgs: readonly SessionOrg[],
  operator: SessionOrgOperator | null | undefined,
  loadError: boolean,
): OrgChooseState {
  if (loadError) {
    return {
      kind: 'load-error',
      orgName: null,
      orgCount: 0,
      note: 'Không tải được danh sách cơ sở từ hệ thống gốc nên chưa xác định được tên cơ sở hiện tại; điều này không có nghĩa là chỉ có một cơ sở. Tải lại trang để thử lại.',
    };
  }
  if (orgs.length === 0) {
    return {
      kind: 'empty',
      orgName: null,
      orgCount: 0,
      note: 'Hệ thống gốc không trả cơ sở nào cho tài khoản này nên chưa xác định được tên cơ sở hiện tại; điều này không có nghĩa là chỉ có một cơ sở.',
    };
  }
  const resolved = resolveSessionOrg(orgs, operator);
  if (resolved.status === 'ok' || resolved.reason === 'org-name-empty') {
    // org-name-empty: đã khớp duy nhất với phiên nhưng name
    // nullable/trống giữ nguyên null — không bịa tên, không lùi sang
    // cơ sở khác (dot-1519).
    const orgName = resolved.status === 'ok' ? resolved.name : null;
    const nameNote = orgName
      ? ''
      : ' Tên cơ sở trong dữ liệu trả về đang trống nên chưa hiển thị được tên.';
    if (orgs.length === 1) {
      return {
        kind: 'single',
        orgName,
        orgCount: 1,
        note: `${BASE_NOTE} Hệ thống chỉ trả một cơ sở cho tài khoản này nên không có lựa chọn khác để chuyển đổi.${nameNote}`,
      };
    }
    return {
      kind: 'multiple',
      orgName,
      orgCount: orgs.length,
      note: `${BASE_NOTE} Hệ thống trả ${orgs.length} cơ sở cho tài khoản này; trang này chưa hỗ trợ chuyển sang cơ sở khác.${nameNote}`,
    };
  }
  if (resolved.reason === 'org-ambiguous') {
    return {
      kind: 'no-match',
      orgName: null,
      orgCount: orgs.length,
      note: `Hệ thống gốc trả ${orgs.length} cơ sở nhưng dữ liệu khớp phiên đăng nhập hiện tại bị mơ hồ (trùng mã tổ chức hoặc nhiều cơ sở cùng thuộc một tổ chức gốc) nên trang này không khẳng định cơ sở nào là cơ sở hiện tại.`,
    };
  }
  if (resolved.reason === 'no-session-org') {
    return {
      kind: 'no-match',
      orgName: null,
      orgCount: orgs.length,
      note: `Phiên đăng nhập hiện tại không có mã tổ chức nên trang này không khẳng định cơ sở nào trong số ${orgs.length} cơ sở hệ thống gốc trả về là cơ sở hiện tại.`,
    };
  }
  if (resolved.reason === 'orglist-unavailable') {
    // Không tới được qua page (orgs luôn là mảng, lỗi tải đã tách ở
    // loadError) — giữ fail-closed nếu caller truyền sai kiểu.
    return {
      kind: 'load-error',
      orgName: null,
      orgCount: 0,
      note: 'Không tải được danh sách cơ sở từ hệ thống gốc nên chưa xác định được tên cơ sở hiện tại; điều này không có nghĩa là chỉ có một cơ sở. Tải lại trang để thử lại.',
    };
  }
  return {
    kind: 'no-match',
    orgName: null,
    orgCount: orgs.length,
    note: `Hệ thống gốc trả ${orgs.length} cơ sở nhưng không cơ sở nào khớp phiên đăng nhập hiện tại nên trang này không khẳng định cơ sở nào là cơ sở hiện tại.`,
  };
}
