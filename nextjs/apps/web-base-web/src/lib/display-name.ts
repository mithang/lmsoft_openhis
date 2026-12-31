/**
 * dot-3402 (vòng 10 web-base-web, slice 4/6): lớp hiển thị có dấu
 * cho tên người dùng lấy từ DB ở lời chào hero trang chủ.
 * Quy trình 6 bước: Planning (DB lưu tên vai trò/quản trị không
 * dấu, vd "Quan tri vien" của tài khoản quản trị; yêu cầu mọi
 * nội dung tiếng Việt hiển thị phải có dấu, nhưng không sửa DB
 * và không đổi tên thật của người) -> Review (senior tự approve,
 * mẫu web-base-hosp dot-3040/dot-3043: map an toàn tại tầng hiển
 * thị, khớp TOÀN BỘ chuỗi đã chuẩn hóa với danh sách vai trò/
 * quản trị đã biết; tên người thật, tên đã có dấu và chuỗi lạ
 * giữ nguyên văn; không suy đoán dấu theo từng âm tiết) ->
 * Development (helper thuần này + hero trang chủ dùng chung) ->
 * Testing (khóa bằng test dot3402) -> Review (không chạm DB/
 * session/API/Shell, chỉ hiển thị) -> Publishing (commit local
 * cho parent; không merge/push).
 *
 * Khóa tra cứu suy ra từ nhãn có dấu bằng cách bỏ dấu, nên mã
 * nguồn không chứa cụm tiếng Việt không dấu hiển thị được.
 */
const KNOWN_ROLE_DISPLAY_NAMES: readonly string[] = [
  'Quản trị viên',
  'Quản trị viên hệ thống',
  'Quản trị hệ thống',
  'Người quản trị',
  'Người quản trị hệ thống',
  'Người dùng',
  'Người dùng hệ thống',
  'Nhân viên',
  'Nhân viên y tế',
  'Bác sĩ',
  'Điều dưỡng',
  'Dược sĩ',
  'Kế toán',
  'Thu ngân',
  // Không đưa nhãn dễ trùng tên người thật (vd chức danh hai âm
  // tiết có thể là họ + tên) vào danh sách — thà giữ nguyên văn
  // còn hơn đổi tên thật của người.
];

/** Chuẩn hóa khóa tra cứu: bỏ dấu, thường hóa, gộp khoảng trắng. */
function displayNameKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[Đđ]/g, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

const DISPLAY_NAME_BY_KEY: Readonly<Record<string, string>> = Object.fromEntries(
  KNOWN_ROLE_DISPLAY_NAMES.map((label) => [displayNameKey(label), label]),
);

/**
 * Tên hiển thị có dấu cho vai trò/quản trị đã biết; mọi giá trị
 * còn lại (tên thật của người, tên đã có dấu, chuỗi lạ, rỗng)
 * giữ nguyên văn sau khi cắt khoảng trắng thừa hai đầu — không
 * bao giờ đoán dấu cho tên người.
 */
export function displayUserName(name: string | null | undefined): string {
  if (!name) return '';
  const trimmed = name.trim().replace(/\s+/g, ' ');
  if (!trimmed) return '';
  // Vòng 45 S4: hasOwn — tên "Constructor"/"__proto__" từng
  // khớp giá trị kế thừa Object.prototype (hàm/object) thay vì
  // giữ nguyên văn như tên thật ngoài danh sách vai trò.
  const key = displayNameKey(trimmed);
  return Object.hasOwn(DISPLAY_NAME_BY_KEY, key)
    ? DISPLAY_NAME_BY_KEY[key]
    : trimmed;
}
