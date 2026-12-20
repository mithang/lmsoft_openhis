/**
 * dot-1925: chuỗi nạp sửa được trim đệm trắng hai đầu. Mọi so
 * khớp phía sau đều đã trim (options selector/cây qua clean()
 * ở code-selector/parent-tree/items-type-tree, guard mã lạ/
 * cấp cha/loại, và submit trim mọi field không phải mật khẩu),
 * riêng giá trị nạp giữ nguyên đệm nên mã cũ dạng "13 " không
 * khớp option "13": select hiện trống/lựa chọn dự phòng trùng,
 * checkbox "1 " hiện không tick, và visibleWhen sfdlCode
 * (dot-1733) coi khác "13" rồi xóa ssdj — trong khi submit vẫn
 * trim sfdlCode thành "13" gửi đi, tức sửa việc khác cũng xóa
 * cấp phẫu thuật thật. Trim lúc nạp không mất dữ liệu mới:
 * payload cũ vốn đã trim các field này (mật khẩu createOnly
 * không bao giờ nạp từ bản ghi, caller truyền null), khoảng
 * trắng trong lòng chuỗi giữ nguyên.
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
  field: { name: string; type?: string; options?: { value: string }[] },
  value: unknown,
): string {
  // dot-2050: giá trị nạp object/mảng/số không hữu hạn -> '' thay
  // '[object Object]'/'Infinity' nạp vào form rồi lưu đè; chuỗi/
  // số hữu hạn giữ như cũ.
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  if (typeof value === 'boolean') {
    // dot-2054: bool chỉ là giá trị form thật ở checkbox (false ->
    // 'false' như gốc), zt (checkbox trạng thái: true->'1',
    // false->'0') hoặc select khai option true/false; field
    // text/number/select mã khác nạp 'true' rồi lưu đè là rác.
    if (field.name === 'zt') return value ? '1' : '0';
    if (field.type === 'checkbox') return String(value);
    if (field.options?.some((o) => o.value === String(value))) return String(value);
    return '';
  }
  return field.name === 'zt' ? '1' : '';
}
