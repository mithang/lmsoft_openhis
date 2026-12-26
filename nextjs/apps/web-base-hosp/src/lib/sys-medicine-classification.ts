/**
 * dot-2437 review vòng 36 (SysMedicineClassification Phân loại
 * thuốc, A292 GetGridJson/A293 GetListSelectJson/A294 SubmitForm
 * + A471–A473 Index/Form/Details PARTIAL): Areas
 * PharmacyDrugStorage/Views/SysMedicineClassification/Form.cshtml
 * gốc bắt buộc Tên* (ypflmc) + Mã* (ypflCode) + Mã đầu chữ*
 * (py), bz Ghi chú mang class required (formValid ép dù nhãn
 * không dấu *), px Thứ tự tùy chọn, zt checkbox Hiệu lực mặc
 * định tích; HOSP.API SysMedicineClassification_SubmitForm lấy
 * khóa KeyInt(r) (keyValue/id, PInt ném lỗi khi lệch dạng), Ent
 * overlay entity cũ khi sửa, ApplyFlag zt, chỉ Require
 * ypflCode/ypflmc — không Require py/bz; repo submitForm chỉ
 * chặn trùng ypflCode/ypflmc, lưới/selector lọc zt='1' và tìm
 * theo ypflCode/ypflmc/py. UI Next required đủ Tên/Mã/py/bz
 * nhưng gọi thẳng /api/base bỏ qua UI tạo được xt_ypfl py/bz
 * null/rỗng (mất tra cứu mã đầu chữ + selector phân loại của
 * danh mục thuốc/thư viện chung), sửa explicit rỗng xóa
 * Tên/Mã/py/bz cũ, zt lạ thành "0" lặng lẽ (bản ghi biến mất
 * khỏi lưới zt='1'), px lệch dạng lọt tới Ent. BFF ép đúng form
 * gốc phía server (tiền lệ dot-2427/28/29/2433/2434/2435/2436):
 * tạo mới 4 trường bắt buộc, sửa vắng mặt giữ overlay cũ,
 * explicit rỗng/lệch dạng bị chặn; khóa sửa keyValue/id phải số
 * nguyên dương (repo chỉ sửa khi keyValue>0, rỗng = tạo mới;
 * entity.ypflId không phải khóa API); px nếu có số nguyên int32
 * (rỗng = vắng mặt); zt nếu có 1/0/true/false/on/off/bool
 * (rỗng = vắng mặt). Khóa entity khác hoa/thường vẫn nhận như
 * Ent/Newtonsoft, chuỗi trim tại chỗ. Hàm sửa payload đã
 * sanitize và trả lỗi tiếng Việt hoặc null khi hợp lệ.
 */
// dot-2742 review135 X-22: ypflCode/py mã rác fail-closed
// isBadKeyText (tier1 py khai 'text' nên lọt); ypflmc/bz tên/
// ghi chú có khoảng trắng và px/zt rỗng giữ nguyên.
import { isBadKeyText } from './alias-guard';

const TEXT_FIELDS = [
  { name: 'ypflmc', label: 'Tên', key: false },
  { name: 'ypflcode', label: 'Mã', key: true },
  { name: 'py', label: 'Mã đầu chữ', key: true },
  { name: 'bz', label: 'Ghi chú', key: false },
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

export function validateSysMedicineClassificationSubmit(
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
      return 'Bản ghi phân loại thuốc không hợp lệ';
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
      if (field.key && isBadKeyText(value.trim())) {
        return `Trường ${field.label} không hợp lệ`;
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
