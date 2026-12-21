import type { DrugFormulationUsage, DrugUsage } from '@his-next/shared-types';
import {
  normalizeNumericCode,
  parseDecimalNumber,
  searchText,
} from './text-normalize';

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

/**
 * Chuẩn hoá mã yplx (dot-1548): dot-1535 đã trim ở tầng nhãn nên dòng
 * yplx ' 2 ' hiện "Thuốc đông y", nhưng lọc/đếm/chủ đạo còn so khớp
 * nguyên văn nên cùng dòng đó bị loại khỏi lọc đông y và card đếm
 * trang chủ, ' 2 '/'2' chia phiếu chủ đạo, yplx chỉ-khoảng-trắng
 * thành giá trị/chủ đạo '   '. Mọi so khớp yplx dùng chung hàm này;
 * payload gốc không đổi.
 */
export function normalizeYplxCode(yplx: unknown): string {
  // dot-1662: yplx số từ backend đổi kiểu từng vỡ .trim() cả lọc/
  // đếm trang chủ; boolean/object không phải mã loại thuốc.
  return typeof yplx === 'string' ||
    (typeof yplx === 'number' && Number.isFinite(yplx))
    ? String(yplx).trim()
    : '';
}

/** Parse tham số lọc yplx (?yplx=): đệm khoảng trắng vẫn nhận, lạ/trống = không lọc. */
export function parseYplxFilter(raw: string | null | undefined): YplxFilter {
  // dot-1743: yplx là mã enum nguyên — '01'/'+1'/'1.0' = 1 như Sex DRG.
  const code = normalizeNumericCode(raw);
  return code === '1' || code === '2' ? code : '';
}

/** "1" thuốc tây, "2" thuốc đông y, còn lại chưa rõ loại — không bịa nhãn khác. */
export function yplxLabel(yplx: string | null | undefined): string {
  const code = normalizeNumericCode(yplx);
  if (code === '1') return 'Thuốc tây';
  if (code === '2') return 'Thuốc đông y';
  return 'Chưa rõ loại';
}

/** Tách chuỗi yfCode nhiều mã ("5,402,601") thành ["5","402","601"].
 * dot-1652: mã trùng trong chuỗi ('5,5,402') là một cách dùng —
 * trước đây usageCount đếm 2 lần và phiếu chủ đạo yplx bị nhân đôi
 * phiếu của mã trùng. Giữ thứ tự xuất hiện đầu tiên. */
export function splitYfCodes(raw: unknown): string[] {
  const text =
    typeof raw === 'string' ||
    (typeof raw === 'number' && Number.isFinite(raw))
      ? String(raw)
      : '';
  return [
    ...new Set(
      text
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s !== ''),
    ),
  ];
}

/** Lọc cách dùng thuốc: chuỗi con không phân biệt hoa/thường trên yfmc/yfCode/py + lọc yplx. */
export function filterDrugUsage(rows: DrugUsage[], q: string, yplx: YplxFilter): DrugUsage[] {
  // dot-1607: gộp khoảng trắng liên tiếp hai phía như filterByKeyword.
  const needle = searchText(q);
  return rows.filter((r) => {
    if (yplx !== '' && normalizeNumericCode(r.yplx) !== yplx) return false;
    if (needle === '') return true;
    // dot-1652: khớp từng field — nối chuỗi từng khớp giả qua ranh
    // giới field (yfmc 'abc' + yfCode '123' khớp từ khóa 'c 1').
    return [r.yfmc, r.yfCode, r.py].some((v) => searchText(v).includes(needle));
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
  usages: Partial<DrugUsage>[],
): JoinedFormulation[] {
  const byCode = new Map<string, Partial<DrugUsage> | null>();
  // Mã trong chuỗi yfCode đã trim ở splitYfCodes; khóa phía usage cũng
  // trim hai phía (dot-1548) kẻo yfCode đệm ' 1 ' không join được tên.
  // dot-1662: trùng yfCode khác tên/yplx từng lấy bản cuối theo thứ
  // tự danh sách (đảo thứ tự là đổi tên/loại chủ đạo); trùng khác
  // nhau là mơ hồ -> không join, giống hệt nhau vẫn dùng như một.
  for (const u of usages) {
    if (!u || typeof u !== 'object') continue;
    const code = normalizeYplxCode(u.yfCode);
    if (code === '') continue;
    const prev = byCode.get(code);
    if (prev === undefined) {
      byCode.set(code, u);
    } else if (
      prev !== null &&
      (normalizeYplxCode(prev.yfmc) !== normalizeYplxCode(u.yfmc) ||
        // dot-1743: yplx '01' vs '1' là cùng loại, không phải trùng mâu thuẫn.
        normalizeNumericCode(prev.yplx) !== normalizeNumericCode(u.yplx))
    ) {
      byCode.set(code, null);
    }
  }
  return formulations
    .filter((f) => f !== null && typeof f === 'object')
    .map((f) => {
    const codes = splitYfCodes(f.yfCode);
    const matched = codes.map((c) => byCode.get(c) ?? null);
    const present = matched.filter((m): m is Partial<DrugUsage> => m !== null);
    const counts = new Map<string, number>();
    for (const m of present) {
      // dot-1743: '01'/'1' cùng một phiếu chủ đạo, không chia phiếu.
      const v = normalizeNumericCode(m.yplx);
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
      // dot-1578: mã dạng bào chế đệm/trắng hiển thị đã trim; tên cách
      // dùng chỉ-khoảng-trắng coi như chưa khớp (null) để UI lùi mã —
      // trước đây '' không phải null nên join tên ra đoạn trống ', ,'.
      jxCode: normalizeYplxCode(f.jxCode),
      yfCode: typeof f.yfCode === 'string' ? f.yfCode : normalizeYplxCode(f.yfCode),
      yfCodes: codes,
      yfNames: matched.map((m) => {
        const name = normalizeYplxCode(m?.yfmc);
        return name === '' ? null : name;
      }),
      yplxValues: [...new Set(present.map((m) => normalizeNumericCode(m.yplx)).filter((v) => v !== ''))],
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
  const needle = searchText(q);
  return rows.filter((r) => {
    if (yplx !== '' && normalizeNumericCode(r.yplxDominant) !== yplx) return false;
    if (needle === '') return true;
    // dot-1652: khớp từng field/mã/tên như filterDrugUsage — nối
    // chuỗi khớp giả qua ranh giới jxCode/yfCode/tên cách dùng.
    return [r.jxCode, ...r.yfCodes, ...r.yfNames].some((v) =>
      searchText(v).includes(needle),
    );
  });
}

/**
 * Mã cách dùng/dạng bào chế ở biên client (dot-1806): rows BFF qua
 * JSON cast + objectRows chỉ bảo đảm là object, nên yfCode/jxCode
 * số/object/thiếu từng làm `r.yfCode.trim()` vỡ cả bảng từ điển
 * (khóa dòng + nút Chép mã) vì 1 dòng lệch kiểu, như nullableStr
 * phía BFF dot-1775. Chỉ chuỗi/số hữu hạn mới là mã (trim), sai
 * kiểu thành '' để nút chép disabled tường minh.
 */
export function drugUsageCode(v: unknown): string {
  return normalizeYplxCode(v);
}

/** Khóa dòng cách dùng duy nhất theo trang (dot-1806): trùng yfCode
 * từng trùng khóa React như CatalogClient dot-1795; mã thiếu/sai
 * kiểu lùi 'row', hậu tố vị trí luôn có như bảng dạng bào chế. */
export function drugUsageRowKey(
  row: { yfCode?: unknown } | null | undefined,
  index: number,
): string {
  return `${drugUsageCode(row?.yfCode) || 'row'}-${index}`;
}

/**
 * Tên cách dùng đã join hiển thị (dot-1806): yfNames/yfCodes từ
 * JSON cast không phải mảng, hoặc phần tử số/object/null, từng làm
 * `r.yfNames.map((n) => (n ?? '').trim())` vỡ cả bảng dạng bào
 * chế. Tên trống/sai kiểu lùi mã cùng vị trí, cả hai thiếu -> '—'
 * như cũ; không còn mảng nào dùng được -> '—'.
 */
export function joinedUsageNames(row: unknown): string {
  const r =
    row !== null && typeof row === 'object'
      ? (row as { yfNames?: unknown; yfCodes?: unknown })
      : {};
  const names = Array.isArray(r.yfNames) ? r.yfNames : [];
  const codes = Array.isArray(r.yfCodes) ? r.yfCodes : [];
  // dot-1964: yfNames ngắn hơn/rỗng trong khi yfCodes còn mã từng
  // mất mã ở vị trí sau (map theo names) hoặc hiện '—' dù có mã;
  // duyệt tới độ dài lớn hơn, tên thiếu lùi mã cùng vị trí như cũ.
  const parts = Array.from(
    { length: Math.max(names.length, codes.length) },
    (_, i) => drugUsageCode(names[i]) || drugUsageCode(codes[i]) || '—',
  );
  return parts.join(', ') || '—';
}

/** Tham số phân trang query (dot-1607): đệm/trắng/thập phân/NaN/
 * Infinity/âm -> số nguyên >=1 (trần tùy chọn); trước đây Number(...)
 * giữ 2.5/Infinity nên slice lệch và hiện 'Trang 2.5/Infinity'. */
export function parsePaginationParam(
  raw: string | null | undefined,
  fallback: number,
  max?: number,
): number {
  // dot-1662: page '0x2'/'1e2' từng thành trang 2/100; chỉ số
  // thập phân nguyên văn mới là tham số phân trang.
  // dot-1767: page '+2'/'2.' từng lùi fallback dù là số trang thật
  // như BFF parseDecimalIntParam dot-1756; hex/khoa học vẫn chặn.
  const n = parseDecimalNumber(raw) ?? NaN;
  const v = Number.isFinite(n) && n >= 1 ? Math.trunc(n) : fallback;
  return max !== undefined ? Math.min(v, max) : v;
}

/** Phân trang phía BFF (API gốc không phân trang) — giống mẫu /api/drug-usage. */
export function paginate<T>(rows: T[], page: number, rowsPerPage: number): { pageRows: T[]; total: number; page: number; totalPages: number } {
  // dot-1607: rowsPerPage/page thập phân/NaN/Infinity/<=0 chuẩn hoá
  // số nguyên như parsePaginationParam trước khi chia/slice.
  const safeRows = Number.isFinite(rowsPerPage) ? Math.max(1, Math.trunc(rowsPerPage)) : 1;
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / safeRows));
  const safePage = Math.min(
    Math.max(1, Number.isFinite(page) ? Math.trunc(page) : 1),
    totalPages,
  );
  return {
    pageRows: rows.slice((safePage - 1) * safeRows, safePage * safeRows),
    total,
    page: safePage,
    totalPages,
  };
}

/**
 * dot-2185 partial-fix138 (verify178): kiểm payload BFF phía client
 * cho cả hai bảng DrugUsageDictionary, fail-closed.
 *
 * Spec chứng minh trực tiếp trong web-cis:
 * - GET /api/drug-usage và /api/drug-formulations đều trả
 *   `{ ok: true, pagedByBff: true, data: { rows, total, page,
 *   records: total, totalPages } }` (lỗi: `{ ok: false, error }`);
 *   rows param qua parsePaginationParam(..., 10, 50) nên 1..50.
 * - paginate() ở trên: `total = filtered.length`,
 *   `totalPages = max(1, ceil(total/rowsPerPage))`,
 *   `page = clamp(requested, 1, totalPages)` (trang vượt cuối kẹp về
 *   trang cuối, KHÔNG trả rỗng), rows = slice của trang đã kẹp —
 *   nên rows.length bị xác định duy nhất bởi (total, page,
 *   rowsPerPage); rỗng thật total=0/records=0/page=1/totalPages=1/
 *   rows=[] hợp lệ.
 * - Dòng usage qua DrugUsageSchema (object) + stripCisSensitive,
 *   dòng formulation là JoinedFormulation do BFF dựng (object) —
 *   mỗi dòng BFF trả là object, không phải null/vô hướng/mảng lồng.
 *   Upstream .NET HIS.BaseAPI SystemController GetMediUsageList trả
 *   BusResult<List<DrugUsageEntity>>, GetDrugFormulationUsageList
 *   BusResult<List<DrugFormulationUsageVO>>.
 *
 * Trước đây component lọc lặng dòng không phải object bằng
 * objectRows rồi safeCount(total, rows.length) lùi/nâng total hỏng
 * hoặc nhỏ hơn số dòng — payload lệch spec thành tổng giả, dòng
 * mất im lặng, rỗng giả khi total>0 mà rows=[]. Nay lệch bất kỳ
 * invariant nào -> null để component báo lỗi tường minh, không sửa
 * số. Field trong dòng giữ nguyên cơ chế chuẩn hoá hiển thị cũ
 * (drugUsageCode/normalizeYplxCode/joinedUsageNames).
 */
export interface DrugDictPage<T> {
  rows: T[];
  total: number;
  page: number;
  records: number;
  totalPages: number;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function isCount(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
}

export function drugDictPageState<T>(
  json: unknown,
  requestedPage: number,
  rowsPerPage: number,
): DrugDictPage<T> | null {
  if (!isCount(requestedPage) || requestedPage < 1) return null;
  if (!isCount(rowsPerPage) || rowsPerPage < 1 || rowsPerPage > 50) return null;
  if (!isRecord(json) || json.ok !== true || json.pagedByBff !== true) return null;
  const data = json.data;
  if (!isRecord(data)) return null;
  const { rows, total, page, records, totalPages } = data;
  if (!Array.isArray(rows)) return null;
  if (!isCount(total) || !isCount(page) || !isCount(records) || !isCount(totalPages)) {
    return null;
  }
  if (records !== total) return null;
  if (totalPages !== Math.max(1, Math.ceil(total / rowsPerPage))) return null;
  // paginate kẹp trang vượt cuối về trang cuối.
  if (page !== Math.min(requestedPage, totalPages)) return null;
  const expected =
    total === 0
      ? 0
      : page < totalPages
        ? rowsPerPage
        : total - (totalPages - 1) * rowsPerPage;
  if (rows.length !== expected) return null;
  for (const row of rows) {
    if (!isRecord(row)) return null;
  }
  return { rows: rows as T[], total, page, records, totalPages };
}
