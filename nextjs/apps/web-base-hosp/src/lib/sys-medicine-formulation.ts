/**
 * dot-2435 review vòng 34 (SysMedicineFormulation Dạng bào chế,
 * A297/A474-A476 PARTIAL + A300 GetGridJson/A302 SubmitForm):
 * Areas PharmacyDrugStorage/Views/SysMedicineFormulation/Form.cshtml
 * gốc bắt buộc Tên* (jxmc) + Mã* (jxCode) + Mã đầu chữ* (py), px
 * Thứ tự tùy chọn, zt checkbox Hiệu lực mặc định tích. Controller
 * gốc chỉ ép zt "true"->"1" còn lại "0" lặng lẽ; HOSP.API
 * SysMedicineFormulation_SubmitForm lấy khóa KeyInt(r)
 * (keyValue/id, PInt ném lỗi khi lệch dạng), Ent overlay entity cũ
 * khi sửa, ApplyFlag zt, Require jxCode/jxmc — nhưng không Require
 * py; repo chỉ chặn trùng jxCode/jxmc. UI Next required đủ 3
 * trường nhưng gọi thẳng /api/base bỏ qua UI tạo được xt_ypjx py
 * null/rỗng (mất tra cứu mã đầu chữ), sửa explicit rỗng xóa
 * tên/mã/py cũ, zt lạ thành "0" lặng lẽ (lưới gốc chỉ hiện zt='1'
 * nên bản ghi tắt biến mất), px lệch dạng lọt tới Ent. BFF ép đúng
 * form gốc phía server (tiền lệ dot-2427/28/29/2433/2434): tạo mới
 * 3 trường bắt buộc, sửa vắng mặt giữ overlay cũ, explicit
 * rỗng/lệch dạng bị chặn; khóa sửa keyValue/id phải số nguyên
 * dương (repo chỉ sửa khi keyValue>0, rỗng = tạo mới; entity.jxId
 * không phải khóa API); px nếu có số nguyên int32 (rỗng = vắng
 * mặt); zt nếu có 1/0/true/false/on/off/bool (rỗng = vắng mặt).
 * Khóa entity khác hoa/thường vẫn nhận như Ent/Newtonsoft, chuỗi
 * trim tại chỗ. Hàm sửa payload đã sanitize và trả lỗi tiếng Việt
 * hoặc null khi hợp lệ.
 */
const TEXT_FIELDS = [
  { name: 'jxmc', label: 'Tên' },
  { name: 'jxcode', label: 'Mã' },
  { name: 'py', label: 'Mã đầu chữ' },
] as const;

const FLAG_VALUES = new Set(['1', '0', 'true', 'false', 'on', 'off']);

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function matchingKeys(
  entity: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(entity).filter((k) => k.toLowerCase() === lowerName);
}

export function validateSysMedicineFormulationSubmit(
  payload: Record<string, unknown>,
): string | null {
  let isEdit = false;
  for (const keyName of ['keyValue', 'id'] as const) {
    const value = payload[keyName];
    if (value === undefined) continue;
    if (typeof value === 'string' && value.trim() === '') continue;
    const key =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && /^-?\d+$/.test(value.trim())
          ? Number(value.trim())
          : Number.NaN;
    if (!Number.isInteger(key) || key <= 0 || key > 2147483647) {
      return 'Bản ghi dạng bào chế không hợp lệ';
    }
    isEdit = true;
  }

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên';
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
