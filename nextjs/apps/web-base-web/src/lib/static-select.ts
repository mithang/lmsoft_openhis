/**
 * Vòng 42 S2 — guard chọn hợp lệ cho ô chọn tĩnh (type 'select'
 * kèm options khai trong config, không phải cây cấp cha /
 * codeSelector / loại từ điển — ba họ đó đã có guard riêng
 * dot-1444/1485/1515).
 *
 * Lỗ trước vòng này: sửa bản ghi có mã cũ ngoài options tĩnh
 * (vd zfxz='2' khi options chỉ 1/4/5/6, mzzybz='3', dllb='0')
 * thì ô chọn hiện trống như chưa chọn, nhưng kiểm tra bắt buộc
 * chỉ xét rỗng nên Lưu vẫn gửi mã cũ lặng lẽ — người dùng thấy
 * một đằng, payload một nẻo. Nay như codeSelector: giá trị hiện
 * tại ngoài danh sách được giữ thành một lựa chọn tường minh
 * "hiện tại của bản ghi (mã …)" để thấy đúng cái sẽ gửi, giữ
 * nguyên mã cũ vẫn lưu được (không khóa bản ghi cũ), còn đổi
 * sang giá trị lạ ngoài options bị chặn trước POST.
 */

export interface StaticSelectOption {
  value: string;
  label: string;
}

/** Options dự phòng khi field select không khai options (khớp render cũ). */
export const STATIC_SELECT_FALLBACK: readonly StaticSelectOption[] = [
  { value: '1', label: 'Đang dùng (1)' },
  { value: '0', label: 'Ngừng dùng (0)' },
];

function clean(v: unknown): string {
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '';
}

/** Options hiệu lực: khai báo hợp lệ giữ nguyên, thiếu/hỏng thì dự phòng 1/0. */
export function staticSelectOptions(
  options: readonly StaticSelectOption[] | undefined,
): StaticSelectOption[] {
  if (!Array.isArray(options)) return [...STATIC_SELECT_FALLBACK];
  const out: StaticSelectOption[] = [];
  for (const o of options) {
    if (!o || typeof o !== 'object') continue;
    const value = typeof o.value === 'string' ? o.value : clean(o.value);
    if (typeof o.value !== 'string' && !value) continue;
    out.push({ value, label: typeof o.label === 'string' && o.label ? o.label : value });
  }
  return out.length > 0 ? out : [...STATIC_SELECT_FALLBACK];
}

/**
 * Chặn trước POST khi giá trị MỚI đổi sang mã không thuộc options
 * tĩnh. Giữ nguyên mã cũ ngoài danh sách hoặc chọn rỗng (bắt buộc
 * do luật required xử lý) thì không chặn — mirror
 * isUnknownChangedCode của codeSelector.
 */
export function isUnknownChangedSelect(
  options: readonly StaticSelectOption[] | undefined,
  initial: unknown,
  current: unknown,
): boolean {
  const v = clean(current);
  if (!v || v === clean(initial)) return false;
  return !staticSelectOptions(options).some((o) => o.value === v);
}

/**
 * Options để render: giá trị hiện tại không rỗng mà ngoài danh
 * sách thì thêm lựa chọn hiện tại của bản ghi (giá trị giữ nguyên
 * chuỗi đang giữ trong form để ô chọn khớp đúng lựa chọn đó),
 * thay vì ô trống lệch payload sẽ gửi.
 */
export function withCurrentStaticOption(
  options: readonly StaticSelectOption[] | undefined,
  current: unknown,
  fieldLabel: string,
): StaticSelectOption[] {
  const base = staticSelectOptions(options);
  const v = clean(current);
  if (!v || base.some((o) => o.value === v)) return base;
  return [
    ...base,
    {
      value: typeof current === 'string' ? current : v,
      label: `${fieldLabel} hiện tại của bản ghi (mã ${v})`,
    },
  ];
}
