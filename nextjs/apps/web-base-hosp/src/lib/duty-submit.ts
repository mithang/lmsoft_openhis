/**
 * dot-2446 review vòng 46 (Duty A383 Index/A384 Form view thật;
 * A385 Details route chết chờ user ký, không đụng):
 * Areas/Sys/Views/Duty/Form.cshtml gốc bắt buộc Tên* (Name) +
 * Mã* (Code), Mô tả (Description) tùy chọn, px Thứ tự text, zt
 * checkbox Hiệu lực mặc định tích; Index chỉ Tạo mới/Sửa, tìm
 * Tên/Mã. Controller gốc zt "true"->"1" còn lại "0" lặng lẽ,
 * không kiểm required. HOSP.API Duty_SubmitForm
 * (BaseController.Sys.cs) Ent overlay entity cũ khi sửa +
 * ApplyFlag zt + ForceIdentity, KHÔNG Require trường nào; repo
 * SysDutyRepo.SubmitForm chỉ chặn trùng Code (Code null/rỗng
 * không khớp equality nên lọt) — gọi thẳng /api/base tạo
 * Sys_Duty Tên/Mã null (mất tra cứu chức vụ nhân viên), sửa
 * explicit rỗng xóa Tên/Mã cũ, zt lạ thành "0" lặng lẽ, px/
 * Description lệch dạng lọt Ent. UI Next required Tên/Mã nhưng
 * gọi thẳng bỏ qua UI được. BFF ép đúng form gốc phía server
 * (tiền lệ dot-2427..2445): tạo mới Tên/Mã bắt buộc, sửa vắng
 * mặt giữ overlay cũ, explicit rỗng/lệch dạng 400; Description
 * nếu có phải chuỗi (rỗng = xóa chủ đích như form gốc); px nếu
 * có số nguyên int32 (rỗng = vắng mặt); zt nếu có
 * 1/0/true/false/on/off/bool (rỗng = vắng mặt). Khóa sửa
 * keyValue/id (Key(r) ưu tiên keyValue, ExtraToken không phân
 * biệt hoa/thường nên quét cả khóa khác case; hai khóa lệch
 * nhau = mơ hồ, chặn), entity.Id nếu có phải khớp khóa sửa.
 * Khóa entity khác hoa/thường vẫn nhận như Ent/Newtonsoft,
 * chuỗi trim tại chỗ. Hàm sửa payload đã sanitize và trả lỗi
 * tiếng Việt hoặc null khi hợp lệ.
 * dot-2728 review133 X-22: mã/FK rác (whitespace nội bộ/phẩy/
 * ẩn/bidi/fullwidth/hỏng) fail-closed isBadKeyText; tên/giá trị
 * có khoảng trắng và xóa-chủ-đích rỗng giữ nguyên.
 */
import { isBadKeyText } from './alias-guard';

const TEXT_FIELDS = [
  { name: 'name', label: 'Tên', key: false },
  { name: 'code', label: 'Mã', key: true },
] as const;

const FLAG_VALUES = new Set(['1', '0', 'true', 'false', 'on', 'off']);

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function matchingKeys(
  record: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(record).filter((k) => k.toLowerCase() === lowerName);
}

export function validateDutySubmit(
  payload: Record<string, unknown>,
): string | null {
  let editKey: string | null = null;
  for (const keyName of ['keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') continue;
      if (typeof value !== 'string') {
        return 'Bản ghi chức vụ không hợp lệ';
      }
      payload[key] = value.trim();
      if (editKey !== null && editKey !== value.trim()) {
        return 'Bản ghi chức vụ không hợp lệ';
      }
      editKey = value.trim();
    }
  }
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên';
  }

  for (const key of matchingKeys(entity, 'id')) {
    const value = entity[key];
    if (typeof value !== 'string' || value.trim() === '') {
      return 'Bản ghi chức vụ không hợp lệ';
    }
    entity[key] = value.trim();
    if (editKey !== null && entity[key] !== editKey) {
      return 'Bản ghi chức vụ không hợp lệ';
    }
  }

  for (const field of TEXT_FIELDS) {
    const keys = matchingKeys(entity, field.name);
    if (keys.length === 0) {
      if (!isEdit) return `Vui lòng nhập ${field.label}`;
      continue;
    }
    for (const key of keys) {
      const value = entity[key];
      if (typeof value !== 'string' || value.trim() === '') {
        return `Vui lòng nhập ${field.label}`;
      }
      if (field.key && isBadKeyText(value.trim())) {
        return `Trường ${field.label} không hợp lệ`;
      }
      entity[key] = value.trim();
    }
  }

  for (const key of matchingKeys(entity, 'description')) {
    const value = entity[key];
    if (typeof value !== 'string') {
      return 'Trường Mô tả không hợp lệ';
    }
    entity[key] = value.trim();
  }

  for (const key of matchingKeys(entity, 'px')) {
    const value = entity[key];
    if (typeof value === 'string' && value.trim() === '') {
      delete entity[key];
      continue;
    }
    const px =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && /^-?\d+$/.test(value.trim())
          ? Number(value.trim())
          : Number.NaN;
    if (!Number.isInteger(px) || px < -2147483648 || px > 2147483647) {
      return 'Trường Thứ tự phải là số nguyên';
    }
    entity[key] = px;
  }

  for (const key of matchingKeys(entity, 'zt')) {
    const value = entity[key];
    if (typeof value === 'string' && value.trim() === '') {
      delete entity[key];
      continue;
    }
    const valid =
      typeof value === 'boolean' ||
      value === 1 ||
      value === 0 ||
      (typeof value === 'string' &&
        FLAG_VALUES.has(value.trim().toLowerCase()));
    if (!valid) return 'Trạng thái Hiệu lực không hợp lệ';
    if (typeof value === 'string') entity[key] = value.trim();
  }

  return null;
}
