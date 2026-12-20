/**
 * Dedupe option dropdown theo mã đã trim (dot-1912, cùng lớp dot-1897
 * dropdown khoa).
 *
 * Dropdown loại mẫu bệnh án (ChamDiemClient/HangMucClient) ghép option
 * từ types + templates nguyên văn `String(Id)` và dropdown bác sĩ
 * (TinNhanClient) lấy nguyên văn `RYDM`, không dedupe: cùng một mã đệm
 * char 'MB1'/'MB1   ' (hoặc trùng hẳn giữa types/templates, bác sĩ
 * trùng dòng) thành 2 option trùng nhãn + trùng React key, trong khi
 * BFF đều trim giá trị gửi lên — cham-diem GET/POST trim bllx/BlmbId,
 * hang-muc GET/POST trim blmbId/BlmbId, tin-nhan/gui zod trim zyysgh —
 * nên các option đó cho cùng một đích tải/ghi. Mã toàn khoảng trắng
 * ('   ' truthy nên qua được `if (t.Id)`, RYDM trắng/vắng) thành option
 * value trắng trùng placeholder, chọn vào chỉ bị chặn "chưa chọn".
 *
 * Nay dedupe theo value đã trim, giữ option đầu tiên (nhãn + thứ tự
 * gốc nguyên văn, không sắp xếp lại), value của option là mã đã trim;
 * mã trắng/vắng không thành option. Chỉ trim, không gộp biến thể
 * hoa/thường ('mb1'/'MB1' vẫn tách — cùng quyết định riêng như
 * departmentCode dot-1897/verify dot-1890 mục 5).
 */
export interface DropdownOption {
  value: string;
  label: string;
}

export function dedupeDropdownOptions(
  options: readonly { value: unknown; label: unknown }[],
): DropdownOption[] {
  const seen = new Set<string>();
  const out: DropdownOption[] = [];
  for (const option of options) {
    if (!option || typeof option !== 'object') continue;
    // dot-2059: value object/mảng/bool/Infinity không thành option
    // '[object Object]'/'true' chọn rồi gửi ghi; chỉ chuỗi/số hữu hạn.
    const value =
      typeof option.value === 'string'
        ? option.value.trim()
        : typeof option.value === 'number' && Number.isFinite(option.value)
          ? String(option.value)
          : '';
    if (value === '' || seen.has(value)) continue;
    seen.add(value);
    // Nhãn giữ nguyên văn như cũ; nhãn rác lùi value thay vì crash render.
    const label =
      typeof option.label === 'string'
        ? option.label
        : typeof option.label === 'number' && Number.isFinite(option.label)
          ? String(option.label)
          : value;
    out.push({ value, label });
  }
  return out;
}
