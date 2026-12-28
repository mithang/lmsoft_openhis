/**
 * dot-2780 (review141 slice5) A021 Combination/CatalogComparison —
 * catalog BHYT fake ZZFAKE + fallback trung thực.
 *
 * Đối chiếu gốc: CatalogComparison.cshtml chỉ lưới GetMldzxxlist
 * sống (type 101 thuốc Tây/thành phẩm, 102 thuốc thang, 201 hạng
 * mục dịch vụ, 301 vật tư; cột name/code/gjybdm/gg/isdz, rowNum
 * 16, keyword lọc code/name/gjybdm/ybdm/py ở
 * SysMedicineDmnService.GetPaginationListMldzxx); panel lưới BHYT
 * + nút Đối mã bị comment; nút Tải lên/Thu hồi POST thẳng dịch vụ
 * YiBao nội bộ CatalogComparison3301/3302 — chưa tích hợp ở VN.
 * Residual ma trận A021: lưới 502 vendor Dzcf thiếu cột zt (seed
 * ZZFAKE139 đã thêm zt cho Dzcf_CFYP_output ở demo, chờ deploy/
 * live-check) + YiBao chưa tích hợp + demo có thể 0 dòng.
 *
 * Quyết định senior tự approve (decisions-vn-group34 mục 7):
 * - Dữ liệu thật tải được (kể cả dòng seed ZZFAKE trong DB) thì
 *   hiện đúng dữ liệu đó, dòng chứa ZZFAKE gắn nhãn giả rõ ràng.
 * - Chỉ khi tải lỗi (502 vendor/API tắt) mới hiện catalog mẫu
 *   ZZFAKE dưới đây để đóng flow so sánh (lọc type/keyword, chọn
 *   dòng, xem trạng thái đối chiếu) — banner nói thẳng đây không
 *   phải danh mục BHYT thật, chờ vendor DDL/production.
 * - Rỗng thật (total=0, không lỗi) giữ rỗng trung thực, KHÔNG
 *   thay fake vào chỗ rỗng thật (tránh trình fake như thật).
 * - Tải lên/Thu hồi YiBao không dựng nút sống giả: disabled kèm
 *   lý do; production VN thay bằng cổng giám định BHYT BHXH.
 */

export const COMBINATION_ZZFAKE_MARKER = 'ZZFAKE';

export const COMBINATION_YIBAO_RESIDUAL =
  'Đồng bộ YiBao (Tải lên/Thu hồi đối chiếu) chưa tích hợp ở Việt Nam; ' +
  'production thay bằng cổng giám định BHYT BHXH. Dòng ZZFAKE chỉ là ' +
  'dữ liệu giả demo chờ vendor DDL/danh mục thật, không dùng để quyết toán.';

export interface CombinationCatalogFakeRow {
  type: '101' | '102' | '201' | '301';
  name: string;
  code: string;
  gjybdm: string;
  gg: string;
  isdz: 'Đã đối chiếu' | 'Chưa đối chiếu';
}

/** Mẫu giả đóng flow so sánh khi API/vendor lỗi — mọi mã/tên đều
 * chứa ZZFAKE theo decisions-vn-group34 mục 7, không trùng mã
 * BHYT quốc gia thật nào (không bịa mã thật). */
export const COMBINATION_CATALOG_FAKE_ROWS: CombinationCatalogFakeRow[] = [
  {
    type: '101',
    name: 'ZZFAKE Thuốc mẫu đối chiếu 2780',
    code: 'ZZFAKE-YP2780',
    gjybdm: 'ZZFAKE-BHYT-YP2780',
    gg: 'ZZFAKE viên mẫu',
    isdz: 'Đã đối chiếu',
  },
  {
    type: '101',
    name: 'ZZFAKE Thuốc mẫu chưa đối chiếu 2780',
    code: 'ZZFAKE-YP2781',
    gjybdm: 'ZZFAKE-BHYT-YP2781',
    gg: 'ZZFAKE ống mẫu',
    isdz: 'Chưa đối chiếu',
  },
  {
    type: '102',
    name: 'ZZFAKE Thuốc thang mẫu 2780',
    code: 'ZZFAKE-TT2780',
    gjybdm: 'ZZFAKE-BHYT-TT2780',
    gg: 'ZZFAKE thang mẫu',
    isdz: 'Chưa đối chiếu',
  },
  {
    type: '201',
    name: 'ZZFAKE Hạng mục dịch vụ mẫu 2780',
    code: 'ZZFAKE-DV2780',
    gjybdm: 'ZZFAKE-BHYT-DV2780',
    gg: 'ZZFAKE lần mẫu',
    isdz: 'Đã đối chiếu',
  },
  {
    type: '301',
    name: 'ZZFAKE Vật tư y tế mẫu 2780',
    code: 'ZZFAKE-VT2780',
    gjybdm: 'ZZFAKE-BHYT-VT2780',
    gg: 'ZZFAKE cái mẫu',
    isdz: 'Chưa đối chiếu',
  },
];

/** Chuẩn hóa tìm kiếm không dấu (gương cột py gốc): "thuoc mau"
 * khớp "Thuốc mẫu", đ/Đ -> d. */
function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

/** Lọc mẫu giả như GetMldzxxlist gốc: đúng type, keyword khớp
 * chuỗi con code/name/gjybdm/gg không dấu (gốc còn ybdm/py;
 * gg là cột hiện trên lưới nên phải tìm được, dot-2786).
 * Type lạ -> rỗng (validator BFF combination-read cũng chặn).
 * Trả bản sao để caller sửa không nhiễm catalog mẫu gốc. */
export function filterCombinationCatalogFakeRows(
  type: string,
  keyword: string,
): CombinationCatalogFakeRow[] {
  const kw = normalizeSearchText(keyword.trim());
  return COMBINATION_CATALOG_FAKE_ROWS.filter(
    (row) =>
      row.type === type &&
      (!kw ||
        [row.code, row.name, row.gjybdm, row.gg].some((field) =>
          normalizeSearchText(field).includes(kw),
        )),
  ).map((row) => ({ ...row }));
}

export type CatalogFallbackMode =
  | 'loading'
  | 'real'
  | 'empty-honest'
  | 'fake-fallback';

/**
 * Chỉ lỗi tải mới fallback fake; rỗng thật không bị thay fake.
 * dot-3075: notice bảng vendor vắng (BFF trả rỗng + ghi chú thay
 * 502) cũng mở mẫu ZZFAKE gắn nhãn giả như lỗi tải — lưới thật
 * rỗng vì thiếu DDL, không phải rỗng thật đã nạp danh mục.
 */
export function catalogFallbackMode(input: {
  loading: boolean;
  error: string;
  total: number | null;
  notice?: string;
}): CatalogFallbackMode {
  if (input.loading) return 'loading';
  if (input.error.trim() || input.notice?.trim()) return 'fake-fallback';
  // dot-2786: total lạ (NaN/âm/thập phân/vô hạn) là chưa biết,
  // không được trình thành rỗng thật hay dữ liệu thật.
  if (
    input.total === null ||
    !Number.isInteger(input.total) ||
    input.total < 0
  ) {
    return 'loading';
  }
  return input.total > 0 ? 'real' : 'empty-honest';
}

/** Dòng API chứa ZZFAKE ở bất kỳ ô chuỗi phẳng nào = dữ liệu giả
 * seed demo, UI phải gắn nhãn; không suy diễn từ object lồng. */
export function combinationRowIsZzfake(
  row: Record<string, unknown>,
): boolean {
  return Object.values(row).some(
    (v) =>
      typeof v === 'string' &&
      v.toUpperCase().includes(COMBINATION_ZZFAKE_MARKER),
  );
}
