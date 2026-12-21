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
 */
export type ChargeCategoryRow = Record<string, unknown>;

export function parseChargeCategoryRows(data: unknown): ChargeCategoryRow[] {
  if (!Array.isArray(data)) {
    throw new Error('Dữ liệu nhóm thu phí không hợp lệ');
  }
  for (const row of data) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      throw new Error('Dữ liệu nhóm thu phí không hợp lệ');
    }
  }
  return data as ChargeCategoryRow[];
}
