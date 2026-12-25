/**
 * dot-2454 review vòng 52 (SysGlobalConfig A458 Index/A459 Form
 * view thật Areas/Sys/Views/SysGlobalConfig): Form gốc Tên*
 * (Name), Mã* (Code), Giá trị* (Value), Mô tả (Memo), Thứ tự
 * (px text), Trạng thái zt checkbox Hiệu lực mặc định tích;
 * Index tìm Tên/Mã, Tạo mới/Sửa (không Xóa). Controller gốc chỉ
 * ép zt "true"->"1" còn lại "0" lặng lẽ, không kiểm required.
 * HOSP.API SysGlobalConfig_SubmitForm (BaseController.Catalog.cs)
 * Key(keyValue/id) + Ent overlay entity cũ khi sửa + ApplyFlag
 * zt + ForceIdentity, KHÔNG Require trường nào;
 * SysGlobalConfigRepo chỉ chặn trùng Code (null/rỗng không khớp
 * equality nên lọt), tạo mới Insert thẳng (Name/Code/Value null
 * lọt Sys_GlobalConfig, cấu hình mất tra cứu theo Code), sửa
 * Update toàn entity (explicit rỗng xóa Tên/Mã/Giá trị cũ,
 * Memo/px/zt lệch dạng lọt Ent/ApplyFlag thành "0" lặng lẽ).
 * UI Next required Tên/Mã/Giá trị nhưng gọi thẳng bỏ qua UI
 * được. BFF ép đúng form gốc phía server (tiền lệ
 * dot-2427..2451): tạo mới Tên + Mã + Giá trị bắt buộc, sửa
 * vắng mặt giữ overlay cũ, explicit rỗng/lệch dạng 400; Memo
 * nếu có phải chuỗi (rỗng = xóa chủ đích như form gốc); px nếu
 * có số nguyên int32 (rỗng = vắng mặt); zt nếu có
 * 1/0/true/false/on/off/bool (rỗng = vắng mặt). Khóa sửa
 * keyValue/id (Key ưu tiên keyValue, ExtraToken không phân biệt
 * hoa/thường nên quét cả khóa khác case; hai khóa lệch nhau =
 * mơ hồ, chặn), phải chuỗi không trắng (UI gửi Id chuỗi;
 * số/bool/mảng bị P gốc ép chuỗi csv/true-false thành khóa lạ),
 * entity.Id nếu có phải khớp khóa sửa và không được có khi tạo
 * mới (UI sửa gửi Id = editingId; tạo mới PK do repo
 * Create(true) sinh). Khóa entity khác hoa/thường vẫn nhận như
 * Ent/Newtonsoft, chuỗi trim tại chỗ như UI Next (BaseCrud
 * trim mọi trường không phải password). Giá trị cấu hình có
 * thể nhạy cảm: lỗi trả về chỉ nêu tên trường, không echo giá
 * trị. Hàm sửa payload đã sanitize và trả lỗi tiếng Việt hoặc
 * null khi hợp lệ.
 */
import { isBadKeyText } from './alias-guard';

// dot-2728 review133 X-22: code mã rác fail-closed isBadKeyText;
// value giá trị cấu hình có khoảng trắng/JSON giữ nguyên.
const REQUIRED_FIELDS = [
  { name: 'name', label: 'Tên', key: false },
  { name: 'code', label: 'Mã', key: true },
  { name: 'value', label: 'Giá trị', key: false },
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

export function validateSysGlobalConfigSubmit(
  payload: Record<string, unknown>,
): string | null {
  let editKey: string | null = null;
  for (const keyName of ['keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') continue;
      if (typeof value !== 'string') {
        return 'Bản ghi cấu hình toàn cục không hợp lệ';
      }
      payload[key] = value.trim();
      if (editKey !== null && editKey !== value.trim()) {
        return 'Bản ghi cấu hình toàn cục không hợp lệ';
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
    if (
      typeof value !== 'string' ||
      value.trim() === '' ||
      !isEdit ||
      value.trim() !== editKey
    ) {
      return 'Bản ghi cấu hình toàn cục không hợp lệ';
    }
    entity[key] = value.trim();
  }

  for (const field of REQUIRED_FIELDS) {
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

  for (const key of matchingKeys(entity, 'memo')) {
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
