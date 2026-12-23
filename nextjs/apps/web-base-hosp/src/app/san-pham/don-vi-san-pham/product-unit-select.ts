/**
 * dot-2410 (review vòng 14, A147): ProductUnit/
 * GetProductUnitSelectJson — Web MVC Areas/ProductManage
 * ProductUnitController trả IQueryable(zt="1").ToList() (không lọc
 * tổ chức, không sắp xếp), HOSP.API
 * ProductUnit_GetProductUnitSelectJson giữ đúng, allowlist BFF
 * 'rows' đã có. Caller gốc duy nhất là Herp Product/Form:
 * bindSelect #minUnit + #unitId id="Id" text="name", đổi minUnit
 * hiện tên ở [name=dw]. HOSP.Web không có caller nên panel ở trang
 * đơn vị là tra cứu nguồn select thật + xem trước giá trị điền,
 * không dựng field sản phẩm giả trong portal Base. Chỉ đọc.
 */

export interface ProductUnitRow {
  Id: string;
  name: string;
  remark: string;
  zt: string;
}

export type ProductUnitFetch = (
  input: string,
  init?: { headers?: Record<string, string> },
) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

const MALFORMED =
  'Dữ liệu đơn vị sản phẩm trả về không đúng định dạng, chưa thể hiển thị';

function requiredText(v: unknown): string {
  if (typeof v !== 'string' || !v.trim()) throw new Error(MALFORMED);
  return v.trim();
}

function optionalText(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (typeof v !== 'string') throw new Error(MALFORMED);
  return v.trim();
}

/**
 * Fail-closed: data phải là mảng entity (BFF 'rows'), mỗi dòng đủ
 * Id/name và zt="1" đúng điều kiện truy vấn gốc; trùng Id làm giá
 * trị select mơ hồ nên lỗi thay vì hiện dòng đoán. [] là rỗng thật
 * (chưa có đơn vị hiệu lực), khác lỗi BFF/malformed.
 */
export function productUnitsFromRows(data: unknown): ProductUnitRow[] {
  if (!Array.isArray(data)) throw new Error(MALFORMED);
  const seen = new Set<string>();
  return data.map((v) => {
    if (!v || typeof v !== 'object' || Array.isArray(v)) {
      throw new Error(MALFORMED);
    }
    const r = v as Record<string, unknown>;
    const row: ProductUnitRow = {
      Id: requiredText(r.Id),
      name: requiredText(r.name),
      remark: optionalText(r.remark),
      zt: requiredText(r.zt),
    };
    if (row.zt !== '1' || seen.has(row.Id)) throw new Error(MALFORMED);
    seen.add(row.Id);
    return row;
  });
}

/** Lọc client theo tên/mã/ghi chú; giữ nguyên thứ tự máy chủ trả. */
export function filterProductUnits(
  rows: ProductUnitRow[],
  keyword: string,
): ProductUnitRow[] {
  const kw = keyword.trim().toLowerCase();
  if (!kw) return rows;
  return rows.filter((r) =>
    [r.Id, r.name, r.remark].some((s) => s.toLowerCase().includes(kw)),
  );
}

/** Giá trị form sản phẩm gốc nhận khi chọn: minUnit/unitId=Id, dw=name. */
export function productUnitFill(row: ProductUnitRow): Record<string, string> {
  return { minUnit: row.Id, unitId: row.Id, dw: row.name };
}

export async function fetchProductUnits(
  fetchFn: ProductUnitFetch,
): Promise<ProductUnitRow[]> {
  const res = await fetchFn(
    '/api/base?action=ProductUnit_GetProductUnitSelectJson',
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
  return productUnitsFromRows(json.data);
}
