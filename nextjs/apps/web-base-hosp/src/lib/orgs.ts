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
// dot-2067: alias đầu rác (mảng/object/bool/số) hoặc chỉ-khoảng-trắng
// từng chặn alias thật phía sau qua `??` — lấy chuỗi không trống đầu
// tiên; mã 'Infinity'/'NaN' dạng chữ coi như thiếu (mẫu dot-2064),
// tên/domain/host giữ nguyên văn. Số vẫn không thành mã (hợp đồng cũ).
const pickString = (...values: unknown[]): string => {
  for (const v of values) {
    if (typeof v !== 'string') continue;
    const s = v.trim();
    if (s !== '') return s;
  }
  return '';
};
const pickId = (...values: unknown[]): string => {
  for (const v of values) {
    const s = pickString(v);
    if (s !== '' && !/^[+-]?(Infinity|NaN)$/.test(s)) return s;
  }
  return '';
};

/** Chuẩn hóa 1 dòng SysOrg — chấp nhận cả PascalCase lẫn camelCase, null → ''. */
export function normalizeOrg(raw: unknown): Org {
  const r = (raw ?? {}) as Record<string, unknown>;
  return {
    organizeId: pickId(r.OrganizeId, r.organizeId),
    name: pickString(r.Name, r.name),
  };
}

/** Lọc theo từ khóa tên/mã cơ sở, không phân biệt hoa/thường. */
export function filterOrgs(orgs: Org[], keyword: string): Org[] {
  const q = keyword.trim().toLowerCase();
  if (!q) return orgs;
  return orgs.filter((o) => `${o.name} ${o.organizeId}`.toLowerCase().includes(q));
}

/**
 * dot-2132 (partial-fix86): chot danh sach co so phia client — BFF
 * GET /api/co-so tra catalogOk {ok:true,data:normalizeOrg[]}.
 * dot-2473 (review59 A083) siet fail-closed: spec BFF moi dong
 * dung {organizeId:string,name:string} ('' khi upstream
 * null/thieu, giu dong '(chua dat ten)'); SysOrgIndexVo goc
 * {string? OrganizeId, string? Name} da qua SysOrgSchema +
 * normalizeOrg o BFF. Truoc day dong rac bi loc lang va field
 * rac (null/object/so) bi coerce thanh '' -> co so gia "(chua
 * dat ten)" / mat dong that ma UI bao tong so nhu that. Nay
 * bat ky dong/field lech spec -> null de hien loi; mang rong
 * that giu [].
 */
export function orgRowsState(data: unknown): Org[] | null {
  if (!Array.isArray(data)) return null;
  const rows: Org[] = [];
  for (const r of data) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
    const row = r as Record<string, unknown>;
    if (typeof row.organizeId !== 'string' || typeof row.name !== 'string') return null;
    rows.push({ organizeId: pickId(row.organizeId), name: row.name.trim() });
  }
  return rows;
}
