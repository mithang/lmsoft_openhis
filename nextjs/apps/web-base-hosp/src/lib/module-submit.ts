/**
 * dot-2441 review vòng 40 (Module/ModuleButton, A101–A105 +
 * A111–A113 PASS tĩnh + A399–A404 Index/Form/Details kế thừa có
 * view thật): Views/Module/Form.cshtml gốc bắt buộc Tên* (Name
 * class required) + Mục tiêu* (Target select required:
 * expand/iframe/open/blank), ParentId/EnName/UrlAddress/Icon/px/
 * Description tùy chọn, zt checkbox Hiệu lực. Views/ModuleButton/
 * Form.cshtml bắt buộc Tên* + Mã* (Code), luôn gửi
 * ModuleId=moduleId query, UrlAddress/px/Description tùy chọn, zt
 * checkbox. HOSP.API Module_SubmitForm/ModuleButton_SubmitForm
 * (BaseController.Sys.cs) lấy khóa Key(r) (keyValue/id top-level),
 * Ent overlay entity cũ khi sửa, ApplyFlag zt, ForceIdentity —
 * nhưng KHÔNG Require trường nào; SysModuleDmnService.SubmitForm/
 * ModuleButtonSubmitForm insert thẳng (tạo nút còn tự cấp
 * Sys_OrganizeAuthorize cho top org). Gọi thẳng /api/base bỏ qua
 * UI được: tạo menu không tên/Target lạ (menu động vỡ/ẩn), nút
 * không tên/mã/ModuleId mồ côi, sửa explicit rỗng xóa Name/Code
 * cũ, zt lạ thành "0" lặng lẽ, px lệch dạng lọt tới Ent. UI Next
 * (menu BaseCrudClient required Name/Target; nut-chuc-nang
 * validateButtonForm + ModuleId menu đã chọn) luôn gửi đủ nhưng
 * BFF phải ép phía server (tiền lệ dot-2427..2440): tạo mới ép
 * required, sửa vắng mặt giữ overlay cũ, explicit rỗng/lệch dạng
 * 400; Target chỉ nhận 4 giá trị gốc; trường text tùy chọn phải
 * chuỗi (rỗng = xóa chủ đích như form gốc); khóa sửa keyValue/id
 * phải chuỗi không trắng (entity.Id không phải khóa API); px nếu
 * có số nguyên int32 (rỗng = vắng mặt); zt nếu có
 * 1/0/true/false/on/off/bool (rỗng = vắng mặt). Khóa entity khác
 * hoa/thường vẫn nhận như Ent/Newtonsoft, chuỗi trim tại chỗ. Hàm
 * sửa payload đã sanitize và trả lỗi tiếng Việt hoặc null khi
 * hợp lệ.
 */
const FLAG_VALUES = new Set(['1', '0', 'true', 'false', 'on', 'off']);
const TARGET_VALUES = new Set(['expand', 'iframe', 'open', 'blank']);

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function matchingKeys(
  entity: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(entity).filter((k) => k.toLowerCase() === lowerName);
}

interface FieldSpec {
  name: string;
  label: string;
  requiredOnCreate?: boolean;
  allowed?: ReadonlySet<string>;
}

function validateModuleFamilySubmit(
  payload: Record<string, unknown>,
  recordLabel: string,
  fields: readonly FieldSpec[],
): string | null {
  let isEdit = false;
  for (const keyName of ['keyValue', 'id'] as const) {
    const value = payload[keyName];
    if (value === undefined) continue;
    if (typeof value === 'string' && value.trim() === '') continue;
    if (typeof value !== 'string') {
      return `Bản ghi ${recordLabel} không hợp lệ`;
    }
    payload[keyName] = value.trim();
    isEdit = true;
  }

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    const first = fields.find((f) => f.requiredOnCreate);
    return `Vui lòng nhập ${first?.label ?? 'Tên'}`;
  }

  for (const field of fields) {
    const keys = matchingKeys(entity, field.name);
    if (keys.length === 0) {
      if (field.requiredOnCreate && !isEdit) {
        return `Vui lòng nhập ${field.label}`;
      }
      continue;
    }
    for (const key of keys) {
      const value = entity[key];
      if (typeof value !== 'string') {
        return field.requiredOnCreate
          ? `Vui lòng nhập ${field.label}`
          : `Trường ${field.label} không hợp lệ`;
      }
      const trimmed = value.trim();
      if (trimmed === '' && field.requiredOnCreate) {
        return `Vui lòng nhập ${field.label}`;
      }
      if (field.allowed && !field.allowed.has(trimmed)) {
        return `Trường ${field.label} không hợp lệ`;
      }
      entity[key] = trimmed;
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

export function validateModuleSubmit(
  payload: Record<string, unknown>,
): string | null {
  return validateModuleFamilySubmit(payload, 'menu', [
    { name: 'name', label: 'Tên', requiredOnCreate: true },
    {
      name: 'target',
      label: 'Mục tiêu',
      requiredOnCreate: true,
      allowed: TARGET_VALUES,
    },
    { name: 'parentid', label: 'Menu cha' },
    { name: 'enname', label: 'Menu tiếng Anh' },
    { name: 'urladdress', label: 'Kết nối' },
    { name: 'icon', label: 'Biểu tượng' },
    { name: 'description', label: 'Mô tả' },
  ]);
}

export function validateModuleButtonSubmit(
  payload: Record<string, unknown>,
): string | null {
  return validateModuleFamilySubmit(payload, 'nút chức năng', [
    { name: 'moduleid', label: 'Menu', requiredOnCreate: true },
    { name: 'name', label: 'Tên', requiredOnCreate: true },
    { name: 'code', label: 'Mã', requiredOnCreate: true },
    { name: 'urladdress', label: 'Kết nối' },
    { name: 'description', label: 'Mô tả' },
  ]);
}
