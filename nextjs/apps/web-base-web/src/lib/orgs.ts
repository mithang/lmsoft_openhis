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
 * dot-2132 (partial-fix86): chốt danh sách cơ sở phía client — BFF
 * GET /api/co-so trả catalogOk {ok:true,data:normalizeOrg[]} nên
 * mỗi dòng spec là {organizeId:string,name:string} ('' khi upstream
 * null/thiếu, giữ dòng '(chưa đặt tên)'). Component trước đây
 * setOrgs trần (base-hosp) hoặc chỉ lọc non-object (base-web
 * dot-2054): dòng null vỡ filterOrgs, name/organizeId object vỡ
 * render React. Sai shape (data không phải mảng) -> null để hiện
 * lỗi, không rỗng giả; dòng rác bỏ, dòng thật chuẩn hóa lại.
 */
export function orgRowsState(data: unknown): Org[] | null {
  if (!Array.isArray(data)) return null;
  // Vòng 18 S1: mảng thưa có lỗ từng bị filter bỏ lặng thành danh
  // sách thiếu/rỗng giả; trùng organizeId không trống (khóa dòng ở
  // giao diện) từng hiện tổng số cơ sở giả. Cả hai là lệch spec ->
  // null để hiện lỗi; [] thật và organizeId trống thật (upstream
  // OrganizeId null ở dòng demo) vẫn giữ nguyên.
  for (let i = 0; i < data.length; i += 1) {
    if (!(i in data)) return null;
  }
  // Vòng 19 S1: dòng không phải đối tượng từng bị lọc lặng thành
  // danh sách thiếu/rỗng giả. BFF /api/co-so đã typed fail-closed
  // phía máy chủ (SysOrgRowsSchema) nên dòng rác ở đây là lệch hợp
  // đồng -> null để hiện lỗi; trường rác trong dòng đối tượng vẫn
  // thành chuỗi trống như hợp đồng cũ, []/mã trống thật giữ nguyên.
  if (
    !data.every((r) => !!r && typeof r === 'object' && !Array.isArray(r))
  ) {
    return null;
  }
  const rows = (data as Record<string, unknown>[]).map(normalizeOrg);
  const seen = new Set<string>();
  for (const row of rows) {
    if (!row.organizeId) continue;
    if (seen.has(row.organizeId)) return null;
    seen.add(row.organizeId);
  }
  return rows;
}
