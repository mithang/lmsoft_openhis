/**
 * Cơ sở hiện tại của phiên trong danh sách OrgList (vòng 19 S4,
 * mục 43/44/30): OrgList(envelope = cơ sở phiên) trả cả cơ sở
 * phiên lẫn cơ sở con của nó (Id = phiên OR TopOrganizeId/ParentId
 * = phiên, SysOrgDmnService.GetOrganizeList showTopOrg) và thứ tự
 * dòng là thứ tự DB — cơ sở con ZZFAKE137 (TopOrganizeId = cơ sở
 * phiên) đứng TRƯỚC chính cơ sở phiên trong dữ liệu demo. Khớp
 * "organizeId hoặc topOrganizeId, dòng đầu tiên thắng" vì vậy hiện
 * tên cơ sở con như cơ sở hiện tại trên Shell/thông tin cá nhân
 * (bằng chứng live vòng 18: tổ chức hiện tại hiện ZZFAKE137 trong
 * khi nhân viên thuộc cơ sở DY). Nay khớp hai lượt: organizeId
 * đúng cơ sở phiên trước (trim, không phân biệt hoa/thường như
 * gốc SwithOrg), chỉ khi không có dòng nào khớp organizeId mới
 * nhận dòng topOrganizeId khớp (cấu hình phiên mang mã cấp trên
 * của cơ sở con duy nhất như dot-1851). Không khớp -> undefined,
 * caller hiện trạng thái chưa xác định, không lấy dòng đầu.
 */
export interface CurrentOrgRow {
  organizeId?: string | null;
  topOrganizeId?: string | null;
  name?: string | null;
}

function sameId(a: string | null | undefined, b: string): boolean {
  return !!a?.trim() && a.trim().toLowerCase() === b;
}

export function currentOrgOf<T extends CurrentOrgRow>(
  orgs: readonly T[],
  orgId: string | null | undefined,
): T | undefined {
  const want = (orgId ?? '').trim().toLowerCase();
  if (!want) return undefined;
  return (
    orgs.find((o) => sameId(o.organizeId, want)) ??
    orgs.find((o) => sameId(o.topOrganizeId, want))
  );
}
