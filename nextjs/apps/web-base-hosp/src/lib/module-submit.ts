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
 * dot-2588 review97 A403 ModuleButton/Form: validator từng nhận
 * px âm (UI/parser lưới dot-2586 chặn px<0 nên ghi thẳng BFF
 * tạo dòng làm lưới/form ném MALFORMED), khóa trùng khác hoa/
 * thường lệch giá trị + keyValue/id lệch nhau mơ hồ theo thứ tự
 * khóa (Ent/Key lấy một bên), entity kèm Id/IsOpenToOrg/trường
 * lạ lọt tới API; nay px nút >=0, trùng lệch chặn, entity nút
 * chỉ giữ trường Form.cshtml gốc (Module giữ nguyên phạm vi).
 */
import { isBadKeyText } from './alias-guard';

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
  /** dot-2597: trường Id bản ghi — không '*'/phẩy/khoảng trắng/>200. */
  strictId?: boolean;
  /** dot-2806: FK cây ParentId key-check isBadKeyText như strict
   * 'fk' (rỗng = về gốc giữ nguyên, không thêm chặn '*'). */
  keyText?: boolean;
}

interface FamilyOptions {
  /** px tối thiểu (nút chức năng 0 như UI/parser lưới dot-2586). */
  pxMin?: number;
  /** dot-2597: keyValue sửa chuẩn Id (chỉ họ nút, phạm vi A403). */
  strictKey?: boolean;
  /** Khóa entity form gốc (chữ thường); ngoài tập bị cắt. */
  allowedEntityKeys?: ReadonlySet<string>;
}

function validateModuleFamilySubmit(
  payload: Record<string, unknown>,
  recordLabel: string,
  fields: readonly FieldSpec[],
  options: FamilyOptions = {},
): string | null {
  let isEdit = false;
  let editKey: string | null = null;
  for (const keyName of ['keyValue', 'id'] as const) {
    const value = payload[keyName];
    if (value === undefined) continue;
    if (typeof value === 'string' && value.trim() === '') continue;
    if (typeof value !== 'string') {
      return `Bản ghi ${recordLabel} không hợp lệ`;
    }
    payload[keyName] = value.trim();
    if (
      options.strictKey &&
      (payload[keyName] === '*' ||
        (payload[keyName] as string).length > 200 ||
        // dot-2706 review129: khóa ẩn/fullwidth như core strict.
        isBadKeyText(payload[keyName] as string))
    ) {
      return `Bản ghi ${recordLabel} không hợp lệ`;
    }
    // dot-2588: keyValue/id lệch nhau là mơ hồ bản ghi sửa
    // (Key(r) phía API lấy một bên theo thứ tự) — chặn.
    if (editKey !== null && editKey !== payload[keyName]) {
      return `Bản ghi ${recordLabel} không hợp lệ`;
    }
    editKey = payload[keyName] as string;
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
    let seenValue: string | null = null;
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
      if (field.keyText && trimmed !== '' && isBadKeyText(trimmed)) {
        return `Trường ${field.label} không hợp lệ`;
      }
      if (
        field.strictId &&
        (trimmed === '*' ||
          trimmed.length > 200 ||
          // dot-2706 review129: ModuleId ẩn/fullwidth mồ côi.
          isBadKeyText(trimmed))
      ) {
        return `Trường ${field.label} không hợp lệ`;
      }
      // dot-2588: Name/name lệch giá trị mơ hồ theo thứ tự khóa
      // khi Ent bind không phân biệt hoa/thường — chặn.
      if (seenValue !== null && seenValue !== trimmed) {
        return `Trường ${field.label} không hợp lệ`;
      }
      seenValue = trimmed;
      entity[key] = trimmed;
    }
  }

  let seenPx: number | null = null;
  let seenPxClear = false;
  for (const key of matchingKeys(entity, 'px')) {
    const value = entity[key];
    // dot-2864 (review155 A403): px nút null/rỗng = xóa tường
    // minh như Form.cshtml (Ent overlay null xóa px cũ); menu
    // giữ semantics vắng mặt cũ. Null cạnh giá trị thật mơ hồ.
    if (
      options.pxMin !== undefined &&
      (value === null || (typeof value === 'string' && value.trim() === ''))
    ) {
      if (seenPx !== null) return 'Trường Thứ tự phải là số nguyên không âm';
      seenPxClear = true;
      entity[key] = null;
      continue;
    }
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
    if (
      !Number.isInteger(px) ||
      px < (options.pxMin ?? -2147483648) ||
      px > 2147483647
    ) {
      return options.pxMin !== undefined
        ? 'Trường Thứ tự phải là số nguyên không âm'
        : 'Trường Thứ tự phải là số nguyên';
    }
    if (seenPxClear || (seenPx !== null && seenPx !== px)) {
      return options.pxMin !== undefined
        ? 'Trường Thứ tự phải là số nguyên không âm'
        : 'Trường Thứ tự phải là số nguyên';
    }
    seenPx = px;
    entity[key] = px;
  }

  let seenZt: boolean | null = null;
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
    const on =
      value === true ||
      value === 1 ||
      (typeof value === 'string' &&
        ['1', 'true', 'on'].includes(value.trim().toLowerCase()));
    if (seenZt !== null && seenZt !== on) {
      return 'Trạng thái Hiệu lực không hợp lệ';
    }
    seenZt = on;
    if (typeof value === 'string') entity[key] = value.trim();
  }

  // dot-2588: cắt Id/IsOpenToOrg/audit/trường lạ khỏi entity nút
  // (audit toàn cục đã cắt, đây là allowlist form gốc tường minh).
  if (options.allowedEntityKeys) {
    for (const key of Object.keys(entity)) {
      if (!options.allowedEntityKeys.has(key.toLowerCase())) {
        delete entity[key];
      }
    }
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
    { name: 'parentid', label: 'Menu cha', keyText: true },
    { name: 'enname', label: 'Menu tiếng Anh' },
    { name: 'urladdress', label: 'Kết nối' },
    { name: 'icon', label: 'Biểu tượng' },
    { name: 'description', label: 'Mô tả' },
  ]);
}

export function validateModuleButtonSubmit(
  payload: Record<string, unknown>,
): string | null {
  return validateModuleFamilySubmit(
    payload,
    'nút chức năng',
    [
      // dot-2597 (A403): ModuleId='*'/phẩy tạo nút mồ côi wildcard
      // không thuộc menu nào, lưới theo moduleId thật không thấy.
      { name: 'moduleid', label: 'Menu', requiredOnCreate: true, strictId: true },
      { name: 'name', label: 'Tên', requiredOnCreate: true },
      { name: 'code', label: 'Mã', requiredOnCreate: true, keyText: true }, // dot-2847
      { name: 'urladdress', label: 'Kết nối' },
      { name: 'description', label: 'Mô tả' },
    ],
    {
      pxMin: 0,
      strictKey: true,
      allowedEntityKeys: new Set([
        'moduleid',
        'name',
        'code',
        'urladdress',
        'px',
        'zt',
        'description',
      ]),
    },
  );
}
