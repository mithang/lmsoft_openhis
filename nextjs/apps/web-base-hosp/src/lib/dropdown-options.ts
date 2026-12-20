/**
 * dot-1924: dedupe dropdown ma dem trang ngoai BaseCrudClient.
 * Ma char dem/trung dong thanh option trung + React key trung, ma
 * trang thanh option value trang trung placeholder/"Tat ca", trong
 * khi dich den da trim (buildChargeItemPageQuery trim category,
 * /api/nguoi-dung departmentCode zod trim + filterByDepartmentCode
 * trim want, patientsInArea trim bqCode) nen cac option do cung mot
 * dich. Dedupe theo value da trim, giu nhan + thu tu option dau
 * tien, value la ma da trim, ma trang/vang loai, khong gop
 * hoa/thuong (quyet dinh rieng).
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
    // dot-1941: nhan ten dem trang giu nguyen van; trim nhan hien thi.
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
