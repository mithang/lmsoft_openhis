import type { MedicineRow } from '@/components/MedicineSearch';

/**
 * Lọc danh mục thuốc theo mã dạng bào chế `jx` — dot-109 #118 (mở rộng #81).
 *
 * Giới hạn thật (vendor `SysMedicineService.GetMedicinePage`, đã đọc code):
 * action chỉ hỗ trợ `queryParams.keyword | code (dlCode) | ypdm` — KHÔNG có
 * lọc `jx` server-side. Vì vậy lọc client-side trên toàn bộ 300 dòng đã tải
 * (BFF `/api/danh-muc/thuoc` pageSize=100 × 3 trang), KHÔNG BFF mới.
 *
 * - `jx` chỉ là MÃ (vd '3', '33') — `DrugFormulationUsageSchema` không có TÊN
 *   dạng bào chế nên UI chỉ hiện mã thô, KHÔNG bịa tên cho mã.
 * - Không đổi hành vi mặc định: không chọn mã = hiện đủ 300 thuốc (phân trang
 *   server-side như dot-81). Chỉ khi chọn 1 mã mới chuyển sang lọc client-side.
 * - Đếm số thuốc/mã là số thật từ dữ liệu đã tải (không hardcode).
 * - Từ khóa tìm kiếm ở chế độ lọc client-side giữ đúng ngữ nghĩa vendor:
 *   `ypCode == keyword || ypmc.Contains(keyword)` (không khớp mã vần `py`).
 */

/** Mã jx đã chuẩn hóa của 1 dòng: trim, rỗng/null/undefined → null. */
export function jxCodeOf(row: MedicineRow): string | null {
  const raw: unknown = row.jx;
  // dot-2072: chỉ chuỗi thật (trim) + số hữu hạn mới là mã — String(raw)
  // cũ biến mảng ['3']/bool/Infinity/object thành mã giả vào dropdown
  // đếm/lọc. Chuỗi thật 'Infinity' giữ nguyên văn (dot-2069/2070).
  const code =
    typeof raw === 'string'
      ? raw.trim()
      : typeof raw === 'number' && Number.isFinite(raw)
        ? String(raw)
        : '';
  return code === '' ? null : code;
}

/** 1 mã jx + số thuốc mang mã đó trong dữ liệu đã tải. */
export interface JxCount {
  jx: string;
  count: number;
}

/**
 * Đếm số thuốc theo từng mã jx (chỉ mã có ít nhất 1 thuốc; dòng không có mã
 * jx không vào dropdown — vẫn hiện khi chọn "Tất cả"). Sắp xếp theo mã tăng
 * dần (so số khi cả hai đều là số, vd '3' trước '33').
 */
export function jxCounts(rows: MedicineRow[]): JxCount[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const code = jxCodeOf(row);
    if (code === null) continue;
    counts.set(code, (counts.get(code) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([jx, count]) => ({ jx, count }))
    .sort((a, b) => {
      // dot-2102: jx là MÃ chuỗi (SysMedicineVO.jx string) — Number()
      // trần sắp '0x10' như 16, '1e2' như 100, '+5'/'5.0' như 5 trong
      // dropdown. Chỉ mã nguyên thập phân thuần mới so số (BigInt để
      // mã dài không mất chính xác); còn lại locale như cũ.
      const na = /^-?\d+$/.test(a.jx) ? BigInt(a.jx) : null;
      const nb = /^-?\d+$/.test(b.jx) ? BigInt(b.jx) : null;
      if (na !== null && nb !== null) return na < nb ? -1 : na > nb ? 1 : a.jx.localeCompare(b.jx);
      return a.jx.localeCompare(b.jx);
    });
}

/**
 * Khớp từ khóa theo đúng ngữ nghĩa vendor (`ypCode == keyword` hoặc
 * `ypmc.Contains(keyword)`; so sánh ypmc không phân biệt hoa/thường như
 * collation SQL Server mặc định). Từ khóa rỗng → khớp mọi dòng.
 */
export function matchesMedicineKeyword(row: MedicineRow, keyword: string): boolean {
  const kw = keyword.trim();
  if (kw === '') return true;
  // dot-2072: ypCode/ypmc rác (không phải chuỗi) không khớp giả, không
  // crash .trim/.toLowerCase — dữ liệu client không qua zod phía browser.
  if (typeof row.ypCode === 'string' && row.ypCode.trim() === kw) return true;
  const name: unknown = row.ypmc;
  if (typeof name !== 'string') return false;
  return name.toLowerCase().includes(kw.toLowerCase());
}

/** Lọc 1 danh sách thuốc theo mã jx ('' = tất cả, không lọc). */
export function filterMedicinesByJx(rows: MedicineRow[], jx: string): MedicineRow[] {
  const code = jx.trim();
  if (code === '') return rows;
  return rows.filter((row) => jxCodeOf(row) === code);
}

/** Lọc kết hợp: mã jx + từ khóa (cả hai đều áp trên dữ liệu đã tải). */
export function filterMedicines(
  rows: MedicineRow[],
  opts: { jx?: string; keyword?: string },
): MedicineRow[] {
  const byJx = filterMedicinesByJx(rows, opts.jx ?? '');
  const kw = (opts.keyword ?? '').trim();
  if (kw === '') return byJx;
  return byJx.filter((row) => matchesMedicineKeyword(row, kw));
}
