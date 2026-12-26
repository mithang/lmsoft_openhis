/**
 * dot-2439 review vòng 38 (SysNation Dân tộc A318–A320 +
 * SysNationality Quốc tịch A321–A323 PASS tĩnh, A484–A489
 * Index/Form/Details PARTIAL): Form gốc Areas/Sys/Views/
 * SysNation|SysNationality/Form.cshtml bắt buộc Tên*
 * (mzmc/gjmc) + Mã* (mzCode/gjCode, tự sinh
 * GetNewFieldUniqueValue khi thêm — nhóm BLOCKED, không đụng)
 * + Mã đầu chữ* (py, tự sinh toShouPin từ Tên), px Thứ tự tùy
 * chọn, zt checkbox Hiệu lực mặc định tích; Index gốc chỉ Tạo
 * mới/Sửa. Controller gốc zt "true"->"1" còn lại "0" lặng lẽ,
 * không kiểm required. HOSP.API SysNation/SysNationality_
 * SubmitForm (BaseController.Catalog.cs) khóa KeyInt(r)
 * (keyValue/id), Ent overlay entity cũ khi sửa, ApplyFlag zt,
 * KHÔNG Require trường nào; repo SubmitForm chỉ chặn trùng
 * mzCode/gjCode, GetList select * xt_mz/xt_gj tìm theo
 * Code/mc (không lọc zt). UI Next required đủ Tên/Mã/py nhưng
 * gọi thẳng /api/base bỏ qua UI tạo được bản ghi Tên/Mã/py
 * null/rỗng (mất tra cứu selector dân tộc/quốc tịch bệnh
 * nhân), sửa explicit rỗng xóa Tên/Mã/py cũ, zt lạ thành "0"
 * lặng lẽ, px lệch dạng lọt tới Ent. BFF ép đúng form gốc phía
 * server (tiền lệ dot-2427..2438): tạo mới 3 trường bắt buộc,
 * sửa vắng mặt giữ overlay cũ, explicit rỗng/lệch dạng 400;
 * khóa sửa keyValue/id số nguyên dương (repo chỉ sửa khi
 * keyValue>0, rỗng = tạo mới; entity.mzId/gjId không phải khóa
 * API); px nếu có số nguyên int32 (rỗng = vắng mặt); zt nếu có
 * 1/0/true/false/on/off/bool (rỗng = vắng mặt). Khóa entity
 * khác hoa/thường vẫn nhận như Ent/Newtonsoft, chuỗi trim tại
 * chỗ. Hàm sửa payload đã sanitize và trả lỗi tiếng Việt hoặc
 * null khi hợp lệ.
 */
// dot-2748 review136 X-22: mzCode/gjCode/py mã rác fail-closed
// isBadKeyText (tier1 py khai 'text' nên lọt); tên khoảng
// trắng và px/zt rỗng giữ nguyên.
import { isBadKeyText } from './alias-guard';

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

function validateSubmit(
  payload: Record<string, unknown>,
  recordLabel: string,
  textFields: readonly { name: string; label: string; key: boolean }[],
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
      return `Bản ghi ${recordLabel} không hợp lệ`;
    }
    isEdit = true;
  }

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên';
  }

  for (const field of textFields) {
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

export function validateSysNationSubmit(
  payload: Record<string, unknown>,
): string | null {
  return validateSubmit(payload, 'dân tộc', [
    { name: 'mzmc', label: 'Tên', key: false },
    { name: 'mzcode', label: 'Mã', key: true },
    { name: 'py', label: 'Mã đầu chữ', key: true },
  ]);
}

export function validateSysNationalitySubmit(
  payload: Record<string, unknown>,
): string | null {
  return validateSubmit(payload, 'quốc tịch', [
    { name: 'gjmc', label: 'Tên', key: false },
    { name: 'gjcode', label: 'Mã', key: true },
    { name: 'py', label: 'Mã đầu chữ', key: true },
  ]);
}
