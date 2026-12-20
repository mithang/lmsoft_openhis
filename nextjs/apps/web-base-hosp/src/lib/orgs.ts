/**
 * Kiểu + helper thuần cho cơ sở y tế (SysOrg) — dot-124 #136.
 * KHÔNG import node:* hay ApiClient, để client component dùng được.
 * Nguồn field: probe-gate dot-124 (API.Manage 8016 SysOrg/GetOrgList,
 * code 10000, 1 dòng): OrganizeId (null ở dòng demo), Name. Upstream
 * KHÔNG trả mã cơ sở ở dữ liệu hiện tại — UI hiện '—', không suy diễn.
 */
export interface Org {
  organizeId: string;
  name: string;
}

// dot-1962: ten/ma dem-trang truthy hien o trong, key/testid/
// selected lech ma da trim; chuan hoa trim ngay khi normalize.
const asString = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

/** Chuẩn hóa 1 dòng SysOrg — chấp nhận cả PascalCase lẫn camelCase, null → ''. */
export function normalizeOrg(raw: unknown): Org {
  const r = (raw ?? {}) as Record<string, unknown>;
  return {
    organizeId: asString(r.OrganizeId ?? r.organizeId),
    name: asString(r.Name ?? r.name),
  };
}

/** Lọc theo từ khóa tên/mã cơ sở, không phân biệt hoa/thường. */
export function filterOrgs(orgs: Org[], keyword: string): Org[] {
  const q = keyword.trim().toLowerCase();
  if (!q) return orgs;
  return orgs.filter((o) => `${o.name} ${o.organizeId}`.toLowerCase().includes(q));
}
