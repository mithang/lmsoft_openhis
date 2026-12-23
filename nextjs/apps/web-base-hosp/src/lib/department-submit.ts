/**
 * dot-2442 review vòng 41 (Department batch 81 view thật, A380–A382
 * Index/Form/Details kế thừa có view thật + A055–A061 PASS tĩnh):
 * Views/Department/Form.cshtml gốc bắt buộc Tổ chức* (Next ép org
 * session qua ForceIdentity, UI không gửi) + Tên* Name + Mã* Code +
 * Cờ ngoại trú/nội trú* mzzybz (select 0 Chung/1 Ngoại trú/2 Nội
 * trú) + Mã đầu chữ* py; ParentId/ybksbm/px tùy chọn, checkbox
 * yjbz (kỹ thuật y tế)/zxks (khoa thực hiện)/zlks (khoa chẩn
 * trị)/zt (Hiệu lực). Details.cshtml cùng form sửa qua
 * GetFormJson/SubmitForm. HOSP.API Department_SubmitForm
 * (BaseController.Sys.cs) khóa Key(r) (keyValue/id top-level), Ent
 * overlay entity cũ khi sửa, ApplyFlag yjbz/zt/zxks/zlks, chặn
 * ParentId=keyValue khi sửa, ForceIdentity — KHÔNG Require trường
 * nào; mzzybz byte không nullable nên thiếu = 0 "Chung" lặng lẽ,
 * Name/Code/py thiếu = null vào Sys_Department (mất tra cứu khoa,
 * mã null lọt chặn trùng Code của repo), sửa explicit rỗng xóa
 * Name/Code/py cũ, mzzybz ngoài select gốc (3+) lưu nguyên, cờ lạ
 * thành "0" lặng lẽ (tắt Hiệu lực/khoa thực hiện/chẩn trị mà
 * người gọi không biết). UI Next (to-chuc/khoa-phong
 * BaseCrudClient required Name/Code/py/mzzybz) luôn gửi đủ nhưng
 * gọi thẳng /api/base bỏ qua UI được. BFF ép phía server (tiền lệ
 * dot-2427..2441): tạo mới ép required, sửa vắng mặt giữ overlay
 * cũ, explicit rỗng/lệch dạng/enum ngoài select 400; ParentId/
 * ybksbm tùy chọn phải chuỗi (rỗng = xóa chủ đích như form gốc),
 * ParentId trùng khóa sửa bị chặn như API; px nếu có số nguyên
 * int32 (rỗng = vắng mặt); cờ nếu có 1/0/true/false/on/off/bool
 * (rỗng = vắng mặt). Khóa sửa keyValue/id phải chuỗi không trắng
 * (entity.Id không phải khóa API), khóa entity khác hoa/thường
 * vẫn nhận như Ent/Newtonsoft, chuỗi trim tại chỗ, mzzybz chuẩn
 * hóa chuỗi như UI select gửi. Hàm sửa payload đã sanitize và trả
 * lỗi tiếng Việt hoặc null khi hợp lệ.
 */
const TEXT_REQUIRED = [
  { name: 'name', label: 'Tên khoa/phòng' },
  { name: 'code', label: 'Mã khoa' },
  { name: 'py', label: 'Mã đầu chữ' },
] as const;

const TEXT_OPTIONAL = [
  { name: 'parentid', label: 'Khoa cha' },
  { name: 'ybksbm', label: 'Mã khoa quốc gia' },
] as const;

const FLAG_FIELDS = [
  { name: 'zt', label: 'Trạng thái Hiệu lực' },
  { name: 'yjbz', label: 'Cờ kỹ thuật y tế' },
  { name: 'zxks', label: 'Khoa thực hiện' },
  { name: 'zlks', label: 'Khoa chẩn trị' },
] as const;

const FLAG_VALUES = new Set(['1', '0', 'true', 'false', 'on', 'off']);
const MZZYBZ_VALUES = new Set(['0', '1', '2']);

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function matchingKeys(
  entity: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(entity).filter((k) => k.toLowerCase() === lowerName);
}

export function validateDepartmentSubmit(
  payload: Record<string, unknown>,
): string | null {
  let editKey: string | null = null;
  for (const keyName of ['keyValue', 'id'] as const) {
    const value = payload[keyName];
    if (value === undefined) continue;
    if (typeof value === 'string' && value.trim() === '') continue;
    if (typeof value !== 'string') {
      return 'Bản ghi khoa/phòng không hợp lệ';
    }
    payload[keyName] = value.trim();
    editKey = value.trim();
  }
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên khoa/phòng';
  }

  for (const field of TEXT_REQUIRED) {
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

  const mzzybzKeys = matchingKeys(entity, 'mzzybz');
  if (mzzybzKeys.length === 0) {
    if (!isEdit) return 'Vui lòng chọn Cờ ngoại trú/nội trú';
  }
  for (const key of mzzybzKeys) {
    const value = entity[key];
    const text =
      typeof value === 'string'
        ? value.trim()
        : typeof value === 'number' && Number.isInteger(value)
          ? String(value)
          : '';
    if (!MZZYBZ_VALUES.has(text)) {
      return 'Vui lòng chọn Cờ ngoại trú/nội trú';
    }
    entity[key] = text;
  }

  for (const field of TEXT_OPTIONAL) {
    for (const key of matchingKeys(entity, field.name)) {
      const value = entity[key];
      if (typeof value !== 'string') {
        return `Trường ${field.label} không hợp lệ`;
      }
      entity[key] = value.trim();
      if (field.name === 'parentid' && editKey !== null && entity[key] === editKey) {
        return 'Chọn khoa cấp trên sai';
      }
    }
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

  for (const field of FLAG_FIELDS) {
    for (const key of matchingKeys(entity, field.name)) {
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
      if (!valid) return `${field.label} không hợp lệ`;
      if (typeof value === 'string') entity[key] = value.trim();
    }
  }

  return null;
}
