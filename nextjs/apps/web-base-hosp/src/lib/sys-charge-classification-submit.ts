/**
 * dot-2462 review vòng 55 (SysChargeClassification A449 Index/
 * A450 Form, Views/SysChargeClassification gốc): Form Tổ chức*
 * (OrganizeId select cây tổ chức), Mã phân loại* (flCode), Tên
 * phân loại* (flmc), Phân loại cấp trên (ParentId select
 * GetTreeSelectJson treeidFieldName=Id theo tổ chức), Mã đầu chữ
 * (py, nhãn gốc Pinyin), Thứ tự (px text), Trạng thái zt checkbox Hiệu lực mặc
 * định tích; Index tree-grid tìm Tên phân loại/Mã phân loại,
 * Tạo phân loại mới/Sửa phân loại (không Xóa), cột Mã phân
 * loại/Tên phân loại/Thứ tự/Hiệu lực/Người tạo/Thời gian
 * tạo. Controller gốc ép zt "true"->"1" còn lại "0", chặn
 * OrganizeId rỗng/có cơ sở cấp dưới, không kiểm required mã/
 * tên/tự-làm-cha. HOSP.API SysChargeClassification_SubmitForm
 * (BaseController.Settlement.cs) KeyInt(keyValue/id) + Ent
 * overlay entity cũ khi sửa + ApplyFlag zt + chặn org có cấp
 * dưới + ForceIdentity (OrganizeId từ envelope phiên; sanitize
 * BFF bỏ OrganizeId client khai nên select Tổ chức gốc được
 * thay bằng org phiên — residual đã ghi), KHÔNG Require trường
 * nào; SysChargeClassificationRepo chỉ chặn trùng flCode trong
 * cùng OrganizeId (null/rỗng không khớp equality nên lọt), tạo
 * mới Insert thẳng (flCode/flmc null lọt xt_sffl, ParentId tự
 * trỏ chính nó tạo vòng cây làm tree-grid/select mất nút), sửa
 * Update toàn entity (explicit rỗng xóa Mã/Tên cũ, py/
 * ParentId/px/zt lệch dạng lọt Ent/ApplyFlag thành "0" lặng
 * lẽ, keyValue<=0 rơi nhánh tạo mới của repo nhưng ApplyFlag/
 * ForceIdentity coi là sửa). UI Next required Mã/Tên nhưng gọi
 * thẳng bỏ qua UI được, select Cấp trên còn chứa chính bản ghi
 * đang sửa (zt="1"). BFF ép đúng form gốc phía server (tiền lệ
 * dot-2427..2460): tạo mới Mã phân loại + Tên phân loại bắt
 * buộc, sửa vắng mặt giữ overlay cũ, explicit rỗng/lệch dạng
 * 400; ParentId nếu có phải số nguyên dương int32 (chuỗi số
 * hoặc số JSON như PInt gốc; rỗng/"0" = vắng mặt vì BaseCrud
 * bỏ field rỗng, xóa cấp trên qua UI chưa được — residual) và
 * không bằng khóa sửa/entity.flId (tự-làm-cha); py nếu có phải
 * chuỗi (rỗng = xóa chủ đích như form gốc); px nếu có số
 * nguyên int32 (rỗng = vắng mặt); zt nếu có
 * 1/0/true/false/on/off/bool (rỗng = vắng mặt). Khóa sửa
 * keyValue/id (KeyInt ưu tiên keyValue, ExtraToken không phân
 * biệt hoa/thường nên quét cả khóa khác case; hai khóa lệch
 * nhau = mơ hồ, chặn), phải số nguyên dương int32, entity.flId
 * nếu có phải khớp khóa sửa và không được có khi tạo mới (UI
 * sửa gửi flId = editingId). Khóa entity khác hoa/thường vẫn
 * nhận như Ent/Newtonsoft, chuỗi trim tại chỗ. Hàm sửa payload
 * đã sanitize và trả lỗi tiếng Việt hoặc null khi hợp lệ.
 */
// dot-2754 review137 X-22: flCode/py mã rác fail-closed
// isBadKeyText (tier1 py khai 'text' nên lọt); tên khoảng
// trắng, py rỗng xóa-chủ-đích và px/zt rỗng giữ nguyên.
import { isBadKeyText } from './alias-guard';

const REQUIRED_FIELDS = [
  { name: 'flcode', label: 'Mã phân loại', key: true },
  { name: 'flmc', label: 'Tên phân loại', key: false },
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

export function validateSysChargeClassificationSubmit(
  payload: Record<string, unknown>,
): string | null {
  let editKey: number | null = null;
  for (const keyName of ['keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') continue;
      const parsed = positiveInt(value);
      if (parsed === null) {
        return 'Bản ghi phân loại phí không hợp lệ';
      }
      if (typeof value === 'string') payload[key] = value.trim();
      if (editKey !== null && editKey !== parsed) {
        return 'Bản ghi phân loại phí không hợp lệ';
      }
      editKey = parsed;
    }
  }
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Mã phân loại';
  }

  let entityId: number | null = null;
  for (const key of matchingKeys(entity, 'flid')) {
    const parsed = positiveInt(entity[key]);
    if (parsed === null || !isEdit || parsed !== editKey) {
      return 'Bản ghi phân loại phí không hợp lệ';
    }
    entity[key] = parsed;
    entityId = parsed;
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

  for (const key of matchingKeys(entity, 'parentid')) {
    const value = entity[key];
    if (
      value === 0 ||
      (typeof value === 'string' &&
        (value.trim() === '' || value.trim() === '0'))
    ) {
      delete entity[key];
      continue;
    }
    const parsed = positiveInt(value);
    if (parsed === null) {
      return 'Trường Phân loại cấp trên không hợp lệ';
    }
    if (parsed === editKey || parsed === entityId) {
      return 'Phân loại cấp trên không được là chính bản ghi';
    }
    entity[key] = parsed;
  }

  for (const key of matchingKeys(entity, 'py')) {
    const value = entity[key];
    if (typeof value !== 'string') {
      return 'Trường Mã đầu chữ không hợp lệ';
    }
    if (value.trim() !== '' && isBadKeyText(value.trim())) {
      return 'Trường Mã đầu chữ không hợp lệ';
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
