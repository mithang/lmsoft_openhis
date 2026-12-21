import type { DrugFormulationUsage, DrugUsage } from '@his-next/shared-types';

/**
 * Từ điển cách dùng thuốc — helper thuần (dễ unit test).
 * Bản PDS (tính năng #26, dot-17) tái dùng nguyên mẫu web-sett #8.
 * Dữ liệu THẬT từ BaseAPI AllowAnonymous:
 * - GetMediUsageList: 43 dòng {yfCode, yfmc, py, yplx} — yplx "1" thuốc tây (30),
 *   "2" thuốc đông y (13). Đã probe live 2026-12-12.
 * - GetDrugFormulationUsageList: 36 dòng {jxCode, yfCode, zt} — QUIRK THẬT:
 *   `yfCode` KHÔNG phải 1 mã mà là CHUỖI NHIỀU MÃ cách nhau bởi dấu phẩy
 *   (vd jxCode "1" -> "5,402,601,609,1,610,608,2,401,607,404,3,605,602,9,403,4,6,604,10,11,405,008,46,611,612,613"
 *   = 27 mã; jxCode "33" -> 13 mã đông y). Toàn bộ mã trong danh sách đều khớp
 *   được với GetMediUsageList (probe 2026-12-12: missing = [] trên cả 36 dòng).
 *   Join phải tách chuỗi rồi map từng mã sang yfmc — không được coi yfCode là 1 mã.
 * - Tên dạng bào chế (jxCode -> tên) KHÔNG có nguồn đọc công khai nào
 *   (endpoint anonymous không trả, tra cứu tên cần JWT — BLOCKED-JWT):
 *   hiển thị jxCode thô + ghi rõ trên giao diện.
 */

export type YplxFilter = '' | '1' | '2';

/** "1" thuốc tây, "2" thuốc đông y, còn lại chưa rõ loại — không bịa nhãn khác. */
export function yplxLabel(yplx: string | null | undefined): string {
  if (yplx === '1') return 'Thuốc tây';
  if (yplx === '2') return 'Thuốc đông y';
  return 'Chưa rõ loại';
}

/** Tách chuỗi yfCode nhiều mã ("5,402,601") thành ["5","402","601"]. */
export function splitYfCodes(raw: string | null | undefined): string[] {
  return (raw ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s !== '');
}

/** Lọc cách dùng thuốc: chuỗi con không phân biệt hoa/thường trên yfmc/yfCode/py + lọc yplx. */
export function filterDrugUsage(rows: DrugUsage[], q: string, yplx: YplxFilter): DrugUsage[] {
  const needle = q.trim().toLowerCase();
  return rows.filter((r) => {
    if (yplx !== '' && (r.yplx ?? '') !== yplx) return false;
    if (needle === '') return true;
    return `${r.yfmc ?? ''} ${r.yfCode ?? ''} ${r.py ?? ''}`.toLowerCase().includes(needle);
  });
}

export interface JoinedFormulation {
  /** Mã dạng bào chế thô — không có tên từ nguồn đọc công khai. */
  jxCode: string;
  /** Chuỗi yfCode gốc như BaseAPI trả (nhiều mã cách nhau bởi dấu phẩy). */
  yfCode: string;
  /** Từng mã cách dùng sau khi tách. */
  yfCodes: string[];
  /** Tên cách dùng (yfmc) tương ứng từng mã, theo đúng thứ tự; null khi mã không khớp usage nào. */
  yfNames: (string | null)[];
  /** Các giá trị yplx phân biệt của những cách dùng đã khớp. */
  yplxValues: string[];
  /**
   * Loại thuốc CHỦ ĐẠO của dạng bào chế: yplx xuất hiện nhiều nhất trong
   * danh sách cách dùng đã khớp ("" khi không khớp mã nào).
   * Cần riêng field này vì dữ liệu gốc TRỘN loại: danh sách tây y 27 mã
   * vẫn chứa 1 mã đông y ("604" May sac thuoc, yplx=2) nên lọc "có ≥1 mã
   * thuộc loại" sẽ trả cả 36 dòng cho yplx=2 — lọc theo chủ đạo mới phân
   * biệt được: 35 dạng chủ đạo tây y, 1 dạng (jxCode 33) chủ đạo đông y.
   */
  yplxDominant: string;
  zt: string | null;
  /** Số mã cách dùng trong danh sách (= yfCodes.length). */
  usageCount: number;
}

/** Join dạng bào chế ↔ cách dùng: tách chuỗi yfCode rồi map từng mã sang yfmc qua GetMediUsageList. */
export function joinFormulationUsage(
  formulations: DrugFormulationUsage[],
  usages: DrugUsage[],
): JoinedFormulation[] {
  const byCode = new Map<string, DrugUsage>();
  for (const u of usages) byCode.set(u.yfCode, u);
  return formulations.map((f) => {
    const codes = splitYfCodes(f.yfCode);
    const matched = codes.map((c) => byCode.get(c) ?? null);
    const present = matched.filter((m): m is DrugUsage => m !== null);
    const counts = new Map<string, number>();
    for (const m of present) {
      const v = m.yplx ?? '';
      if (v !== '') counts.set(v, (counts.get(v) ?? 0) + 1);
    }
    let dominant = '';
    let best = 0;
    for (const [v, n] of counts) {
      if (n > best) {
        best = n;
        dominant = v;
      }
    }
    return {
      jxCode: f.jxCode ?? '',
      yfCode: f.yfCode ?? '',
      yfCodes: codes,
      yfNames: matched.map((m) => m?.yfmc ?? null),
      yplxValues: [...new Set(present.map((m) => m.yplx ?? '').filter((v) => v !== ''))],
      yplxDominant: dominant,
      zt: f.zt ?? null,
      usageCount: codes.length,
    };
  });
}

/**
 * Lọc bảng đã join: q khớp chuỗi con trên jxCode / bất kỳ mã yfCode nào /
 * bất kỳ tên yfmc nào đã join; yplx khớp theo LOẠI THUỐC CHỦ ĐẠO của dạng
 * bào chế (xem JoinedFormulation.yplxDominant — dữ liệu gốc trộn loại nên
 * lọc "có ≥1 mã thuộc loại" trả cả 36 dòng cho đông y, không phân biệt được).
 */
export function filterJoinedFormulations(rows: JoinedFormulation[], q: string, yplx: YplxFilter): JoinedFormulation[] {
  const needle = q.trim().toLowerCase();
  return rows.filter((r) => {
    if (yplx !== '' && r.yplxDominant !== yplx) return false;
    if (needle === '') return true;
    const hay = `${r.jxCode} ${r.yfCode} ${r.yfNames.filter((n): n is string => n !== null).join(' ')}`.toLowerCase();
    return hay.includes(needle);
  });
}

/** Phân trang phía BFF (API gốc không phân trang) — giống mẫu /api/drug-usage. */
export function paginate<T>(rows: T[], page: number, rowsPerPage: number): { pageRows: T[]; total: number; page: number; totalPages: number } {
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / rowsPerPage));
  const safePage = Math.min(Math.max(1, page), totalPages);
  return {
    pageRows: rows.slice((safePage - 1) * rowsPerPage, safePage * rowsPerPage),
    total,
    page: safePage,
    totalPages,
  };
}

/** Trang từ điển thuốc từ BFF (dot-2130, residual PDS của dot-2129):
 * spec route /api/drug-usage trả data {rows,total,page,records},
 * /api/drug-formulations thêm totalPages (số nguyên, records=total).
 * Component PDS trước đây chỉ kiểm !json.data rồi set thẳng nên rows
 * không phải mảng/null từng vỡ render (rows.length/map), total
 * âm-thập phân-chuỗi hiện thô "Tổng -3"/"Trang 1/2.5", HTTP lỗi kèm
 * ok:true vẫn báo tải được — mẫu EMR/OR dot-2129 (CIS dot-1619 +
 * medicinePageState dot-2105). Sai shape -> null để component hiện
 * lỗi, không báo rỗng giả. */
export interface DrugDictPage<T> {
  rows: T[];
  total: number;
  page: number;
  records: number;
  totalPages: number;
}

export function drugDictPageState<T>(
  data: unknown,
  requestedPage: unknown,
  rowsPerPage = 10,
): DrugDictPage<T> | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const d = data as Record<string, unknown>;
  if (!Array.isArray(d.rows)) return null;
  const rows = d.rows.filter(
    (r): r is T => r !== null && typeof r === 'object' && !Array.isArray(r),
  );
  const safeInt = (v: unknown, min: number): number | null =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= min ? v : null;
  const size = safeInt(rowsPerPage, 1) ?? 10;
  const validTotal = safeInt(d.total, 0);
  const total = validTotal !== null ? Math.max(validTotal, rows.length) : rows.length;
  const totalPages = Math.max(1, Math.ceil(total / size));
  const wanted = safeInt(d.page, 1) ?? safeInt(requestedPage, 1) ?? 1;
  const validRecords = safeInt(d.records, 0);
  return {
    rows,
    total,
    page: Math.min(wanted, totalPages),
    records: validRecords !== null ? Math.max(validRecords, rows.length) : total,
    totalPages,
  };
}
