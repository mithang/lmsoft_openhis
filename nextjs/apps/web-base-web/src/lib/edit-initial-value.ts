/**
 * dot-1762: giá trị nạp form khi SỬA — `defaultValue` là mặc định
 * thêm mới (BaseField: "Giá trị mặc định khi thêm mới", mirror HTML
 * gốc: SysChargeItem jjcl DropDownList preselect Amount=2, dwjls
 * value="1", ssbz/sfbz checkbox checked; SysDiagnosis mxb checked),
 * không phải mặc định khi sửa. Form gốc nạp sửa bằng
 * formSerialize(data): checkbox chỉ checked khi giá trị "true"/"1"
 * (null/rỗng → bỏ checked), select chỉ set khi có option khớp
 * (jjcl null → option rỗng "==Vui lòng chọn==", required chặn lưu
 * tới khi chọn), text null → rỗng (dwjls). FE trước đây nạp null
 * bằng defaultValue nên sửa bản ghi cũ jjcl/dwjls/ssbz/sfbz/mxb
 * null mà không đụng các ô đó vẫn gửi 2/1/1/1/1 ghi đè dữ liệu.
 * Nay null → rỗng: checkbox hiện không tick, payload bỏ field
 * (backend Ent overlay/ApplyFlag khi sửa giữ nguyên null), jjcl
 * required buộc chọn như gốc, dwjls rỗng giữ null. Giá trị thật
 * kể cả 0/"0"/false giữ nguyên String(v). Ngoại lệ zt giữ '1' như
 * hành vi cũ (không tự vô hiệu bản ghi zt null khi sửa việc khác).
 * Thuần, để test khóa.
 */
export function editInitialValue(
  field: { name: string },
  value: unknown,
): string {
  if (value != null) return String(value);
  return field.name === 'zt' ? '1' : '';
}
