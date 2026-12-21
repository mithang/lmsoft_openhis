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

/** "1" thuốc tây, "2" thuốc đông y, còn lại chưa rõ loại — không bịa nhãn khác. */
export function yplxLabel(yplx: string | null | undefined): string {
  // dot-1768: yplx ' 1 '/' 2 ' qua so khớp trần thành chưa rõ loại.
  const code = (yplx ?? '').trim();
  if (code === '1') return 'Thuốc tây';
  if (code === '2') return 'Thuốc đông y';
  return 'Chưa rõ loại';
}

/**
 * dot-1667: ô Loại/Hiệu lực dashboard — fallback cũ `Loại ${plainCellText}`
 * hiện 'Loại —'/'Hiệu lực —' khi rỗng và 'Loại 9' không ghi chưa xác minh
 * khi mã lạ, lệch convention nhãn enum web-or (rỗng '—', lạ giữ mã +
 * chưa xác minh). Nhãn đã biết giữ nguyên văn dashboard (Thuốc tây/đông y,
 * ✓ Hiệu lực/Ngừng dùng); mã trim như nhãn enum khác.
 */
export function drugUsageYplxCellText(yplx: string | null | undefined): string {
  const code = (yplx ?? '').trim();
  if (code === '') return '—';
  if (code === '1' || code === '2') return yplxLabel(code);
  return `Mã ${code} (chưa xác minh ý nghĩa)`;
}

/** dot-2064: mã zt chỉ chuỗi trim/số hữu hạn/bool .NET thật;
 * mảng ['1']/object/NaN/Infinity/chuỗi 'Infinity'/'NaN' -> '' như
 * thiếu (mẫu identityText dot-2053/2060) thay vì String(...) biến
 * thành '1' Hiệu lực giả/'Mã [object Object]'. */
function ztCodeText(zt: unknown): string {
  if (typeof zt === 'boolean') return String(zt);
  if (typeof zt === 'number' && Number.isFinite(zt)) return String(zt);
  if (typeof zt !== 'string') return '';
  const s = zt.trim();
  return /^[+-]?(Infinity|NaN)$/.test(s) ? '' : s;
}

export function drugUsageZtCellText(zt: string | boolean | null | undefined): string {
  const code = ztCodeText(zt);
  if (code === '') return '—';
  // dot-1802: bản sao sót ztLabel dot-1763/userZtSuffix dot-1797 — zt
  // 'True'/true/'False'/false (.NET bool) hiện mã chưa xác minh oan.
  const lower = code.toLowerCase();
  if (code === '1' || lower === 'true') return '✓ Hiệu lực';
  if (code === '0' || lower === 'false') return 'Ngừng dùng';
  return `Mã ${code} (chưa xác minh ý nghĩa)`;
}

/**
 * dot-1542 (residual dot-1528): ô `py` rỗng hiện '—' nhất quán như ô rỗng
 * DataTable dot-1424/dot-1445. `DrugUsage.py` nullable/optional
 * (shared-types): trang chủ cũ `py ?? '—'` còn lọt ''/toàn khoảng trắng,
 * DrugUsageDictionary cũ `py ?? ''` trắng mọi trường hợp rỗng. `py` thật
 * giữ nguyên văn (không trim/đổi mã tra nhanh); chỉ hiển thị, filter/payload
 * không đổi.
 */
export function drugUsagePyText(py: string | null | undefined): string {
  return py == null || py.trim() === '' ? '—' : py;
}

/**
 * dot-1556: text cột "Cách dùng kèm theo (tên đã join)" — join cũ
 * `names.map((n, i) => n ?? codes[i] ?? '').join(', ')` lọt tên
 * ''/toàn khoảng trắng (yfmc string vẫn có thể rỗng) thành đoạn trắng
 * ", ,", và mảng rỗng thành ô trắng, lệch convention ô rỗng '—'
 * dot-1424/dot-1445/dot-1542. Tên thật giữ nguyên văn; tên rỗng fallback
 * mã tương ứng nguyên văn; cả hai rỗng bỏ đoạn; không còn đoạn nào -> '—'.
 * Chỉ hiển thị, join/filter/payload không đổi.
 */
export function formulationUsageNamesText(
  names: readonly (string | null)[],
  codes: readonly string[],
): string {
  const parts: string[] = [];
  const len = Math.max(names.length, codes.length);
  for (let i = 0; i < len; i += 1) {
    const name = names[i];
    if (name != null && name.trim() !== '') {
      parts.push(name);
      continue;
    }
    const code = codes[i];
    if (code != null && code.trim() !== '') parts.push(code);
  }
  return parts.length > 0 ? parts.join(', ') : '—';
}

/** Tách chuỗi yfCode nhiều mã ("5,402,601") thành ["5","402","601"]. */
export function splitYfCodes(raw: string | null | undefined): string[] {
  // dot-1879: mã lặp trong chuỗi yfCode (kể cả khác hoa/thường/đệm
  // khoảng trắng) trước đây đếm trùng usageCount, hiện tên cách dùng
  // trùng và còn làm lệch yplxDominant (mã đông y lặp 2 lần thắng mã
  // tây y thật) — dedupe giữ mục đầu như catalog dot-1776/join dot-1768.
  const seen = new Set<string>();
  return (raw ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => {
      if (s === '' || seen.has(s.toLowerCase())) return false;
      seen.add(s.toLowerCase());
      return true;
    });
}

/** dot-1788: bỏ dấu như workspaceOf dot-1776 — yfmc đã dịch có dấu
 * không khớp keyword không dấu và ngược lại. */
function foldText(v: string): string {
  return v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
}

/** Lọc cách dùng thuốc: chuỗi con không phân biệt hoa/thường/dấu trên yfmc/yfCode/py + lọc yplx. */
export function filterDrugUsage(rows: DrugUsage[], q: string, yplx: YplxFilter): DrugUsage[] {
  const needle = foldText(q.trim());
  return rows.filter((r) => {
    if (yplx !== '' && (r.yplx ?? '').trim() !== yplx) return false;
    if (needle === '') return true;
    return foldText(`${r.yfmc ?? ''} ${r.yfCode ?? ''} ${r.py ?? ''}`).includes(needle);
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
  // dot-1768: yfCode có khoảng trắng bao quanh không khớp mã đã tách/trim;
  // mã trùng giữ mục đầu như catalog khác (trước đây mục sau ghi đè).
  for (const u of usages) {
    // dot-1788: mã trùng/khác hoa-thường là cùng cách dùng (dot-1776).
    const code = (u.yfCode ?? '').trim().toLowerCase();
    if (code && !byCode.has(code)) byCode.set(code, u);
  }
  return formulations.map((f) => {
    const codes = splitYfCodes(f.yfCode);
    const matched = codes.map((c) => byCode.get(c.toLowerCase()) ?? null);
    const present = matched.filter((m): m is DrugUsage => m !== null);
    const counts = new Map<string, number>();
    for (const m of present) {
      const v = (m.yplx ?? '').trim();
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
      yplxValues: [...new Set(present.map((m) => (m.yplx ?? '').trim()).filter((v) => v !== ''))],
      yplxDominant: dominant,
      zt: ztCodeText(f.zt) || null, // dot-2064: zt không phải chuỗi không vỡ .trim()/thành mã giả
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
  const needle = foldText(q.trim());
  return rows.filter((r) => {
    if (yplx !== '' && r.yplxDominant !== yplx) return false;
    if (needle === '') return true;
    const hay = foldText(`${r.jxCode} ${r.yfCode} ${r.yfNames.filter((n): n is string => n !== null).join(' ')}`);
    return hay.includes(needle);
  });
}

/** Phân trang phía BFF (API gốc không phân trang) — giống mẫu /api/drug-usage. */
export function paginate<T>(rows: T[], page: number, rowsPerPage: number): { pageRows: T[]; total: number; page: number; totalPages: number } {
  // dot-1689: page/rowsPerPage le/NaN/<=0 truoc day lot vao slice
  // (page=1.5 tra page le, NaN slice rong) — chuan hoa so nguyen
  // nhu clampListPage dot-1674, trang vuot cuoi kep trang cuoi.
  const size = Math.floor(rowsPerPage);
  const safeSize = Number.isFinite(size) && size >= 1 ? size : 10;
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / safeSize));
  const current = Math.floor(page);
  const safePage = Number.isFinite(current) ? Math.min(Math.max(1, current), totalPages) : 1;
  return {
    pageRows: rows.slice((safePage - 1) * safeSize, safePage * safeSize),
    total,
    page: safePage,
    totalPages,
  };
}

/** Trang từ điển thuốc từ BFF (dot-2129, fail-closed dot-2213):
 * spec trực tiếp route /api/drug-usage + /api/drug-formulations —
 * cả hai dựng data bằng paginate(filtered, page, rows) ở trên và
 * trả {rows: pageRows, total, page: safePage, records: total,
 * totalPages}; caller duy nhất DrugUsageDictionary luôn gửi
 * rows=ROWS_PER_PAGE=10. paginate: total = filtered.length,
 * totalPages = max(1, ceil(total/size)), page kẹp 1..totalPages
 * (yêu cầu vượt cuối -> trang cuối có dòng, không rỗng), rows =
 * slice đúng trang (rỗng thật total=0 -> rows [], page 1,
 * totalPages 1; total>0 -> rows.length =
 * min(size, total-(page-1)*size)). Dòng là object: upstream .NET
 * HIS.BaseAPI SystemController trả BusResult<List<DrugUsageEntity>>
 * /List<DrugFormulationUsageVO>, BFF parse qua
 * DrugUsageRowsSchema/DrugFormulationUsageRowsSchema rồi lọc/join
 * thành object. Trước đây (dot-2129) dòng rác bị lọc lặng,
 * total/records hỏng lùi rows.length, total<rows nâng Math.max,
 * page hỏng lùi trang yêu cầu, page vượt kẹp lại, totalPages lạ
 * bị tính lại — đều bịa tổng/trang/thiếu dòng khi payload lệch
 * invariant bất khả thi hợp lệ trên. Nay lệch bất kỳ -> null để
 * component hiện error sẵn có; rỗng thật + field nullable trong
 * dòng giữ nguyên. requestedPage không còn dùng để bịa page
 * (page BFF kẹp có thể khác trang yêu cầu hợp lệ). */
export interface DrugDictPage<T> {
  rows: T[];
  total: number;
  page: number;
  records: number;
  totalPages: number;
}

export function drugDictPageState<T>(
  data: unknown,
  _requestedPage: unknown,
  rowsPerPage = 10,
): DrugDictPage<T> | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const d = data as Record<string, unknown>;
  if (!Array.isArray(d.rows)) return null;
  for (const row of d.rows) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
  }
  const rows = d.rows as T[];
  const safeInt = (v: unknown, min: number): number | null =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= min ? v : null;
  const size = safeInt(rowsPerPage, 1);
  const total = safeInt(d.total, 0);
  const page = safeInt(d.page, 1);
  const records = safeInt(d.records, 0);
  const totalPages = safeInt(d.totalPages, 1);
  if (size === null || total === null || page === null || records === null || totalPages === null) {
    return null;
  }
  if (records !== total) return null;
  if (totalPages !== Math.max(1, Math.ceil(total / size))) return null;
  if (page > totalPages) return null;
  const expectedRows = total === 0 ? 0 : Math.min(size, total - (page - 1) * size);
  if (rows.length !== expectedRows) return null;
  return { rows, total, page, records, totalPages };
}
