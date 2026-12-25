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
  { name: 'regname', canonical: 'RegName', label: 'Tên đăng ký' },
  { name: 'regcode', canonical: 'RegCode', label: 'Mã' },
  { name: 'py', canonical: 'py', label: 'Mã đầu chữ' },
] as const;

const ENUM_FIELDS = [
  { name: 'authorizedlev', canonical: 'AuthorizedLev', label: 'Cấp quyền', max: 2 },
  {
    name: 'authorizedperiod',
    canonical: 'AuthorizedPeriod',
    label: 'Thời hạn ủy quyền',
    max: 3,
  },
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

/**
 * Gộp alias trùng khác hoa/thường về khóa chuẩn (tiền lệ
 * dot-2513): giá trị đã chuẩn hóa lệch = mơ hồ Ent last-wins
 * trả false; absent = mọi alias rỗng-chuỗi (Memo/px/zt/Id).
 */
function mergeAliases(
  entity: Record<string, unknown>,
  lowerName: string,
  canonical: string,
  normalize: (
    value: unknown,
  ) => { comparable: string; output: unknown } | 'absent' | null,
): boolean {
  const keys = matchingKeys(entity, lowerName);
  if (keys.length === 0) return true;
  let merged: { comparable: string; output: unknown } | null = null;
  for (const key of keys) {
    const normalized = normalize(entity[key]);
    if (normalized === null) return false;
    if (normalized === 'absent') continue;
    if (merged !== null && merged.comparable !== normalized.comparable) {
      return false;
    }
    if (merged === null) merged = normalized;
  }
  for (const key of keys) delete entity[key];
  if (merged !== null) entity[canonical] = merged.output;
  return true;
}

export function validateRegistorSubmit(
  payload: Record<string, unknown>,
): string | null {
  for (const key of Object.keys(payload)) {
    if (SECRET_FIELDS.has(key.toLowerCase())) {
      return 'Không nhận khóa truy cập qua cổng này';
    }
  }

  // Khóa sửa keyValue/id mọi hoa/thường như Key(r) gốc: lệch
  // nhau = mơ hồ chặn, nhất quán chuẩn hóa một keyValue.
  let keyValue = '';
  for (const keyName of ['keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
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
      delete payload[key];
    }
  }
  if (keyValue !== '') payload.keyValue = keyValue;
  const isEdit = keyValue !== '';

  // entity/Entity trùng cấp cao nhất: bind case-insensitive
  // last-wins mơ hồ — chỉ nhận đúng một khóa, chuẩn hóa 'entity'.
  const entityKeys = matchingKeys(payload, 'entity');
  if (entityKeys.length > 1) {
    return 'Bản ghi đăng ký truy cập không hợp lệ';
  }
  const entity =
    entityKeys.length === 1 ? payload[entityKeys[0]] : undefined;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên đăng ký';
  }
  if (entityKeys[0] !== 'entity') {
    delete payload[entityKeys[0]];
    payload.entity = entity;
  }
  for (const key of Object.keys(entity)) {
    if (SECRET_FIELDS.has(key.toLowerCase())) {
      return 'Không nhận khóa truy cập qua cổng này';
    }
  }

  if (
    !mergeAliases(entity, 'id', 'Id', (value) => {
      if (
        typeof value !== 'string' &&
        !(typeof value === 'number' && Number.isFinite(value))
      ) {
        return null;
      }
      const text = String(value).trim();
      return text === '' ? 'absent' : { comparable: text, output: text };
    }) ||
    (entity.Id !== undefined && entity.Id !== keyValue)
  ) {
    return 'Bản ghi đăng ký truy cập không hợp lệ';
  }

  for (const field of TEXT_FIELDS) {
    const present = matchingKeys(entity, field.name).length > 0;
    if (!present) {
      if (!isEdit) return `Vui lòng nhập ${field.label}`;
      continue;
    }
    if (
      !mergeAliases(entity, field.name, field.canonical, (value) =>
        typeof value === 'string' && value.trim() !== ''
          ? { comparable: value.trim(), output: value.trim() }
          : null,
      )
    ) {
      return `Vui lòng nhập ${field.label}`;
    }
  }

  for (const field of ENUM_FIELDS) {
    const present = matchingKeys(entity, field.name).length > 0;
    if (!present) {
      if (!isEdit) return `Vui lòng chọn ${field.label}`;
      continue;
    }
    if (
      !mergeAliases(entity, field.name, field.canonical, (value) => {
        const num =
          typeof value === 'number'
            ? value
            : typeof value === 'string' && /^[+-]?\d+$/.test(value.trim())
              ? Number(value.trim())
              : Number.NaN;
        return Number.isInteger(num) && num >= 0 && num <= field.max
          ? { comparable: String(num), output: num }
          : null;
      })
    ) {
      return `Vui lòng chọn ${field.label}`;
    }
  }

  if (
    !mergeAliases(entity, 'memo', 'Memo', (value) => {
      if (typeof value !== 'string') return null;
      return value.trim() === ''
        ? 'absent'
        : { comparable: value.trim(), output: value.trim() };
    })
  ) {
    return 'Trường Ghi chú không hợp lệ';
  }

  if (
    !mergeAliases(entity, 'px', 'px', (value) => {
      if (typeof value === 'string' && value.trim() === '') return 'absent';
      const px =
        typeof value === 'number'
          ? value
          : typeof value === 'string' && /^[+-]?\d+$/.test(value.trim())
            ? Number(value.trim())
            : Number.NaN;
      return Number.isInteger(px) && px >= -2147483648 && px <= 2147483647
        ? { comparable: String(px), output: px }
        : null;
    })
  ) {
    return 'Trường Thứ tự phải là số nguyên';
  }

  if (
    !mergeAliases(entity, 'zt', 'zt', (value) => {
      if (typeof value === 'string' && value.trim() === '') return 'absent';
      const valid =
        typeof value === 'boolean' ||
        value === 1 ||
        value === 0 ||
        (typeof value === 'string' &&
          FLAG_VALUES.has(value.trim().toLowerCase()));
      if (!valid) return null;
      const on =
        value === true ||
        value === 1 ||
        (typeof value === 'string' &&
          ['1', 'true', 'on'].includes(value.trim().toLowerCase()));
      return {
        comparable: on ? '1' : '0',
        output: typeof value === 'string' ? value.trim() : value,
      };
    })
  ) {
    return 'Trạng thái Hiệu lực không hợp lệ';
  }

  return null;
}
