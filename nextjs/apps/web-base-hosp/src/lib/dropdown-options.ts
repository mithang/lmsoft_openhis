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
  value: string | number | null | undefined;
  label: string;
}

export function dedupeDropdownOptions(
  options: DropdownOption[],
): { value: string; label: string }[] {
  const seen = new Set<string>();
  const out: { value: string; label: string }[] = [];
  for (const o of options) {
    const value = String(o.value ?? '').trim();
    if (!value || seen.has(value)) continue;
    seen.add(value);
    // dot-1941: nhan ten dem trang giu nguyen van; trim nhan hien thi.
    out.push({ value, label: o.label.trim() });
  }
  return out;
}
