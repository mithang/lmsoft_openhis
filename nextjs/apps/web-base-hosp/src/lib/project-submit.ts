/**
 * dot-2467 review vòng 57 slice 1 (Project A153/A154/A155
 * ProjectType/ProjectTypeForm/ProjectTypeChildForm + A157
 * UpdateProjectMx + A423/A424/A425 Index/Form/Details kế thừa
 * PARTIAL): Web MVC gốc ProjectController ProjectType/Form/
 * ChildForm chỉ View() và repo không có .cshtml Project (view
 * thiếu D8 ma trận), nghiệp vụ thật ở action dữ liệu phẳng:
 * insertMl/updateMl(kmmc, kmdm, sjkmdm, xmlx, gmlbz, sl, zt),
 * InsertProjectMx/UpdateProjectMx(kmdm, xmdm), deleteMl(kmdm).
 * HOSP.API BaseController.Sys2 Project_* đọc param phẳng bằng
 * P/PInt/PDecimal (không nhìn entity lồng): thiếu/rỗng kmmc/kmdm
 * -> null vẫn InsertMl/UpdateMl (dòng sys_kmglzb mồ côi, sửa xóa
 * tên/mã cũ), thiếu xmlx/gmlbz/sl -> mặc định 0 và zt -> 1 lặng
 * lẽ nên sửa vắng mặt/rỗng ghi đè số cũ thành 0/1 (SQL UpdateMl
 * cập nhật toàn cột, không overlay giữ cũ), sjkmdm = kmdm tạo
 * nút tự cha không tới được trên cây và không xóa được
 * (DeleteMl thấy mục con là chính nó), InsertProjectMx thiếu
 * kmdm/xmdm -> insert sys_kmglmx mồ côi, xmdm gốc là id nguyên
 * dương sfxmId/ypId (GetXmandYp) nên xmdm lạ không bao giờ khớp
 * ứng viên, DeleteMl thiếu kmdm -> lỗi "còn mục con" sai nghĩa.
 * UI Next (flatSubmit) gửi phẳng + entity + keyValue=kmdm khi
 * sửa, required kmmc/kmdm; gọi thẳng /api/base bỏ qua UI được
 * nên BFF ép phía server: kmmc/kmdm bắt buộc, số lệch dạng 400,
 * sửa bắt buộc đủ xmlx/gmlbz/sl/zt hợp lệ, tạo mới vắng mặt số
 * giữ mặc định API gốc (0/0/0/1), sjkmdm rỗng = gốc như gốc,
 * keyValue nếu có phải khớp kmdm. Khóa khác hoa/thường vẫn nhận
 * như P/Newtonsoft, chuỗi trim tại chỗ. Hàm sửa payload đã
 * sanitize và trả lỗi tiếng Việt hoặc null khi hợp lệ.
 */

function matchingKeys(
  payload: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(payload).filter((k) => k.toLowerCase() === lowerName);
}

/** Đọc 1 trường phẳng: vắng mặt -> undefined, trùng khóa khác
 *  hoa/thường lệch giá trị -> 'invalid', còn lại giá trị đã trim
 *  (số hữu hạn -> chuỗi như P gốc ToString). */
function flatText(
  payload: Record<string, unknown>,
  lowerName: string,
): string | undefined | 'invalid' {
  let found: string | undefined;
  for (const key of matchingKeys(payload, lowerName)) {
    const value = payload[key];
    if (value === undefined || value === null) continue;
    if (
      typeof value !== 'string' &&
      !(typeof value === 'number' && Number.isFinite(value))
    ) {
      return 'invalid';
    }
    const text = String(value).trim();
    if (found !== undefined && found !== text) return 'invalid';
    found = text;
    payload[key] = text;
  }
  return found;
}

function isIntText(text: string): boolean {
  if (!/^-?\d+$/.test(text)) return false;
  const value = Number(text);
  return value >= -2147483648 && value <= 2147483647;
}

function isDecimalText(text: string): boolean {
  return /^-?(\d+(\.\d*)?|\.\d+)$/.test(text) && Number.isFinite(Number(text));
}

const ML_NUMBERS = [
  { name: 'xmlx', label: 'Loại dự án', int: true },
  { name: 'gmlbz', label: 'Cờ gói mẫu', int: true },
  { name: 'sl', label: 'Số lượng', int: false },
  { name: 'zt', label: 'Trạng thái', int: true },
] as const;

export function validateProjectMlSubmit(
  payload: Record<string, unknown>,
  isUpdate: boolean,
): string | null {
  const kmmc = flatText(payload, 'kmmc');
  if (kmmc === 'invalid' || !kmmc) return 'Vui lòng nhập Tên mục/dự án';
  const kmdm = flatText(payload, 'kmdm');
  if (kmdm === 'invalid' || !kmdm) return 'Vui lòng nhập Mã mục';

  const keyValue = flatText(payload, 'keyvalue');
  if (keyValue === 'invalid' || (keyValue && keyValue !== kmdm)) {
    return 'Bản ghi dự án/gói mẫu không hợp lệ';
  }

  const sjkmdm = flatText(payload, 'sjkmdm');
  if (sjkmdm === 'invalid') return 'Mã mục cấp trên không hợp lệ';
  if (sjkmdm && sjkmdm === kmdm) {
    return 'Mã mục cấp trên không được trùng Mã mục';
  }

  for (const field of ML_NUMBERS) {
    const text = flatText(payload, field.name);
    if (text === 'invalid') return `${field.label} không hợp lệ`;
    if (text === undefined || text === '') {
      // Tạo mới giữ mặc định API gốc; sửa vắng mặt/rỗng sẽ ghi đè
      // số cũ thành 0/zt=1 lặng lẽ (UpdateMl toàn cột) -> chặn.
      if (isUpdate) return `Vui lòng nhập ${field.label}`;
      continue;
    }
    const valid = field.int ? isIntText(text) : isDecimalText(text);
    if (!valid) return `${field.label} không hợp lệ`;
  }

  return null;
}

export function validateProjectMxSubmit(
  payload: Record<string, unknown>,
): string | null {
  const kmdm = flatText(payload, 'kmdm');
  if (kmdm === 'invalid' || !kmdm) return 'Vui lòng chọn một dự án/gói mẫu';
  const xmdm = flatText(payload, 'xmdm');
  if (
    xmdm === 'invalid' ||
    !xmdm ||
    !isIntText(xmdm) ||
    Number(xmdm) <= 0
  ) {
    return 'Vui lòng chọn một hạng mục/thuốc hợp lệ';
  }
  return null;
}

export function validateProjectDeleteMl(
  payload: Record<string, unknown>,
): string | null {
  const kmdm = flatText(payload, 'kmdm');
  if (kmdm === 'invalid' || !kmdm) return 'Vui lòng chọn một dự án/gói mẫu';
  return null;
}
