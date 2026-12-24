/**
 * dot-2451 review vòng 51 (SysTCMSyndrome A490 Index/A491 Form
 * view thật root Views/SysTCMSyndrome + Areas/Settlement):
 * Form gốc Tổ chức* (OrganizeId select cây tổ chức), Tên*
 * (zhmc), Mã* (zhCode), Mã đầu chữ* (py, tự suy từ Tên), Mã
 * Wubi (wb), Thứ tự (px text), Trạng thái zt checkbox Hiệu lực
 * mặc định tích; Index tìm Tên/Mã/Mã đầu chữ, Tạo mới/Sửa
 * (không Xóa), sửa chặn khi AllowEdit toggle-off (OrganizeId
 * '*'/rỗng). Controller gốc chỉ ép OrganizeId là cơ sở y tế +
 * zt "true"->"1" còn lại "0" lặng lẽ, không kiểm required.
 * HOSP.API SysTCMSyndrome_SubmitForm (BaseController.Catalog.cs)
 * KeyInt(keyValue/id) + Ent overlay entity cũ khi sửa +
 * ApplyFlag zt + ForceIdentity (OrganizeId từ envelope phiên;
 * sanitize BFF bỏ OrganizeId client khai nên select Tổ chức gốc
 * được thay bằng org phiên — residual đã ghi) + IsMedical
 * Organize, KHÔNG Require trường nào; SysTCMSyndromeRepo chỉ
 * chặn trùng zhCode (null/rỗng không khớp equality nên lọt),
 * tạo mới Insert thẳng (zhmc/zhCode/py null lọt xt_zyzh, mất
 * tra cứu chứng hậu), sửa Update toàn entity (explicit rỗng
 * xóa Tên/Mã/Mã đầu chữ cũ, wb/px/zt lệch dạng lọt Ent/
 * ApplyFlag thành "0" lặng lẽ, keyValue<=0 rơi nhánh tạo mới
 * của repo nhưng ApplyFlag/ForceIdentity coi là sửa). UI Next
 * required Tên/Mã/Mã đầu chữ nhưng gọi thẳng bỏ qua UI được.
 * BFF ép đúng form gốc phía server (tiền lệ dot-2427..2450):
 * tạo mới Tên + Mã + Mã đầu chữ bắt buộc, sửa vắng mặt giữ
 * overlay cũ, explicit rỗng/lệch dạng 400; wb nếu có phải
 * chuỗi (rỗng = xóa chủ đích như form gốc); px nếu có số
 * nguyên int32 (rỗng = vắng mặt); zt nếu có
 * 1/0/true/false/on/off/bool (rỗng = vắng mặt). Khóa sửa
 * keyValue/id (KeyInt ưu tiên keyValue, ExtraToken không phân
 * biệt hoa/thường nên quét cả khóa khác case; hai khóa lệch
 * nhau = mơ hồ, chặn), phải số nguyên dương int32 (chuỗi số
 * hoặc số JSON như PInt gốc), entity.zhId nếu có phải khớp
 * khóa sửa và không được có khi tạo mới (UI sửa gửi zhId =
 * editingId). Khóa entity khác hoa/thường vẫn nhận như Ent/
 * Newtonsoft, chuỗi trim tại chỗ. Hàm sửa payload đã sanitize
 * và trả lỗi tiếng Việt hoặc null khi hợp lệ.
 */
const REQUIRED_FIELDS = [
  { name: 'zhmc', label: 'Tên' },
  { name: 'zhcode', label: 'Mã' },
  { name: 'py', label: 'Mã đầu chữ' },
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

export function validateSysTCMSyndromeSubmit(
  payload: Record<string, unknown>,
): string | null {
  let editKey: number | null = null;
  for (const keyName of ['keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') continue;
      const parsed = positiveInt(value);
      if (parsed === null) {
        return 'Bản ghi chứng hậu Đông y không hợp lệ';
      }
      if (typeof value === 'string') payload[key] = value.trim();
      if (editKey !== null && editKey !== parsed) {
        return 'Bản ghi chứng hậu Đông y không hợp lệ';
      }
      editKey = parsed;
    }
  }
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên';
  }

  for (const key of matchingKeys(entity, 'zhid')) {
    const parsed = positiveInt(entity[key]);
    if (parsed === null || !isEdit || parsed !== editKey) {
      return 'Bản ghi chứng hậu Đông y không hợp lệ';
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
      entity[key] = value.trim();
    }
  }

  for (const key of matchingKeys(entity, 'wb')) {
    const value = entity[key];
    if (typeof value !== 'string') {
      return 'Trường Mã Wubi không hợp lệ';
    }
    entity[key] = value.trim();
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
