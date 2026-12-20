/**
 * dot-1571 — xóa thật field text tùy chọn khi sửa (mirror dot-1496
 * ParentId / dot-1533 zxks / dot-1543 sqlx / dot-1552 zdlx, nhưng cho
 * text tự do): vòng lặp submit của BaseCrudClient bỏ field rỗng, mà
 * backend Ent overlay giữ giá trị cũ khi field vắng mặt, nên xóa
 * WeChat/Fax/Description (Organize), ShortName/Email, Memo, wb,
 * icd10/icd10fjm… khi sửa trước đây không có tác dụng, trong khi form
 * gốc post '' và ghi đè thành rỗng. Gửi '' tường minh đúng form gốc;
 * sanitize BFF giữ '' cho các field này (chỉ bỏ ngày rỗng đuôi
 * sj/rq/time/date — field date không vào đây).
 *
 * Chỉ áp field text/textarea/email tùy chọn, không submitAs/createOnly,
 * không phải zt (checkbox 1/0), khi sửa và giá trị cũ có thật. Tạo mới,
 * cũ đã rỗng, required (đã chặn rỗng ở validate), select/number/date/
 * password/checkbox giữ nguyên payload cũ — '' không bao giờ gửi vào
 * prop số/ngày của backend.
 */
export interface OptionalTextField {
  name: string;
  type?: string;
  required?: boolean;
  createOnly?: boolean;
  submitAs?: string;
}

export function isOptionalTextCleared(
  editingId: string,
  field: OptionalTextField,
  initial: string | undefined,
  current: string | undefined,
): boolean {
  if (!editingId || field.required || field.createOnly || field.submitAs) return false;
  if (field.name === 'zt') return false;
  if (field.type && !['text', 'textarea', 'email'].includes(field.type)) return false;
  return (initial ?? '').trim() !== '' && (current ?? '').trim() === '';
}
