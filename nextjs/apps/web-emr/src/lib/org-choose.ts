/**
 * dot-2230 (partial-fix182): trạng thái trang /chon-co-so — mẫu web-mrqc
 * dot-1592. Spec .NET trực tiếp: OrgServiceController.GetOrgListAsync
 * (Newtouch.HIS.SSO/HIS.BaseAPI/Controllers/OrgServiceController.cs:41-52)
 * trả FAIL khi OrganizeId trống, ngược lại SUCCESS + Data =
 * SysOrgDmnService.GetOrganizeList(showTopOrg: true)
 * (Newtouch.HIS.Center/.../SysOrgDmnService.cs:11-33) — Adapt từ query
 * zt="1" nên luôn là List<SysOrgVo> (rỗng thật [] khi không tổ chức nào
 * khớp, không bao giờ null). Mọi lỗi khác (FAIL code, 401 token dịch vụ,
 * mạng, payload lệch schema fail-closed dot-2224) đều ném lỗi ở
 * getOrgList. Trước đây page catch-trả-rỗng nuốt mọi lỗi thành rỗng
 * giả rồi vẫn khẳng định "chỉ có một cơ sở", và `?? orgs[0]` trình bày
 * cơ sở đầu danh sách là cơ sở hiện tại kể cả khi không khớp phiên.
 * Nay phân biệt tường minh: lỗi tải / rỗng thật / không khớp phiên /
 * đúng một cơ sở / nhiều cơ sở — không khẳng định điều dữ liệu không nói.
 * Khác /api/menu (dot-179): ở đó tên cơ sở chỉ là trang trí phụ cho menu
 * nên degradation có chủ đích; ở trang này cơ sở là nội dung chính.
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

function sameId(a: string | null | undefined, b: string | null | undefined): boolean {
  // GUID không phân biệt hoa/thường (mẫu /api/menu); id rỗng/null không
  // bao giờ "khớp" id rỗng/null của phiên.
  return Boolean(a && b && a.toLowerCase() === b.toLowerCase());
}

export function resolveOrgChooseState(
  orgs: OrgChooseOrg[],
  topOrganizeId: string | null | undefined,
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
  const org =
    orgs.find((o) => sameId(o.organizeId, topOrganizeId) || sameId(o.topOrganizeId, topOrganizeId)) ??
    null;
  if (!org) {
    return {
      kind: 'no-match',
      org: null,
      orgCount: orgs.length,
      note: `Hệ thống gốc trả ${orgs.length} cơ sở nhưng không cơ sở nào khớp phiên đăng nhập hiện tại nên trang này không khẳng định cơ sở nào là cơ sở hiện tại.`,
    };
  }
  if (orgs.length === 1) {
    return {
      kind: 'single',
      org,
      orgCount: 1,
      note: 'Tên cơ sở tra từ hệ thống gốc `OrgList` bằng mã truy cập dịch vụ (gồm cả tổ chức gốc). Hệ thống chỉ trả một cơ sở cho tài khoản này nên không có lựa chọn khác để chuyển đổi.',
    };
  }
  return {
    kind: 'multiple',
    org,
    orgCount: orgs.length,
    note: `Tên cơ sở tra từ hệ thống gốc \`OrgList\` bằng mã truy cập dịch vụ (gồm cả tổ chức gốc). Hệ thống trả ${orgs.length} cơ sở cho tài khoản này; trang này chưa hỗ trợ chuyển sang cơ sở khác.`,
  };
}
