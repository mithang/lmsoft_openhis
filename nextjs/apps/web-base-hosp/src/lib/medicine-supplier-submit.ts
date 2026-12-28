/**
 * dot-2471 review vòng 58 slice 2 (MedicineSupplier A396 Index/
 * A397 Form, Views/MedicineSupplier gốc): Form Tổ chức*
 * (OrganizeId select Organize/GetChildTreeSelectJson), Tên*
 * (gysmc), Mã* (gysCode, focus tạo mới tự sinh
 * HOME/GetNewFieldUniqueValue — nhóm blocked, nhập tay), Địa
 * chỉ* (Dz), Số điện thoại liên hệ* (Lxdh), Mã đầu chữ* (py),
 * Thứ tự (px text), Tùy chọn zt checkbox Hiệu lực mặc định
 * tích, Ghi chú (Bz textarea); Index tìm Tên/Mã/Mã đầu chữ,
 * Tạo mới/Sửa (không Xóa). Controller gốc chỉ kiểm
 * OrganizeId/cơ sở y tế + ép zt "true"->"1" còn lại "0" lặng
 * lẽ, không kiểm required. HOSP.API MedicineSupplier_SubmitForm
 * (BaseController.Pharmacy.cs) KeyInt(keyValue/id) + Ent overlay
 * entity cũ khi sửa + ApplyFlag zt + RequireMedicalOrg(Org(r))
 * + ForceIdentity (OrganizeId từ envelope phiên; sanitize BFF
 * bỏ OrganizeId client khai nên select Tổ chức gốc được thay
 * bằng org phiên — residual đã ghi), KHÔNG Require trường nào;
 * SysMedicineSupplierRepo chỉ chặn trùng gysCode trong cùng
 * OrganizeId (null/rỗng không khớp equality nên lọt), tạo mới
 * Insert thẳng (gysmc/gysCode/Dz/Lxdh/py null lọt xt_ypgys, mất
 * tra cứu NCC), sửa Update toàn entity (explicit rỗng xóa
 * Tên/Mã/Địa chỉ/Điện thoại/py cũ, Bz/Lxr/.../px/zt lệch dạng
 * lọt Ent/ApplyFlag thành "0" lặng lẽ, keyValue<=0 rơi nhánh
 * tạo mới của repo nhưng ApplyFlag/ForceIdentity coi là sửa).
 * UI Next required Tên/Mã/Địa chỉ/Điện thoại/py nhưng gọi thẳng
 * /api/base bỏ qua UI được. BFF ép đúng form gốc phía server
 * (tiền lệ dot-2427..2469): tạo mới Tên + Mã + Địa chỉ + Số
 * điện thoại liên hệ + Mã đầu chữ bắt buộc, sửa vắng mặt giữ
 * overlay cũ, explicit rỗng/lệch dạng 400; Bz + trường entity
 * tùy chọn còn lại (Mcsx/Srm1/Srm2/Khyh/Yhzh/Yzbm/Lxr/Email)
 * nếu có phải chuỗi (rỗng = xóa chủ đích như form gốc); px nếu
 * có số nguyên int32 (rỗng = vắng mặt); zt nếu có
 * 1/0/true/false/on/off/bool (rỗng = vắng mặt). Khóa sửa
 * keyValue/id (KeyInt ưu tiên keyValue, ExtraToken không phân
 * biệt hoa/thường nên quét cả khóa khác case; hai khóa lệch
 * nhau = mơ hồ, chặn), phải số nguyên dương int32 (chuỗi số
 * hoặc số JSON như PInt gốc), entity.gysId nếu có phải khớp
 * khóa sửa và không được có khi tạo mới (UI sửa gửi gysId =
 * editingId). Khóa entity khác hoa/thường vẫn nhận như Ent/
 * Newtonsoft, chuỗi trim tại chỗ. Hàm sửa payload đã sanitize
 * và trả lỗi tiếng Việt hoặc null khi hợp lệ.
 * dot-2736 review134 X-22: gysCode/py mã rác (whitespace nội bộ/
 * phẩy/ẩn/bidi/fullwidth/hỏng) fail-closed isBadKeyText (tier1
 * py khai 'text' nên lọt); tên/địa chỉ/điện thoại có khoảng
 * trắng và xóa-chủ-đích trường tùy chọn rỗng giữ nguyên.
 * dot-2835 review150 X-22/X-23: Yhzh số tài khoản ngân hàng +
 * Yzbm mã bưu chính (mã định danh thanh toán/bưu chính) key-
 * check isBadKeyText như gysCode/py, nhãn lỗi tiếng Việt;
 * Khyh tên ngân hàng khoảng trắng hợp lệ giữ text; rỗng
 * explicit vẫn xóa chủ đích. Mcsx/Srm1/Srm2 không nhãn/nơi
 * dùng gốc nên giữ residual, không bịa nghĩa.
 */
import { isBadKeyText } from './alias-guard';

const REQUIRED_FIELDS = [
  { name: 'gysmc', label: 'Tên', key: false },
  { name: 'gyscode', label: 'Mã', key: true },
  { name: 'dz', label: 'Địa chỉ', key: false },
  { name: 'lxdh', label: 'Số điện thoại liên hệ', key: false },
  { name: 'py', label: 'Mã đầu chữ', key: true },
] as const;

const OPTIONAL_STRING_FIELDS = [
  { name: 'bz', label: 'Ghi chú', key: false },
  { name: 'mcsx', label: 'Mcsx', key: false },
  { name: 'srm1', label: 'Srm1', key: false },
  { name: 'srm2', label: 'Srm2', key: false },
  { name: 'khyh', label: 'Ngân hàng mở tài khoản', key: false },
  { name: 'yhzh', label: 'Số tài khoản ngân hàng', key: true },
  { name: 'yzbm', label: 'Mã bưu chính', key: true },
  { name: 'lxr', label: 'Người liên hệ', key: false },
  { name: 'email', label: 'Email', key: false },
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

/** Số nguyên dương int32 từ chuỗi số/số JSON như PInt gốc, else null. */
function positiveInt(value: unknown): number | null {
  const n =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && /^[+-]?\d+$/.test(value.trim())
        ? Number(value.trim())
        : Number.NaN;
  return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : null;
}

/**
 * dot-3052 pilot live vòng 41: đọc nhà cung cấp thuốc chưa có
 * validator phía BFF nên GetFormJson keyValue không phải số lọt
 * tới HOSP.API KeyInt và trả 502 thay vì 400 fail-closed như các
 * GetFormJson họ khác. Ép khóa số nguyên dương int32 (alias
 * keyValue/id lệch nhau = mơ hồ, chặn) cho form và
 * keyword/page/rows đúng dạng cho lưới; chỉ sửa payload đã
 * sanitize, trả lỗi tiếng Việt hoặc null khi hợp lệ.
 */
export function validateMedicineSupplierRead(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  if (action === 'MedicineSupplier_GetFormJson') {
    let key: number | null = null;
    for (const keyName of ['keyvalue', 'id'] as const) {
      for (const k of matchingKeys(payload, keyName)) {
        const value = payload[k];
        if (typeof value === 'string' && value.trim() === '') continue;
        const parsed = positiveInt(value);
        if (parsed === null || (key !== null && key !== parsed)) {
          return 'Bản ghi nhà cung cấp thuốc không hợp lệ';
        }
        if (typeof value === 'string') payload[k] = value.trim();
        key = parsed;
      }
    }
    return key === null ? 'Bản ghi nhà cung cấp thuốc không hợp lệ' : null;
  }
  if (action === 'MedicineSupplier_GetGridJson') {
    for (const k of matchingKeys(payload, 'keyword')) {
      const value = payload[k];
      if (typeof value !== 'string') {
        return 'Từ khóa tìm kiếm không hợp lệ';
      }
      payload[k] = value.trim();
    }
    for (const keyName of ['page', 'rows'] as const) {
      for (const k of matchingKeys(payload, keyName)) {
        if (positiveInt(payload[k]) === null) {
          return keyName === 'page'
            ? 'Số trang không hợp lệ'
            : 'Số dòng mỗi trang không hợp lệ';
        }
      }
    }
    return null;
  }
  return null;
}

export function validateMedicineSupplierSubmit(
  payload: Record<string, unknown>,
): string | null {
  let editKey: number | null = null;
  for (const keyName of ['keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') continue;
      const parsed = positiveInt(value);
      if (parsed === null) {
        return 'Bản ghi nhà cung cấp thuốc không hợp lệ';
      }
      if (typeof value === 'string') payload[key] = value.trim();
      if (editKey !== null && editKey !== parsed) {
        return 'Bản ghi nhà cung cấp thuốc không hợp lệ';
      }
      editKey = parsed;
    }
  }
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên';
  }

  for (const key of matchingKeys(entity, 'gysid')) {
    const parsed = positiveInt(entity[key]);
    if (parsed === null || !isEdit || parsed !== editKey) {
      return 'Bản ghi nhà cung cấp thuốc không hợp lệ';
    }
    entity[key] = parsed;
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
      if (field.key && isBadKeyText(value.trim())) {
        return `Trường ${field.label} không hợp lệ`;
      }
      entity[key] = value.trim();
    }
  }

  for (const field of OPTIONAL_STRING_FIELDS) {
    for (const key of matchingKeys(entity, field.name)) {
      const value = entity[key];
      if (typeof value !== 'string') {
        return `Trường ${field.label} không hợp lệ`;
      }
      if (field.key && value.trim() !== '' && isBadKeyText(value.trim())) {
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
