/**
 * dot-2148 (verify142): parse `data` của BFF
 * `/api/danh-muc/nhom-thu-phi-manage` — fail-closed, không rỗng giả.
 *
 * Đối chiếu spec trực tiếp:
 * - .NET `BaseDataController.GetChargeCategoryAsync` trả
 *   `BusResult<List<SysChargeCategoryVO>>`: SUCCESS kèm `Data` là
 *   List (rỗng thật khi không khớp keyword); `itemData == null`
 *   là FAIL, không phải SUCCESS-rỗng.
 * - BFF route trả `{ ok: true, data: rows, count: rows.length }`
 *   với `rows` từ `typedRows(ChargeCategorySchema)` trong
 *   `getChargeCategory` — luôn là mảng object.
 *
 * Nên `ok: true` mà `data` không phải mảng, hoặc mảng chứa dòng
 * không phải object (null/chuỗi/số/mảng), là payload hỏng —
 * phải báo lỗi thay vì `setCategories([])`/lọc bỏ dòng làm
 * "Không tìm thấy nhóm thu phí nào" giả hoặc đếm thiếu.
 * `[]` thật (không khớp keyword) giữ nguyên là rỗng.
 *
 * Vòng 49 S4: siết typed schema phía client khớp đúng đầu ra của
 * `ChargeCategorySchema` (manage-api) thay vì `Record<string,
 * unknown>` trần. Trước đây dòng `{}`/field sai kiểu (object,
 * bool, mảng, NaN/Infinity) vẫn qua parser, bị hiển thị thành
 * "—" nhưng vẫn đếm là một nhóm thu phí thật; trùng `dlCode`
 * (mã dùng làm khóa chọn + lọc hạng mục theo `sfdlCode`) hoặc
 * trùng `dlId` (khóa chính identity của SysChargeCategoryVO)
 * làm danh tính dòng mơ hồ. Nay mọi lệch spec trên đều ném lỗi
 * fail-closed; field lạ do `.passthrough()` phía máy chủ vẫn
 * giữ nguyên, field đã khai thiếu/null vẫn hợp lệ như hợp đồng
 * nullable/optional hiện tại, `[]` thật giữ nguyên.
 */
export interface ChargeCategoryRow {
  dlId?: number | null;
  dlCode?: string | null;
  dlmc?: string | null;
  ParentId?: string | null;
  mzzybz?: string | null;
  py?: string | null;
  px?: number | null;
  dllb?: number | null;
  fjCode?: string | null;
  fjmc?: string | null;
  mzprintbillcode?: string | null;
  mzprintreportcode?: string | null;
  reportdlcode?: string | null;
  sn?: number | null;
  OrganizeId?: string | null;
  // Field chưa khai do ChargeCategorySchema `.passthrough()` giữ lại.
  [key: string]: unknown;
}

// Khớp transform phía máy chủ: nullableStr chỉ xuất chuỗi/null/
// thiếu (số hữu hạn ở upstream đã thành chuỗi), nullableNum chỉ
// xuất số hữu hạn/null/thiếu. Giá trị khác ở phía client là lệch
// hợp đồng BFF, không phải dữ liệu thật cần hiển thị "—".
const STRING_FIELDS = [
  'dlCode',
  'dlmc',
  'ParentId',
  'mzzybz',
  'py',
  'fjCode',
  'fjmc',
  'mzprintbillcode',
  'mzprintreportcode',
  'reportdlcode',
  'OrganizeId',
] as const;
const NUMBER_FIELDS = ['dlId', 'px', 'dllb', 'sn'] as const;

function invalid(): never {
  throw new Error('Dữ liệu nhóm thu phí không hợp lệ');
}

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const proto: unknown = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

export function parseChargeCategoryRows(data: unknown): ChargeCategoryRow[] {
  if (!Array.isArray(data)) invalid();
  // Mảng thưa có lỗ hoặc mảng gắn thêm thuộc tính riêng không
  // phải JSON List của BFF — đếm/hiển thị sẽ thiếu hoặc thừa
  // dòng giả. Object.keys chỉ gồm chỉ số có mặt + khóa riêng.
  if (Object.keys(data).length !== data.length) invalid();

  const seenDlCodes = new Set<string>();
  const seenDlIds = new Set<number>();
  for (let i = 0; i < data.length; i += 1) {
    const row: unknown = data[i];
    // Dòng phải là bản ghi thuần (JSON object): Date/class
    // instance/object thừa kế field từ prototype tùy biến đều
    // không phải dòng SysChargeCategoryVO đã qua BFF.
    if (!isPlainRecord(row)) invalid();

    for (const field of STRING_FIELDS) {
      if (!Object.prototype.hasOwnProperty.call(row, field)) continue;
      const v = row[field];
      if (v !== null && v !== undefined && typeof v !== 'string') invalid();
    }
    for (const field of NUMBER_FIELDS) {
      if (!Object.prototype.hasOwnProperty.call(row, field)) continue;
      const v = row[field];
      if (
        v !== null &&
        v !== undefined &&
        (typeof v !== 'number' || !Number.isFinite(v))
      ) {
        invalid();
      }
    }

    const dlCode = typeof row.dlCode === 'string' ? row.dlCode.trim() : '';
    if (dlCode !== '') {
      // Mã danh tính dạng chữ 'Infinity'/'NaN' là dấu vết số
      // không hữu hạn bị chuỗi hóa, không phải mã nhóm thật
      // (cùng quy ước pickId ở orgs.ts) — không dùng làm khóa
      // lọc hạng mục.
      if (/^[+-]?(Infinity|NaN)$/.test(dlCode)) invalid();
      if (seenDlCodes.has(dlCode)) invalid();
      seenDlCodes.add(dlCode);
    }
    if (typeof row.dlId === 'number') {
      if (seenDlIds.has(row.dlId)) invalid();
      seenDlIds.add(row.dlId);
    }
  }
  return data as ChargeCategoryRow[];
}
