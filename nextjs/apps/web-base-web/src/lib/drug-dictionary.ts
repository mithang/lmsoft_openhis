/**
 * dot-113 #125 — helper thuần cho bảng cách dùng thuốc + dạng bào chế.
 *
 * Nguồn thật: BaseAPI AllowAnonymous (không cần token):
 * - POST api/system/GetMediUsageList → DrugUsageEntity[] (43 dòng, probe 2026-12-14)
 * - POST api/system/GetDrugFormulationUsageList → DrugFormulationUsageVO[] (36 dòng)
 * Response dạng bào chế CHỈ có 3 field (jxCode / yfCode / zt) — yfCode là
 * chuỗi mã cách dùng ngăn bởi dấu phẩy, KHÔNG có tên dạng bào chế (jxmc).
 * Helper dưới đây chỉ tách/hiển thị đúng field response có — không suy thêm
 * quan hệ, không tự dịch tên.
 */

/** Tách chuỗi mã cách dùng liên hệ "5,402,601,..." thành mảng mã, giữ thứ tự, khử trùng. */
export function splitLinkedUsageCodes(yfCode: string | null | undefined): string[] {
  if (!yfCode) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of yfCode.split(',')) {
    const code = part.trim();
    if (!code || seen.has(code)) continue;
    seen.add(code);
    out.push(code);
  }
  return out;
}

/**
 * dot-1515 — cột yfCode dạng bào chế: hiện "Tên cách dùng (mã)" cho
 * từng mã liên hệ, tên từ SysMedicine_GetUsageFloat (xt_ypyf zt='1',
 * đã allowlist; xem code-lookups dot-1506). Lookup lỗi/rỗng/mã lạ
 * giữ nguyên mã (fail-soft); không có mã nào → "—".
 */
export function linkedUsageLabel(
  yfCode: string | null | undefined,
  names: ReadonlyMap<string, string>,
): string {
  const codes = splitLinkedUsageCodes(yfCode);
  if (!codes.length) return '—';
  return codes
    .map((code) => {
      const name = names.get(code);
      return name && name !== code ? `${name} (${code})` : code;
    })
    .join(', ');
}

export type CatalogRow = Record<string, unknown>;

/**
 * Trích danh sách dòng từ body BFF — chấp nhận cả 2 dạng đã có trong cây:
 * - `{ok:true, data:[...]}` (vd /api/drug-formulations)
 * - `{ok:true, data:{rows:[...], total, ...}}` (vd /api/drug-usage — BFF phân trang sẵn)
 * Trả null khi không phải danh sách (để CatalogClient báo lỗi trung thực).
 */
export function extractCatalogRows(body: unknown): CatalogRow[] | null {
  if (body === null || typeof body !== 'object') return null;
  const data = (body as { data?: unknown }).data;
  if (Array.isArray(data)) return data as CatalogRow[];
  if (data !== null && typeof data === 'object' && Array.isArray((data as { rows?: unknown }).rows)) {
    return (data as { rows: CatalogRow[] }).rows;
  }
  return null;
}

/** Số dòng BFF /api/drug-usage trả tối đa 1 lần (43 dòng thật < 50) — để CatalogClient lấy hết rồi tìm kiếm/phân trang client-side. */
export const DRUG_USAGE_BFF_ROWS = 50;
