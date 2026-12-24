/**
 * dot-2483 review vòng 62 slice 1 (Registor đăng ký truy cập,
 * A163 Form PARTIAL + A165/A166/A167; A164 GetAccessKey BLOCKED
 * lộ khóa — không mở): Form gốc Areas/AccessManage/Views/Registor
 * bắt buộc Tên đăng ký (RegName) + Mã (RegCode) + Cấp quyền
 * (AuthorizedLev select EnumAuthorizedLev 0 Đăng nhập mô phỏng/
 * 1 Truy cập bằng salt/2 Truy cập bằng token) + Thời hạn ủy
 * quyền (AuthorizedPeriod select EnumAuthorizedPeriod 0 Dài hạn/
 * 1 Tháng/2 Nửa năm/3 Năm) + Mã đầu chữ (py); Ghi chú (Memo)/
 * Thứ tự (px text)/Trạng thái zt checkbox Hiệu lực mặc định
 * tích. Controller/API gốc chỉ Require RegCode/RegName, Ent
 * overlay entity cũ khi sửa, ApplyFlag zt, ForceIdentity
 * OrganizeId phiên (sanitize bỏ OrganizeId client); repo
 * RegistProcess sửa zt="1" copy RegCode/RegName/Lev/Period/
 * accesskey/Memo — accesskey client gửi kể cả rỗng ghi đè/xóa
 * khóa cũ, AuthToken không phải property entity nhưng là khóa
 * A164 chặn nên không nhận qua BFF. entity.Id không kèm
 * keyValue tạo mới với PK client chọn (Key gốc chỉ đọc
 * keyValue/id cấp cao nhất), khóa lệch nhau sửa nhầm bản ghi.
 * UI Next required đủ trường nhưng gọi thẳng /api/base bỏ qua
 * UI tạo được xt_accessregistor thiếu py/enum, enum lạ hiển thị
 * rỗng ở lưới gốc, px/zt lệch dạng thành 0 lặng lẽ. BFF ép đúng
 * form gốc phía server (tiền lệ dot-2433): tạo mới 5 trường bắt
 * buộc, sửa vắng mặt giữ overlay cũ, explicit rỗng/lệch dạng/
 * enum ngoài dải bị chặn; px nếu có số nguyên int32 (rỗng =
 * vắng mặt), zt nếu có 1/0/true/false/on/off/bool, Memo nếu có
 * chuỗi (rỗng bỏ khỏi payload tránh repo nối ";ngày Cập nhật:"
 * khi sửa), accesskey/AuthToken mọi hoa/thường ở entity lẫn
 * cấp cao nhất bị chặn. Hàm sửa payload đã sanitize và trả lỗi
 * tiếng Việt hoặc null khi hợp lệ.
 */
const TEXT_FIELDS = [
  { name: 'regname', label: 'Tên đăng ký' },
  { name: 'regcode', label: 'Mã' },
  { name: 'py', label: 'Mã đầu chữ' },
] as const;

const ENUM_FIELDS = [
  { name: 'authorizedlev', label: 'Cấp quyền', max: 2 },
  { name: 'authorizedperiod', label: 'Thời hạn ủy quyền', max: 3 },
] as const;

const FLAG_VALUES = new Set(['1', '0', 'true', 'false', 'on', 'off']);
const SECRET_FIELDS = new Set(['accesskey', 'authtoken']);

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function matchingKeys(
  entity: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(entity).filter((k) => k.toLowerCase() === lowerName);
}

export function validateRegistorSubmit(
  payload: Record<string, unknown>,
): string | null {
  for (const key of Object.keys(payload)) {
    if (SECRET_FIELDS.has(key.toLowerCase())) {
      return 'Không nhận khóa truy cập qua cổng này';
    }
  }

  let keyValue = '';
  for (const keyName of ['keyValue', 'id'] as const) {
    const value = payload[keyName];
    if (value === undefined) continue;
    if (
      typeof value !== 'string' &&
      !(typeof value === 'number' && Number.isFinite(value))
    ) {
      return 'Bản ghi đăng ký truy cập không hợp lệ';
    }
    const text = String(value).trim();
    if (text !== '') {
      if (keyValue !== '' && keyValue !== text) {
        return 'Bản ghi đăng ký truy cập không hợp lệ';
      }
      keyValue = text;
    }
  }
  const isEdit = keyValue !== '';

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên đăng ký';
  }
  for (const key of Object.keys(entity)) {
    if (SECRET_FIELDS.has(key.toLowerCase())) {
      return 'Không nhận khóa truy cập qua cổng này';
    }
  }

  for (const key of matchingKeys(entity, 'id')) {
    const value = entity[key];
    if (
      typeof value !== 'string' &&
      !(typeof value === 'number' && Number.isFinite(value))
    ) {
      return 'Bản ghi đăng ký truy cập không hợp lệ';
    }
    const text = String(value).trim();
    if (text !== '' && text !== keyValue) {
      return 'Bản ghi đăng ký truy cập không hợp lệ';
    }
    if (text === '') delete entity[key];
    else entity[key] = text;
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
      entity[key] = value.trim();
    }
  }

  for (const field of ENUM_FIELDS) {
    const keys = matchingKeys(entity, field.name);
    if (keys.length === 0) {
      if (!isEdit) return `Vui lòng chọn ${field.label}`;
      continue;
    }
    for (const key of keys) {
      const value = entity[key];
      const num =
        typeof value === 'number'
          ? value
          : typeof value === 'string' && /^-?\d+$/.test(value.trim())
            ? Number(value.trim())
            : Number.NaN;
      if (!Number.isInteger(num) || num < 0 || num > field.max) {
        return `Vui lòng chọn ${field.label}`;
      }
      entity[key] = num;
    }
  }

  for (const key of matchingKeys(entity, 'memo')) {
    const value = entity[key];
    if (typeof value !== 'string') return 'Trường Ghi chú không hợp lệ';
    if (value.trim() === '') delete entity[key];
    else entity[key] = value.trim();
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
