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

// dot-1962: tên/mã đệm-trắng truthy hiện o trong, key/testid/
// selected lệch mã da trim; chuẩn hoa trim ngay khi normalize.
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
 * dot-2132 (partial-fix86): chốt danh sach cơ so phía client — BFF
 * GET /api/co-so tra catalogOk {ok:true,data:normalizeOrg[]}.
 * dot-2473 (review59 A083) siet fail-closed: spec BFF mỗi dong
 * dung {organizeId:string,name:string} ('' khi upstream
 * null/thiếu, giữ dong '(chưa đặt tên)'); SysOrgIndexVo gốc
 * {string? OrganizeId, string? Name} da qua SysOrgSchema +
 * normalizeOrg o BFF. Trước đây dong rác bi lọc lang và field
 * rác (null/object/so) bi coerce thanh '' -> cơ so gia "(chưa
 * đặt tên)" / mất dong that mà UI bao tổng so như that. Nay
 * bất kỳ dong/field lệch spec -> null để hiện lỗi; mang rỗng
 * that giữ [].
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
