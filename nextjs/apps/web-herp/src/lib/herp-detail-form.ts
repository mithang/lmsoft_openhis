/**
 * dot-1614: form trong panel chi tiết (tab Người liên hệ
 * Supplier/Form gốc) — payload/validate thuần để test/simulation
 * import thật, HerpViews chỉ render + gọi BFF.
 * Gốc SubmitContact gửi đủ mọi ô (kể cả rỗng, để xóa trắng
 * duties/phone/email khi sửa — UpdateContact chỉ copy field
 * khác null) kèm keyWord = Id nhà cung cấp + id khi sửa
 * (#hdId), bọc trong `contact` theo ContactSubmitRequest.
 */
export interface DetailFormField {
  name: string;
  label: string;
  required?: boolean;
  placeholder?: string;
  /** Câu chặn đúng DataValidate/SubmitContact gốc khi ô trống. */
  requiredMessage?: string;
}

export interface DetailFormConfig {
  title: string;
  submitAction: string;
  /** Tên property bọc entity trong payload (ContactSubmit: 'contact'). */
  entityKey: string;
  /** Tên param chứa Id dòng cha (gốc: keyWord = supplier Id). */
  parentParam: string;
  /** Câu chặn gốc khi chưa có dòng cha đã lưu. */
  parentRequiredMessage: string;
  fields: DetailFormField[];
}

/** Trả câu lỗi đầu tiên đúng thứ tự kiểm tra gốc, null = hợp lệ. */
export function validateDetailForm(
  config: DetailFormConfig,
  form: Record<string, string>,
  parentId: string,
): string | null {
  if (!parentId.trim()) return config.parentRequiredMessage;
  for (const f of config.fields) {
    if (f.required && !(form[f.name] ?? '').trim()) {
      return f.requiredMessage ?? `Vui lòng nhập ${f.label}`;
    }
  }
  return null;
}

export function buildDetailFormPayload(
  config: DetailFormConfig,
  form: Record<string, string>,
  parentId: string,
  editingId: string,
): Record<string, unknown> {
  const entity: Record<string, string> = {};
  for (const f of config.fields) entity[f.name] = (form[f.name] ?? '').trim();
  entity[config.parentParam] = parentId.trim();
  // #hdId gốc: rỗng = thêm mới, có Id = sửa (backend rẽ nhánh theo id).
  if (editingId.trim()) entity.id = editingId.trim();
  return { [config.entityKey]: entity };
}
