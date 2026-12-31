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
  const items = linkedUsageItems(yfCode, names);
  if (!items.length) return '—';
  return items.map((i) => i.label).join(', ');
}

/**
 * dot-1525 — từng mã liên hệ kèm nhãn "Tên cách dùng (mã)" cho
 * tab FormulationUsageLink (chip hiện tên thay mã thô; tên có thể
 * chứa dấu phẩy nên không tách ngược từ yfLabel đã nối chuỗi).
 * Lookup lỗi/mã lạ giữ nguyên mã (fail-soft như linkedUsageLabel).
 */
export function linkedUsageItems(
  yfCode: string | null | undefined,
  names: ReadonlyMap<string, string>,
): { code: string; label: string }[] {
  return splitLinkedUsageCodes(yfCode).map((code) => {
    const name = names.get(code);
    return { code, label: name && name !== code ? `${name} (${code})` : code };
  });
}

/**
 * dot-1525 — nhãn dạng bào chế "Tên (mã)" từ map jxCode→jxmc
 * (SysMedicineFormulation_GetListSelectJson đã allowlist, zt='1');
 * mã ngoài danh sách/lookup lỗi giữ nguyên mã, rỗng → "—".
 */
export function formulationLabel(
  jxCode: string | null | undefined,
  names: ReadonlyMap<string, string>,
): string {
  const code = (jxCode ?? '').trim();
  if (!code) return '—';
  const name = names.get(code);
  return name && name !== code ? `${name} (${code})` : code;
}

export type CatalogRow = Record<string, unknown>;

/**
 * Trích danh sách dòng từ body BFF — chấp nhận cả 2 dạng đã có trong cây:
 * - `{ok:true, data:[...]}` (vd /api/drug-formulations)
 * - `{ok:true, data:{rows:[...], total, ...}}` (vd /api/drug-usage — BFF phân trang sẵn)
 * Trả null khi không phải danh sách (để CatalogClient báo lỗi trung thực).
 */
export function extractCatalogRows(body: unknown): CatalogRow[] | null {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) return null;
  // dot-2175 (verify168 partial-fix128): fail-closed như normalizeRows
  // dot-2173 — cả 3 họ BFF nuôi CatalogClient đều zod-parse mảng object
  // phía server (danh-muc fetchCatalog/catalogOk, drug-usage
  // DrugUsageRowsSchema, drug-formulations map object), nên phần tử
  // không-phải-object / total-records hỏng là lệch shape: trả null để
  // CatalogClient báo lỗi tường minh, không lọc lặng thành thiếu/rỗng
  // giả (mẫu dot-2054). [] thật giữ nguyên.
  if ('ok' in body && (body as { ok?: unknown }).ok !== true) return null;
  const data = (body as { data?: unknown }).data;
  // Vòng 45 S4: Array.every bỏ qua lỗ mảng thưa nên [,,] từng
  // qua thành danh sách length đếm cả lỗ (tổng giả, mẫu
  // orgRowsState/regAppRowsState vòng 18) — kiểm từng chỉ số,
  // lỗ là lệch spec -> null; [] thật giữ nguyên.
  const validRows = (arr: unknown[]): CatalogRow[] | null => {
    for (let i = 0; i < arr.length; i += 1) {
      const r: unknown = arr[i];
      if (!(i in arr) || !r || typeof r !== 'object' || Array.isArray(r)) {
        return null;
      }
    }
    return arr as CatalogRow[];
  };
  // dot-3372: metadata đếm/trang đi kèm trước đây bị bỏ qua hoặc chỉ
  // kiểm integer thường — total 1e21, count lệch số dòng, page 0/lẻ,
  // total != records vẫn qua thành danh sách "đủ" giả. Spec các BFF
  // nuôi CatalogClient: catalogOk {data:[], total=data.length},
  // drug-usage {data:{rows,total,page,records=total}}, BFF base
  // count=rows.length. Metadata có mặt mà lệch -> null; [] thật,
  // total/records 0 thật và metadata vắng mặt (shape cũ) giữ.
  const isCount = (v: unknown): v is number =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
  const bodyCount = (body as { count?: unknown }).count;
  if (Array.isArray(data)) {
    const rows = validRows(data);
    if (!rows) return null;
    const bodyTotal = (body as { total?: unknown }).total;
    if (bodyTotal !== undefined && (!isCount(bodyTotal) || bodyTotal !== rows.length)) {
      return null;
    }
    if (bodyCount !== undefined && (!isCount(bodyCount) || bodyCount !== rows.length)) {
      return null;
    }
    return rows;
  }
  if (data !== null && typeof data === 'object' && !Array.isArray(data)) {
    const paged = data as {
      rows?: unknown;
      total?: unknown;
      records?: unknown;
      page?: unknown;
    };
    if (!Array.isArray(paged.rows)) return null;
    const rows = validRows(paged.rows);
    if (!rows) return null;
    for (const total of [paged.total, paged.records]) {
      if (total === undefined) continue;
      if (!isCount(total) || total < rows.length) return null;
    }
    if (
      paged.total !== undefined &&
      paged.records !== undefined &&
      paged.total !== paged.records
    ) {
      return null;
    }
    if (
      paged.page !== undefined &&
      !(typeof paged.page === 'number' && Number.isSafeInteger(paged.page) && paged.page >= 1)
    ) {
      return null;
    }
    if (bodyCount !== undefined && (!isCount(bodyCount) || bodyCount !== rows.length)) {
      return null;
    }
    return rows;
  }
  return null;
}

/**
 * Số dòng BFF /api/drug-usage trả tối đa 1 lần — để CatalogClient lấy
 * hết rồi tìm kiếm/phân trang client-side. Vòng 17 S1 (F4): trần cũ
 * 50 chỉ vừa dữ liệu mẫu 43 dòng; dữ liệu bệnh viện thật vượt 50 là
 * danh sách bị cắt cụt lặng mà số đếm vẫn hiện như đầy đủ. Trần mới
 * 1000 (khớp trần `rows` của BFF) rộng hơn danh mục cách dùng thực tế
 * của bệnh viện lớn; web-checker L4 vẫn đối chiếu `total` của BFF với
 * số dòng trang hiện để phát hiện nếu dữ liệu thật vượt trần.
 */
export const DRUG_USAGE_BFF_ROWS = 1000;

/**
 * Vòng 17 S1 (F4): bỏ dấu tiếng Việt cho khóa tìm kiếm — gõ "uong",
 * "vien nen" vẫn khớp "Uống", "Viên nén" (tiền lệ clientsSearchKey
 * vòng 13). đ/Đ không tách được bằng NFD nên đổi tay sang d/D. Chỉ
 * khóa so khớp mới bỏ dấu, chữ hiển thị giữ nguyên dấu đầy đủ.
 */
export function foldSearchText(v: string): string {
  return v
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

/** Ghép các phần (tên/mã/nhãn) thành một khóa tìm kiếm không dấu. */
export function searchTextOf(parts: ReadonlyArray<string | null | undefined>): string {
  return foldSearchText(parts.filter((p): p is string => !!p && p.trim() !== '').join(' '));
}
