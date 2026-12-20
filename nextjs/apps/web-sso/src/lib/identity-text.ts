/**
 * dot-2064: identity/mã/nhãn từ dữ liệu gốc SSO — chỉ chuỗi (trim)
 * và số hữu hạn; bool/object/mảng/số không hữu hạn/chuỗi
 * 'Infinity'/'NaN' dạng chữ -> '' như thiếu dữ liệu (mẫu
 * dot-2053/2060 identityText Base HOSP/PDS). Trước đây pick
 * String(...) biến object thành '[object Object]' nạp form menu
 * rồi Lưu ghi đè, mảng ['M1'] thành id/userId/organizeId giả gửi
 * SubmitMenuForm/UpdateUserRole, bool thành 'true', Infinity
 * thành mã/thứ tự chọn/gửi được.
 */
export function identityText(v: unknown): string {
  if (typeof v === 'string') {
    const s = v.trim();
    return /^[+-]?(Infinity|NaN)$/.test(s) ? '' : s;
  }
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '';
}

/**
 * dot-2064: lấy field đầu tiên dùng được trong các khóa alias
 * (id/Id, userId/UserId/id/Id...) — giá trị rác/trắng ở khóa đầu
 * không chặn giá trị thật ở khóa sau như pick String cũ; mọi khóa
 * đều rác/thiếu -> '' để caller chặn/thiếu như cũ.
 */
export function pickIdentityText(
  raw: Record<string, unknown> | null | undefined,
  ...keys: string[]
): string {
  for (const k of keys) {
    const v = identityText(raw?.[k]);
    if (v !== '') return v;
  }
  return '';
}
