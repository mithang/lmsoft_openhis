/**
 * dot-1722: tự sinh mã đầu chữ `py` từ tên như Form gốc — mọi Form gốc
 * của 14 trang có field `py` đều bind `$('#<tên>').keyup(...)` gọi
 * `$('#py').val($(this).toShouPin())` (jQuery.Hz2Py: chữ Hán -> chữ
 * đầu pinyin). Hz2Py chỉ giữ [a-zA-Z0-9- ] và map Hán tự, nên tên
 * tiếng Việt có dấu bị rơi ký tự (vd "Khoa Nội" -> "Khoa Ni") —
 * không dùng nguyên xi cho bệnh viện Việt. Thích ứng cùng ý nghĩa
 * "mã đầu chữ": bỏ dấu, lấy ký tự đầu mỗi từ, viết hoa
 * ("Khoa Nội tổng hợp" -> "KNTH", "Đông y" -> "DY"). Gõ tên là ghi
 * đè `py` như keyup gốc (kể cả khi sửa bản ghi); người dùng vẫn sửa
 * tay `py` sau đó được, payload không đổi.
 */
export function pyInitials(name: string): string {
  const folded = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
  return folded
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase())
    .join('');
}

/** dot-1722: đổi field nguồn thì sinh lại field khai `autoFrom` trỏ
 * tới nó (chỉ `py`); field khác giữ nguyên. Thuần, để test khóa. */
export function applyAutoInitials(
  fields: Array<{ name: string; autoFrom?: string }>,
  form: Record<string, string>,
  changedName: string,
  value: string,
): Record<string, string> {
  const next = { ...form, [changedName]: value };
  for (const f of fields) {
    if (f.autoFrom === changedName && f.name !== changedName) {
      next[f.name] = pyInitials(value);
    }
  }
  return next;
}
