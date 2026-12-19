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
