/**
 * dot-2494 review vòng 65 slice 3 (Application A362 Index/A363
 * Form, Views gốc thật Areas/Sys/Views/Application; A364 Details
 * route kế thừa chờ user ký, không đụng): Form gốc Tên* + Url*
 * (Host, VD http://59.80.30.157:20101/) + checkbox Hiệu lực
 * (zt) mặc định tích; Index cột Tên/Hiệu lực/Thời gian tạo/
 * Thời gian sửa cuối, không cột Host. Controller gốc ép zt
 * "true"->"1" còn lại "0", không kiểm required. HOSP.API
 * Application_SubmitForm (BaseController.Sys.cs) Key(keyValue/
 * id) + Ent overlay entity cũ khi sửa + ApplyFlag zt +
 * ForceIdentity, KHÔNG Require Name/Host; repo SubmitForm
 * insert/update thẳng Sys_Application — gọi thẳng /api/base tạo
 * ứng dụng Tên/Url null, sửa explicit rỗng xóa Tên/Url cũ, zt
 * lạ thành "0" lặng lẽ, keyValue lệch entity.Id thì repo ghi
 * Id = keyValue đè bản ghi khác. UI Next required nhưng gọi
 * thẳng bỏ qua UI được. BFF ép đúng form gốc phía server (tiền
 * lệ dot-2427..2488): tạo mới Tên/Url bắt buộc, sửa vắng mặt
 * (kể cả null bị sanitize bỏ trước validator) giữ overlay cũ,
 * explicit rỗng/lệch dạng 400; zt nếu có
 * 1/0/true/false/on/off/bool (rỗng = vắng mặt, ApplyFlag mặc
 * định "1" khi tạo như checkbox gốc). Khóa sửa keyValue/id
 * (Key ưu tiên keyValue, ExtraToken không phân biệt hoa/thường
 * nên quét cả khóa khác case; hai khóa lệch nhau = mơ hồ,
 * chặn) phải chuỗi không rỗng, entity.Id nếu có phải khớp khóa
 * sửa và không được có khi tạo mới (UI sửa gửi Id = editingId).
 * Khóa entity khác hoa/thường vẫn nhận như Ent/Newtonsoft,
 * chuỗi trim tại chỗ. Hàm sửa payload đã sanitize và trả lỗi
 * tiếng Việt hoặc null khi hợp lệ.
 */
const REQUIRED_FIELDS = [
  { name: 'name', label: 'Tên' },
  { name: 'host', label: 'Url' },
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

export function validateApplicationSubmit(
  payload: Record<string, unknown>,
): string | null {
  let editKey: string | null = null;
  for (const keyName of ['keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') continue;
      if (typeof value !== 'string') {
        return 'Bản ghi ứng dụng không hợp lệ';
      }
      const trimmed = value.trim();
      payload[key] = trimmed;
      if (editKey !== null && editKey !== trimmed) {
        return 'Bản ghi ứng dụng không hợp lệ';
      }
      editKey = trimmed;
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
      return 'Bản ghi ứng dụng không hợp lệ';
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
      entity[key] = value.trim();
    }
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
