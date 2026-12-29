/**
 * dot-1924: dedupe dropdown mã đệm trắng ngoài BaseCrudClient.
 * Mã char đệm/trung dong thanh option trung + React key trung, mã
 * trang thanh option value trang trung placeholder/"Tat ca", trong
 * khi đích đến đã trim (buildChargeItemPageQuery trim category,
 * /api/nguoi-dung departmentCode zod trim + filterByDepartmentCode
 * trim want, patientsInArea trim bqCode) nên các option do cung một
 * đích. Dedupe theo value đã trim, giữ nhãn + thu tự option đầu
 * tiên, value là mã đã trim, mã trang/vắng loại, không gộp
 * hoa/thường (quyết định riêng).
 */
export interface DropdownOption {
  value: unknown;
  label: unknown;
}

export function dedupeDropdownOptions(
  options: DropdownOption[],
): { value: string; label: string }[] {
  const seen = new Set<string>();
  const out: { value: string; label: string }[] = [];
  for (const o of options) {
    if (!o || typeof o !== 'object') continue;
    // dot-2059: value object/mảng/bool/Infinity không thành option
    // '[object Object]'/'true' chọn rồi gửi; chỉ chuỗi/số hữu hạn.
    const value =
      typeof o.value === 'string'
        ? o.value.trim()
        : typeof o.value === 'number' && Number.isFinite(o.value)
          ? String(o.value)
          : '';
    if (!value || seen.has(value)) continue;
    seen.add(value);
    // dot-1941: nhãn tên đệm trắng giữ nguyên van; trim nhãn hiển thị.
    // dot-2059: nhãn không phải chuỗi/số hữu hạn lùi value, không crash .trim.
    const label =
      typeof o.label === 'string'
        ? o.label.trim()
        : typeof o.label === 'number' && Number.isFinite(o.label)
          ? String(o.label)
          : '';
    out.push({ value, label: label || value });
  }
  return out;
}
