/**
 * dot-2485 review vòng 62 slice 3 (SysChargeCategoryTypeRelation
 * A446 Index/A447 Form, Views gốc thật; A448 Details route kế
 * thừa chờ user ký, không đụng): Form gốc Tổ chức* (OrganizeId
 * select cây tổ chức) + Loại* (Type select từ điển
 * ChargeCateType qua ItemsData/GetSelectJson) + Nhóm thu phí
 * lớn* (dlCode select ChargeCategory/GetTreeSelectJson theo tổ
 * chức đã chọn) + Thứ tự (px text) + Trạng thái zt checkbox
 * Hiệu lực mặc định tích; Index chỉ Tạo mới/Sửa, tìm "Mã
 * loại/Mã nhóm lớn", cột Loại/Tên loại (formatter 10 mã
 * ChargeCateType)/Mã nhóm lớn/Tên nhóm lớn/Hiệu lực/audit/Thứ
 * tự. Controller gốc ép zt "true"->"1" còn lại "0", chỉ kiểm
 * OrganizeId là cơ sở y tế, không kiểm required. HOSP.API
 * SysChargeCategoryTypeRelation_SubmitForm
 * (BaseController.Settlement.cs) Key(keyValue/id) + Ent overlay
 * entity cũ khi sửa + ApplyFlag zt + RequireMedicalOrg +
 * ForceIdentity (OrganizeId từ envelope phiên; sanitize BFF bỏ
 * OrganizeId client khai nên select Tổ chức gốc được thay bằng
 * org phiên — residual), KHÔNG Require trường nào; repo
 * SubmitForm insert/update thẳng xt_sfdl_lx, không chặn trùng
 * (Type, dlCode) — gọi thẳng /api/base tạo quan hệ Loại/Nhóm
 * null (lưới left join xt_sfdl cho dlmc null, formatter Tên
 * loại rỗng), sửa explicit rỗng xóa Type/dlCode cũ, px/zt lệch
 * dạng lọt Ent/ApplyFlag thành "0" lặng lẽ, keyValue lệch
 * entity.Id thì repo ghi Id = keyValue đè bản ghi khác. UI
 * Next required nhưng gọi thẳng bỏ qua UI được. BFF ép đúng
 * form gốc phía server (tiền lệ dot-2427..2482): tạo mới
 * Loại/Nhóm thu phí lớn bắt buộc (không ép enum Type vì danh
 * mục ChargeCateType do từ điển DB quyết, formatter Index chỉ
 * là nhãn hiển thị 10 mã), sửa vắng mặt giữ overlay cũ,
 * explicit rỗng/lệch dạng 400; px nếu có số nguyên int32 (rỗng
 * = vắng mặt); zt nếu có 1/0/true/false/on/off/bool (rỗng =
 * vắng mặt). Khóa sửa keyValue/id (Key ưu tiên keyValue,
 * ExtraToken không phân biệt hoa/thường nên quét cả khóa khác
 * case; hai khóa lệch nhau = mơ hồ, chặn) phải chuỗi không
 * rỗng, entity.Id nếu có phải khớp khóa sửa và không được có
 * khi tạo mới (UI sửa gửi Id = editingId). Khóa entity khác
 * hoa/thường vẫn nhận như Ent/Newtonsoft, chuỗi trim tại chỗ.
 * Hàm sửa payload đã sanitize và trả lỗi tiếng Việt hoặc null
 * khi hợp lệ.
 */
import { isBadKeyText } from './alias-guard';

const REQUIRED_FIELDS = [
  { name: 'type', label: 'Loại', key: true }, // dot-2824 dict ChargeCateType
  // dot-2874 review156: dlCode select FK ChargeCategory, key-check
  // như Type dot-2824 (trước key:false mã rác qua tier1).
  { name: 'dlcode', label: 'Nhóm thu phí lớn', key: true },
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

export function validateSysChargeCategoryTypeRelationSubmit(
  payload: Record<string, unknown>,
): string | null {
  let editKey: string | null = null;
  for (const keyName of ['keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') continue;
      if (typeof value !== 'string') {
        return 'Bản ghi quan hệ loại phí không hợp lệ';
      }
      const trimmed = value.trim();
      payload[key] = trimmed;
      if (editKey !== null && editKey !== trimmed) {
        return 'Bản ghi quan hệ loại phí không hợp lệ';
      }
      editKey = trimmed;
    }
  }
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Loại';
  }

  for (const key of matchingKeys(entity, 'id')) {
    const value = entity[key];
    if (
      typeof value !== 'string' ||
      value.trim() === '' ||
      !isEdit ||
      value.trim() !== editKey
    ) {
      return 'Bản ghi quan hệ loại phí không hợp lệ';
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
      if (
        typeof value !== 'string' ||
        value.trim() === '' ||
        (field.key && isBadKeyText(value.trim()))
      ) {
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
