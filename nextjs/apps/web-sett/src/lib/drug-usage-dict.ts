import type { DrugFormulationUsage, DrugUsage } from '@his-next/shared-types';

/**
 * Từ điển cách dùng thuốc — helper thuần (dễ unit test).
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

// dot-1590 (residual dot-1575): field danh mục typed string nhưng JSON
// gốc có thể trả số/object/array/bool — template `${r.yfmc}` biến
// object thành "[object Object]" khớp tìm kiếm giả, splitYfCodes crash
// .split, join để jxCode/yfmc object lọt ra render crash React. Chỉ
// chuỗi có nội dung / số hữu hạn mới là mã/tên thật, còn lại rỗng/null.
function textOrEmpty(v: unknown): string {
  // dot-1868: tra ban da trim nhu nonEmpty anh em (admin-ops/ops/
  // payment-object) — truoc day giu nguyen khoang trang quanh nen
  // yplx " 1 " bi filterDrugUsage/filterJoinedFormulations so !== '1'
  // loai dong tay y that, yplxDominant " 1 " cung bi loai, jxCode
  // " 34 " khong dedupe voi "34" (option trung ma). Ma/ten that
  // khong co khoang trang quanh co nghia.
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '';
}
function textOrNull(v: unknown): string | null {
  const s = textOrEmpty(v);
  return s === '' ? null : s;
}

/** Ma loai/hieu luc da chuan hoa de so sanh/hien thi (trim, so huu han). */
export function drugCodeText(v: unknown): string {
  return textOrEmpty(v);
}

/**
 * Parse tham so loc yplx tu URL/BFF: " 1 "/" 2 " (deep-link, copy URL)
 * phai loc dung loai nhu q da trim o cung route — truoc dot-1878 so tho
 * === '1' nen yplx quanh khoang trang roi ve '' (loc rong = hien tat ca,
 * nguoi dung tuong dang xem rieng tay y). Gia tri la -> '' nhu cu.
 */
export function parseYplxFilter(raw: unknown): YplxFilter {
  const v = textOrEmpty(raw);
  return v === '1' || v === '2' ? v : '';
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** "1" thuốc tây, "2" thuốc đông y, còn lại chưa rõ loại — không bịa nhãn khác. */
export function yplxLabel(yplx: string | null | undefined): string {
  // dot-1868: render tab cach dung truyen yplx tho tu BFF — " 1 "
  // thanh "Chua ro loai" gia; trim truoc khi so nhu filter.
  const s = typeof yplx === 'string' ? yplx.trim() : yplx;
  if (s === '1' || (s as unknown) === 1) return 'Thuốc tây';
  if (s === '2' || (s as unknown) === 2) return 'Thuốc đông y';
  return 'Chưa rõ loại';
}

/** Tách chuỗi yfCode nhiều mã ("5,402,601") thành ["5","402","601"]. */
export function splitYfCodes(raw: string | null | undefined): string[] {
  return textOrEmpty(raw)
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s !== '');
}

/** Lọc cách dùng thuốc: chuỗi con không phân biệt hoa/thường trên yfmc/yfCode/py + lọc yplx. */
export function filterDrugUsage(rows: DrugUsage[], q: string, yplx: YplxFilter): DrugUsage[] {
  const needle = typeof q === 'string' ? q.trim().toLowerCase() : '';
  return (Array.isArray(rows) ? rows : []).filter((r) => {
    if (!isRecord(r)) return false;
    if (yplx !== '' && textOrEmpty(r.yplx) !== yplx) return false;
    if (needle === '') return true;
    return [r.yfmc, r.yfCode, r.py].map(textOrEmpty).join(' ').toLowerCase().includes(needle);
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
  /** Loại thuốc (yplx) tương ứng từng mã, theo đúng thứ tự; null khi mã không khớp usage nào. */
  yfYplx: (string | null)[];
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
  for (const u of Array.isArray(usages) ? usages : []) {
    if (!isRecord(u)) continue;
    const code = textOrEmpty(u.yfCode).trim();
    if (code !== '') byCode.set(code, u);
  }
  return (Array.isArray(formulations) ? formulations : []).filter(isRecord).map((f) => {
    const codes = splitYfCodes(textOrEmpty(f.yfCode));
    const matched = codes.map((c) => byCode.get(c) ?? null);
    const present = matched.filter((m): m is DrugUsage => m !== null);
    const counts = new Map<string, number>();
    for (const m of present) {
      const v = textOrEmpty(m.yplx);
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
      jxCode: textOrEmpty(f.jxCode),
      yfCode: textOrEmpty(f.yfCode),
      yfCodes: codes,
      yfNames: matched.map((m) => (m ? textOrNull(m.yfmc) : null)),
      yfYplx: matched.map((m) => (m ? textOrNull(m.yplx) : null)),
      yplxValues: [...new Set(present.map((m) => textOrEmpty(m.yplx)).filter((v) => v !== ''))],
      yplxDominant: dominant,
      zt: textOrNull(f.zt),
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
  const needle = typeof q === 'string' ? q.trim().toLowerCase() : '';
  return (Array.isArray(rows) ? rows : []).filter((r) => {
    if (!isRecord(r)) return false;
    if (yplx !== '' && textOrEmpty(r.yplxDominant) !== yplx) return false;
    if (needle === '') return true;
    const names = Array.isArray(r.yfNames) ? r.yfNames.map(textOrEmpty) : [];
    const hay = [textOrEmpty(r.jxCode), textOrEmpty(r.yfCode), ...names].join(' ').toLowerCase();
    return hay.includes(needle);
  });
}

/**
 * #31 — Tra cứu ngược (tab thứ 2 trong trang #8): chọn một dạng bào chế
 * (jxCode) -> liệt kê tất cả cách dùng đi kèm. Dùng đúng dữ liệu đã join
 * của #8 (cùng 79 dòng thật: 43 cách dùng + 36 dạng bào chế), không endpoint
 * mới — chỉ là chiều ngược của joinFormulationUsage.
 */
export interface ReverseUsage {
  yfCode: string;
  /** Tên cách dùng; null khi mã không khớp usage nào (giữ mã để hiển thị). */
  yfmc: string | null;
  /** Loại thuốc của cách dùng này ("1" tây / "2" đông); null khi không khớp. */
  yplx: string | null;
}

/** Các cách dùng đi kèm một dạng bào chế, theo đúng thứ tự chuỗi yfCode gốc. */
export function usagesForFormulation(row: JoinedFormulation, yplx: YplxFilter): ReverseUsage[] {
  const codes = isRecord(row) && Array.isArray(row.yfCodes) ? row.yfCodes : [];
  const names = isRecord(row) && Array.isArray(row.yfNames) ? row.yfNames : [];
  const yplxs = isRecord(row) && Array.isArray(row.yfYplx) ? row.yfYplx : [];
  const all = codes
    .map((code, i) => ({
      yfCode: textOrEmpty(code),
      yfmc: textOrNull(names[i]),
      yplx: textOrNull(yplxs[i]),
    }))
    .filter((u) => u.yfCode !== '');
  if (yplx === '') return all;
  // Lọc theo loại của TỪNG cách dùng (khác lọc danh sách dạng bào chế ở
  // dưới — dạng bào chế trộn loại nên 1 dạng có thể chứa cả 2 loại).
  return all.filter((u) => (u.yplx ?? '') === yplx);
}

/** Danh sách dạng bào chế cho tab ngược: lọc theo loại thuốc CHỦ ĐẠO như #8. */
export function reverseFormulations(rows: JoinedFormulation[], yplx: YplxFilter): JoinedFormulation[] {
  return filterJoinedFormulations(rows, '', yplx);
}

/**
 * #31 — khử trùng dạng bào chế theo jxCode (giữ dòng đầu, giữ nguyên thứ tự).
 * BẮT BUỘC vì dữ liệu thật có jxCode "34" lặp 2 lần Y HỆT NHAU (cùng chuỗi
 * 27 mã yfCode, cùng loại chủ đạo tây): 36 dòng quan hệ chỉ có 35 dạng riêng
 * biệt. Nếu để trùng, <select> render 2 <option> cùng key/value "34" —
 * React reconciliation với key trùng để lại option stale khi lọc (đã gặp
 * live: lọc đông y chỉ còn [33] nhưng option "34" vẫn hiện). Chỉ khử trùng
 * ở tab ngược (#31, chọn theo jxCode); tab #8 giữ nguyên 36 dòng để không
 * đổi số liệu đã probe của #8.
 */
export function dedupeFormulationsByJxCode(rows: JoinedFormulation[]): JoinedFormulation[] {
  const seen = new Set<string>();
  const out: JoinedFormulation[] = [];
  for (const r of Array.isArray(rows) ? rows : []) {
    // jxCode object/rỗng không chọn được ở <select> (value crash/giả).
    if (!isRecord(r) || typeof r.jxCode !== 'string' || r.jxCode.trim() === '') continue;
    // dot-1868: dedupe theo jxCode da trim — dong BFF cu " 34 " va
    // "34" la cung 1 dang bao che, khong render 2 option trung ma.
    const code = r.jxCode.trim();
    if (seen.has(code)) continue;
    seen.add(code);
    // dot-1943: tra dong voi jxCode DA trim (copy, khong mutate goc) —
    // truoc day dedupe theo khoa trim nhung dong giu nguyen " 34 " nen
    // option key/value dem, selectedJx "34" cua lan tai truoc khong
    // khop rows.some(r.jxCode === prev) o DrugUsageDictionary, lua
    // chon bi reset ve dong dau khi padding doi giua 2 lan tai.
    out.push(r.jxCode === code ? r : { ...r, jxCode: code });
  }
  return out;
}

/** Phân trang phía BFF (API gốc không phân trang) — giống mẫu /api/drug-usage. */
export function paginate<T>(rows: T[], page: number, rowsPerPage: number): { pageRows: T[]; total: number; page: number; totalPages: number } {
  const list = Array.isArray(rows) ? rows : [];
  const total = list.length;
  // dot-1590: rowsPerPage 0/NaN/Infinity -> totalPages Infinity/NaN,
  // page NaN -> safePage NaN slice rỗng giả. Mặc định 10/1 fail-closed.
  const perPage =
    typeof rowsPerPage === 'number' && Number.isFinite(rowsPerPage) && rowsPerPage >= 1
      ? Math.trunc(rowsPerPage)
      : 10;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const safePage = Math.min(
    Math.max(1, typeof page === 'number' && Number.isFinite(page) ? Math.trunc(page) : 1),
    totalPages,
  );
  return {
    pageRows: list.slice((safePage - 1) * perPage, safePage * perPage),
    total,
    page: safePage,
    totalPages,
  };
}
