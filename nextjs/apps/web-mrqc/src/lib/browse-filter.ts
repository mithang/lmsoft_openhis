/**
 * Lọc client-side cho bảng chỉ-đọc ManageBrowse (dot-83) — hàm thuần, test được.
 * Lọc trên dữ liệu ĐÃ tải từ BFF (không gọi lại server): tìm kiếm chuỗi con
 * không phân biệt hoa/thường/dấu trên các field chỉ định + lọc đúng bằng trên
 * 1 field (vd Bllx). Không bịa dữ liệu, không đổi giá trị gốc.
 */

export type BrowseRow = Record<string, unknown>;

export interface BrowseFilterOptions {
  /** Chuỗi tìm kiếm (rỗng = không lọc). */
  query?: string;
  /** Field tìm chuỗi con trong đó (vd ['Mbmc', 'Mbbm']). */
  searchFields?: string[];
  /** Field lọc đúng bằng (vd 'Bllx'). */
  filterField?: string;
  /** Giá trị lọc đúng bằng (rỗng = tất cả). */
  filterValue?: string;
}

function asText(v: unknown): string {
  // dot-2070: chỉ chuỗi thật + số hữu hạn mới tìm/lọc được — mảng
  // ['abc']/bool true/Infinity/object-toString trước đây qua String(v)
  // khớp giả ('object' khớp mọi dòng lồng, option 'true' sinh từ rác).
  // Chuỗi thật 'Infinity' giữ nguyên văn như dot-2069.
  return typeof v === 'string' ? v : typeof v === 'number' && Number.isFinite(v) ? String(v) : '';
}

/**
 * Chuẩn hóa chuỗi tìm kiếm client-side: bỏ dấu tiếng Việt + hoa/thường
 * (dot-1629 — trước đây chỉ lowerCase nên gõ "Nhập viện" không khớp dữ
 * liệu gốc không dấu "Nhap vien" dù đầu file ghi không phân biệt dấu).
 * đ/Đ không tách được bằng NFD nên map riêng về d.
 */
export function normalizeSearchText(v: unknown): string {
  return asText(v)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

/** Lọc đúng bằng trên 1 field + tìm chuỗi con trên các field tìm kiếm. */
export function filterRows(rows: BrowseRow[], opts: BrowseFilterOptions): BrowseRow[] {
  const query = normalizeSearchText(opts.query ?? '').trim();
  const filterValue = (opts.filterValue ?? '').trim();
  const searchFields = opts.searchFields ?? [];
  return rows.filter((row) => {
    if (opts.filterField && filterValue !== '') {
      // dot-1871: distinctFilterOptions trim giá trị option, nên so khớp cũng
      // phải trim giá trị dòng — cột char đệm ('1   ') trước đây chọn option
      // '1' ra 0 dòng dù option suy ra từ chính các dòng đó.
      if (asText(row[opts.filterField]).trim() !== filterValue) return false;
    }
    if (query !== '' && searchFields.length > 0) {
      const hit = searchFields.some((f) => normalizeSearchText(row[f]).includes(query));
      if (!hit) return false;
    }
    return true;
  });
}

export interface FilterOption {
  value: string;
  label: string;
}

/**
 * Suy options lọc từ dữ liệu đã tải: mỗi giá trị distinct của `field` thành 1
 * option; nhãn lấy từ `labelField` của dòng đầu tiên mang giá trị đó (vd
 * Bllx='1' → nhãn 'Vao/ra vien Ghi chep' từ Bllxmc của mẫu). Giữ thứ tự xuất
 * hiện lần đầu — không sắp xếp lại dữ liệu gốc.
 */
export function distinctFilterOptions(
  rows: BrowseRow[],
  field: string,
  labelField?: string,
): FilterOption[] {
  const seen = new Map<string, string>();
  for (const row of rows) {
    const value = asText(row[field]).trim();
    if (value === '' || seen.has(value)) continue;
    const label = labelField ? asText(row[labelField]).trim() : '';
    seen.set(value, label !== '' ? label : value);
  }
  return [...seen.entries()].map(([value, label]) => ({ value, label }));
}
