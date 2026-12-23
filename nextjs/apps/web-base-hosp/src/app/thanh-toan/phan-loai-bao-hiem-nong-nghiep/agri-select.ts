/**
 * dot-2410 (review vòng 14, A225): SysAgriInsuranceChargeCategory/
 * GetListSelectJson — repo GetValidList(organizeId) =
 * OrganizeId + zt="1" OrderBy(px); caller gốc SysChargeItem/Form
 * bindSelect #nbdlCode id="dlCode" text="dlmc" theo tổ chức đã
 * chọn, CommonLibrary/ChargeItemForm dùng organizeId="*". HOSP.API
 * SysAgriInsuranceChargeCategory_GetListSelectJson ép Org(session)
 * và không có ScopeOrg như SysMedicalRecordChargeCategory nên
 * panel chỉ tra danh mục hiệu lực của tổ chức phiên, không gửi
 * organizeId/"*" giả (residual thư viện chung ghi ở report).
 * Allowlist BFF 'rows' đã có. Chỉ đọc.
 */

export interface AgriCategoryRow {
  dlId: number;
  dlCode: string;
  dlmc: string;
  OrganizeId: string;
  py: string;
  mzzybz: string;
  px: number | null;
  zt: string;
}

export type AgriFetch = (
  input: string,
  init?: { headers?: Record<string, string> },
) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

const MALFORMED =
  'Dữ liệu phân loại BH nông nghiệp trả về không đúng định dạng, chưa thể hiển thị';

function requiredText(v: unknown): string {
  if (typeof v !== 'string' || !v.trim()) throw new Error(MALFORMED);
  return v.trim();
}

function optionalText(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (typeof v !== 'string') throw new Error(MALFORMED);
  return v.trim();
}

/** Nhãn mzzybz đúng entity/form gốc: 0 Chung, 1 Ngoại trú, 2 Nội trú. */
export function mzzybzLabel(v: string): string {
  if (v === '0') return 'Chung';
  if (v === '1') return 'Ngoại trú';
  if (v === '2') return 'Nội trú';
  if (v === '') return '';
  throw new Error(MALFORMED);
}

/**
 * Fail-closed: mảng entity, dlId nguyên dương, dlCode/dlmc/
 * OrganizeId đủ, zt="1" đúng GetValidList, mzzybz chỉ 0/1/2/rỗng,
 * px null hoặc nguyên; trùng dlCode làm giá trị select nbdlCode
 * mơ hồ nên lỗi. Thứ tự px của máy chủ được giữ nguyên. [] là
 * rỗng thật của tổ chức phiên, khác lỗi BFF/malformed.
 */
export function agriCategoriesFromRows(data: unknown): AgriCategoryRow[] {
  if (!Array.isArray(data)) throw new Error(MALFORMED);
  const seen = new Set<string>();
  return data.map((v) => {
    if (!v || typeof v !== 'object' || Array.isArray(v)) {
      throw new Error(MALFORMED);
    }
    const r = v as Record<string, unknown>;
    if (
      typeof r.dlId !== 'number' ||
      !Number.isInteger(r.dlId) ||
      r.dlId <= 0
    ) {
      throw new Error(MALFORMED);
    }
    if (
      r.px !== null &&
      r.px !== undefined &&
      (typeof r.px !== 'number' || !Number.isInteger(r.px))
    ) {
      throw new Error(MALFORMED);
    }
    const row: AgriCategoryRow = {
      dlId: r.dlId,
      dlCode: requiredText(r.dlCode),
      dlmc: requiredText(r.dlmc),
      OrganizeId: requiredText(r.OrganizeId),
      py: optionalText(r.py),
      mzzybz: optionalText(r.mzzybz),
      px: r.px === undefined ? null : (r.px as number | null),
      zt: requiredText(r.zt),
    };
    mzzybzLabel(row.mzzybz);
    if (row.zt !== '1' || seen.has(row.dlCode)) throw new Error(MALFORMED);
    seen.add(row.dlCode);
    return row;
  });
}

/** Lọc client theo mã/tên/mã đầu chữ; giữ thứ tự px máy chủ trả. */
export function filterAgriCategories(
  rows: AgriCategoryRow[],
  keyword: string,
): AgriCategoryRow[] {
  const kw = keyword.trim().toLowerCase();
  if (!kw) return rows;
  return rows.filter((r) =>
    [r.dlCode, r.dlmc, r.py].some((s) => s.toLowerCase().includes(kw)),
  );
}

/** Giá trị form hạng mục phí gốc nhận khi chọn: nbdlCode=dlCode. */
export function agriFill(row: AgriCategoryRow): Record<string, string> {
  return { nbdlCode: row.dlCode };
}

export async function fetchAgriCategories(
  fetchFn: AgriFetch,
): Promise<AgriCategoryRow[]> {
  const res = await fetchFn(
    '/api/base?action=SysAgriInsuranceChargeCategory_GetListSelectJson',
    { headers: { accept: 'application/json' } },
  );
  const json = (await res.json().catch(() => null)) as {
    ok?: boolean;
    data?: unknown;
    error?: unknown;
  } | null;
  if (!res.ok || json?.ok !== true) {
    throw new Error(
      typeof json?.error === 'string' && json.error.trim()
        ? json.error.trim()
        : `Lỗi ${res.status}`,
    );
  }
  return agriCategoriesFromRows(json.data);
}
