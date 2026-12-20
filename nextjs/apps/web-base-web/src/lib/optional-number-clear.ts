/**
 * dot-1644 — xóa thật field number tùy chọn (mirror dot-1571 text /
 * dot-1496 ParentId): vòng lặp submit của BaseCrudClient bỏ field
 * rỗng, mà backend Ent overlay giữ giá trị cũ khi field vắng mặt, nên
 * xóa px/sn/cxjje… khi sửa trước đây không có tác dụng, trong khi form
 * gốc post rỗng và ghi đè. Hai nhóm theo type đích thật:
 *
 * - NULL: prop nullable (px/cxjje/dwjls/duration/mrjl/kcyjz/dcxl/mbxl
 *   đều int?/decimal? ở entity/VO submit) — sửa + cũ có thật + xóa
 *   rỗng → gửi null tường minh (BFF sanitize giữ null hẹp các field
 *   này trong entity). Tạo mới rỗng vắng mặt = null mặc định như gốc.
 * - ZERO: sn (JS form ChargeCategory gốc: rỗng → postData.sn = 0),
 *   zfbl (decimal non-nullable SysChargeItem/SysMedicine entity+VO),
 *   pfj (decimal non-nullable SysMedicineVO) — rỗng gửi 0 tường minh
 *   cả tạo mới lẫn sửa như gốc post rỗng bind về 0; gửi null vào prop
 *   decimal non-nullable sẽ vỡ Newtonsoft ở Ent.
 *
 * Chỉ field number tùy chọn khai trong hai tập trên, không
 * submitAs/createOnly. Required (đã chặn rỗng ở validate), field số
 * ngoài tập, text/select/checkbox giữ nguyên payload cũ.
 */
export interface OptionalNumberField {
  name: string;
  type?: string;
  required?: boolean;
  createOnly?: boolean;
  submitAs?: string;
}

const NULL_CLEAR_FIELDS = new Set([
  'px', 'cxjje', 'dwjls', 'duration', 'mrjl', 'kcyjz', 'dcxl', 'mbxl',
]);
const ZERO_CLEAR_FIELDS = new Set(['sn', 'zfbl', 'pfj']);

/** Giá trị gửi tường minh khi field number tùy chọn để rỗng, hoặc undefined giữ payload cũ. */
export function optionalNumberClearValue(
  editingId: string,
  field: OptionalNumberField,
  initial: string | undefined,
  current: string | undefined,
): null | 0 | undefined {
  if (field.type !== 'number' || field.required || field.createOnly || field.submitAs) {
    return undefined;
  }
  if ((current ?? '').trim() !== '') return undefined;
  if (ZERO_CLEAR_FIELDS.has(field.name)) return 0;
  if (NULL_CLEAR_FIELDS.has(field.name) && editingId && (initial ?? '').trim() !== '') {
    return null;
  }
  return undefined;
}
