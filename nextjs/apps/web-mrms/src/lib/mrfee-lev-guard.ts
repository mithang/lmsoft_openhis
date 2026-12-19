/**
 * dot-1484: guard MrFee code1 trống + code2 có (residual dot-1404).
 *
 * Đối chiếu gốc .NET:
 * - MrFee/Form.cshtml:14 code1 onchange="FeeOneChanged()", :100-108
 *   FeeOneChanged nạp lại dropdown code2 theo parentCode=code1 đã chọn.
 *   Xóa code1 thì code2 được nạp lại theo parent rỗng — giao diện gốc
 *   không tạo được tổ hợp code1 trống + code2 có giá trị.
 * - MrFeeRepo.SubmitForm (sửa :99-103, thêm :162-166): chỉ xét
 *   code1 == null thì Lev=1, ParentCode=null, không đọc code2. Backend
 *   hạ cấp im lặng và bỏ qua code2 nếu tổ hợp trên lọt qua.
 *
 * Form Next.js là ô nhập tự do (không cascade) nên tổ hợp trên gõ được:
 * user nhập code2 với ý định nhóm cha cấp 2 nhưng bản ghi thành cấp 1
 * và mã cấp 2 bị bỏ qua không báo. Guard chặn tổ hợp không hợp lệ này
 * trước khi gửi (khôi phục invariant cascade của gốc), yêu cầu nhập
 * code1 hoặc xóa code2. Tổ hợp hợp lệ (cả hai trống = cấp 1 chủ đích,
 * có code1, có cả hai) không đổi payload/hành vi; cảnh báo sửa + cả
 * hai trống của dot-1404 giữ nguyên.
 */
export const MRFEE_CODE2_WITHOUT_CODE1_MESSAGE =
  'Nhóm thu phí cấp 2 chỉ dùng khi đã nhập Nhóm thu phí cấp 1: để trống cấp 1 thì loại phí sẽ thành nhóm cấp 1 và mã cấp 2 bị bỏ qua. Vui lòng nhập Nhóm thu phí cấp 1 hoặc xóa Nhóm thu phí cấp 2.';

/** true khi code2 có giá trị nhưng code1 trống (kể cả toàn khoảng trắng). */
export function mrfeeCode2WithoutCode1(values: Record<string, string>): boolean {
  return !(values.code1 ?? '').trim() && !!(values.code2 ?? '').trim();
}

/**
 * dot-1509: cảnh báo hạ Lev3 -> Lev2 khi sửa mà xóa code2 (residual
 * dot-1484). Đối chiếu gốc .NET:
 * - MrFee/Index.cshtml:112-114 btn_edit: dòng có id3 thì keyValue=id3,
 *   index=3 (bản ghi sửa là nút cấp 3); MrFee/Form.cshtml:62-65
 *   initForm nạp sẵn code1+code2 cho bản ghi cấp 3 đó.
 * - Form.cshtml:22-24 dropdown code2 có option trống "==Vui lòng
 *   chọn==" và AcceptClick :110-122 không chặn/cảnh báo khi xóa code2
 *   mà giữ code1: UI gốc CHO PHÉP hạ cấp, im lặng.
 * - MrFeeRepo.SubmitForm sửa :104-108: code1 có + code2 null thì
 *   Lev=2, ParentCode=code1; :124-148 đổi cấp/parent thì tính lại
 *   px/Code. Hạ cấp có thể là chủ đích nên Next.js chỉ cảnh báo tường
 *   minh trong confirm (không chặn cứng, không đổi payload), để user
 *   điền lại code2 nếu muốn giữ cấp 3.
 *
 * Tín hiệu bản ghi cũ cấp 3: chỉ khi user chọn dòng ở lưới loại phí —
 * Id điền sẵn lấy từ id3 (đúng btn_edit gốc) và dòng có code2 cũ.
 * Form Next.js không nạp sẵn code1/code2 như gốc nên thiếu cảnh báo
 * này user dễ hạ cấp ngoài ý muốn. Giới hạn: gõ tay keyValue mà không
 * chọn dòng thì không có tín hiệu cấp cũ, không đoán (note trên trang
 * yêu cầu chọn dòng trước khi sửa); sửa keyValue khác Id đã chọn cũng
 * tắt cảnh báo vì không còn chắc bản ghi cũ.
 */
export interface MrfeeOldLev3 {
  keyValue: string;
  oldCode2: string;
}

/**
 * Rút tín hiệu cấp 3 cũ từ detail prefill của lưới: chỉ chắc chắn khi
 * context.id3 trùng đúng Id đã điền (Id lấy từ id3, không phải id2/id1)
 * và context.code2 (mã nhóm cấp 2 cũ của dòng) không trống. Mọi trường
 * hợp còn lại trả null — không suy đoán cấp của bản ghi.
 */
export function mrfeeOldLev3Signal(detail: unknown, prefillId: string): MrfeeOldLev3 | null {
  if (!detail || typeof detail !== 'object') return null;
  const context = (detail as { context?: unknown }).context;
  if (!context || typeof context !== 'object') return null;
  const c = context as Record<string, unknown>;
  const id3 = typeof c.id3 === 'string' ? c.id3.trim() : '';
  const oldCode2 = typeof c.code2 === 'string' ? c.code2.trim() : '';
  if (!id3 || id3 !== prefillId.trim() || !oldCode2) return null;
  return { keyValue: id3, oldCode2 };
}

/**
 * true khi đang sửa đúng bản ghi cấp 3 đã chọn (keyValue trùng tín
 * hiệu cũ), code1 có nhưng code2 mới trống: backend sẽ hạ Lev3 -> Lev2.
 * Cả hai trống thuộc cảnh báo dot-1404 (hạ Lev1), code1 trống + code2
 * có thuộc guard chặn dot-1484 — hai tổ hợp đó không tính ở đây.
 */
export function mrfeeLev3Demotion(
  values: Record<string, string>,
  old: MrfeeOldLev3 | null,
): boolean {
  if (!old) return false;
  return (values.keyValue ?? '').trim() === old.keyValue
    && !!(values.code1 ?? '').trim()
    && !(values.code2 ?? '').trim();
}

export function mrfeeLev3DemotionMessage(oldCode2: string): string {
  return `Bản ghi đang sửa là loại phí cấp 3 (Nhóm thu phí cấp 2 cũ: ${oldCode2}) nhưng Nhóm thu phí cấp 2 đang trống: loại phí sẽ hạ xuống cấp 2, lấy Nhóm thu phí cấp 1 đã nhập làm nhóm cha và được tính lại mã. Điền lại Nhóm thu phí cấp 2 nếu muốn giữ cấp 3.`;
}
