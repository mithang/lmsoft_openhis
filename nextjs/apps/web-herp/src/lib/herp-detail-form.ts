/**
 * dot-1614: form trong panel chi tiết (tab Người liên hệ
 * Supplier/Form gốc) — payload/validate thuần để test/simulation
 * import thật, HerpViews chỉ render + gọi BFF.
 * Gốc SubmitContact gửi đủ mọi ô (kể cả rỗng, để xóa trắng
 * duties/phone/email khi sửa — UpdateContact chỉ copy field
 * khác null) kèm keyWord = Id nhà cung cấp + id khi sửa
 * (#hdId), bọc trong `contact` theo ContactSubmitRequest.
 * dot-1620: tab Đơn vị khả dụng Product/Form gốc dùng chung —
 * unitId select GetProductUnitSelectJson (Id/name) + zhyz int,
 * unitName lấy từ option:selected text gốc, bọc `rel` theo
 * ProductUnitSubmitRequest (ProductUnitRelVo).
 */
import { herpNumberFieldErrorKind } from './herp-actions';

export interface DetailFormField {
  name: string;
  label: string;
  required?: boolean;
  placeholder?: string;
  /** Câu chặn đúng DataValidate/SubmitContact gốc khi ô trống. */
  requiredMessage?: string;
  /** dot-1620 opt-in: mặc định text (liên hệ); select/number cho
   * tab Đơn vị khả dụng (unitId select, zhyz int gốc); date cho
   * ô ngày chi tiết (prefill cắt datetime API dot-1769). */
  type?: 'text' | 'number' | 'select' | 'date';
  optionsAction?: string;
  optionsValueKey?: string;
  optionsTextKey?: string;
  optionsEmptyLabel?: string;
  /** Tên đi kèm mã gửi kèm payload (unitName từ option:selected
   * text gốc); rỗng thì bỏ field để backend tự lấy tên theo mã
   * (SubmitRelProductUnit: unitName ?? unit.name — gửi '' sẽ
   * lưu tên rỗng). derivedRowField: trường tên trên dòng lưới
   * khi sửa nạp ô (rel entity: unit). */
  derivedTextField?: string;
  derivedRowField?: string;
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
  /** Nhãn nút xóa trắng ô (btn_clean gốc: Supplier 'Xóa trắng',
   * Product 'Xóa'); thiếu = 'Xóa trắng'. */
  cleanLabel?: string;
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
    const v = (form[f.name] ?? '').trim();
    if (f.required && !v) {
      return f.requiredMessage ?? `Vui lòng nhập ${f.label}`;
    }
    // zhyz gốc là int (ProductUnitRelVo): chặn thập phân/chữ
    // trước khi gửi, tránh lỗi bind JSON phía API.
    // dot-2098: echo "0x10"->16/vượt int32 cũng qua isInteger
    // trần thành hệ số giả/bind tràn; guard cũ không cấm âm nên
    // allowNegative giữ nguyên contract, câu lỗi giữ nguyên văn.
    if (f.type === 'number' && v && herpNumberFieldErrorKind(true, v, true)) {
      return `${f.label} phải là số nguyên`;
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
  const entity: Record<string, unknown> = {};
  for (const f of config.fields) {
    const v = (form[f.name] ?? '').trim();
    // zhyz int gốc: gửi số, gửi chuỗi API bind int sẽ lỗi.
    entity[f.name] = f.type === 'number' && v ? Number(v) : v;
    if (f.derivedTextField) {
      const derived = (form[f.derivedTextField] ?? '').trim();
      if (derived) entity[f.derivedTextField] = derived;
    }
  }
  entity[config.parentParam] = parentId.trim();
  // #hdId gốc: rỗng = thêm mới, có Id = sửa (backend rẽ nhánh theo id).
  if (editingId.trim()) entity.id = editingId.trim();
  return { [config.entityKey]: entity };
}
