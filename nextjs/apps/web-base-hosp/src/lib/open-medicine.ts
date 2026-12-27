/**
 * dot-2427 review vòng 27 (Tier A OpenMedicine A128/A129/A130):
 * OpenMadicineForm.cshtml gốc bắt buộc Mã khoa dược (yfbmCode) +
 * Mã nhóm thu phí lớn (dlCode), px thứ tự, zt checkbox Hiệu lực;
 * controller gốc OpenMedicineSubmitForm chỉ kiểm OrganizeId/cơ sở
 * y tế, HOSP.API PharmacyDepartment_OpenMedicineSubmitForm chỉ
 * RequireMedicalOrg(Org(r)) + ForceIdentity rồi repo.submitForm —
 * không Require hai mã. UI Next required hai select nhưng gọi
 * thẳng /api/base bỏ qua UI tạo được dòng xt_yfbm_yp mồ côi
 * (mã null/rỗng/đệm trắng không khớp lưới join), sửa explicit rỗng
 * xóa mã cũ, px lệch dạng/zt lạ bị ApplyFlag lặng lẽ thành 0.
 * BFF ép đúng form gốc phía server (tiền lệ dot-2396 mật khẩu):
 * tạo mới hai mã bắt buộc chuỗi không trắng; sửa vắng mặt mã giữ
 * overlay Ent giá trị cũ, explicit rỗng/không phải chuỗi bị chặn;
 * px nếu có phải số nguyên int32 (chuỗi số nguyên ép số, rỗng =
 * vắng mặt như fieldSubmitValue UI); zt nếu có phải 1/0/true/false
 * (rỗng = vắng mặt, ApplyFlag mặc định 1 khi tạo/giữ cũ khi sửa).
 * Khóa entity khác hoa/thường vẫn nhận như Ent/Newtonsoft backend,
 * mã được trim tại chỗ trước upstream.
 * dot-2460 review vòng 54 (A128 Form/A129 Index/A130 SubmitForm,
 * tiền lệ khóa chuỗi dot-2454): backend Key(r) = P(r,"keyValue",
 * "id") đọc Extra không phân biệt hoa/thường + property keyValue
 * bind cả KEYVALUE, nhưng validator cũ chỉ đọc đúng
 * payload.keyValue và nhận khóa số là sửa — sửa qua id/KEYVALUE
 * bị 400 oan như tạo mới, keyValue số bị P ép chuỗi khóa lạ
 * FindEntity không thấy rồi repo Update 0 dòng ack giả, hai khóa
 * lệch nhau/entity.Id lệch khóa sửa (UI sửa gửi entity.Id =
 * editingId, tạo mới không gửi Id, PK tạo mới do repo sinh Guid)
 * và khóa entity trùng khác case lệch giá trị (Ent overlay lấy
 * giá trị cuối lặng lẽ) đều lọt. Nay khóa sửa quét keyValue/id
 * không phân biệt hoa/thường, phải chuỗi không trắng (trắng =
 * tạo mới như P bỏ qua trắng) và khớp nhau, trim tại chỗ;
 * entity.Id nếu có phải khớp khóa sửa và cấm khi tạo mới; trùng
 * khóa khác case phải khớp giá trị đã chuẩn hóa. Hàm sửa payload
 * đã sanitize (null đã bị sanitize bỏ = vắng mặt) và trả lỗi
 * tiếng Việt hoặc null khi hợp lệ.
 * dot-2495 review vòng 66 slice 1 (A128/A129/A130, tiền lệ đọc
 * dot-2486/2492/2493): 2 đường đọc hỗ trợ Index/Form chưa
 * validate — lưới Keyword(r) = FirstNonEmpty(keyword, keyWord,
 * P("key")) với P ép mảng->csv/bool->true-false/object->JSON
 * thành chuỗi tìm kiếm rác (lưới rỗng giả), page/rows rác
 * BaseRequest int? binding vỡ/ép thầm; form FindEntity(Key(r))
 * thiếu/trắng/lệch dạng trả data null giả. Nay lưới keyword
 * alias nếu có phải chuỗi ≤200 khớp nhau + page/rows nguyên
 * hợp lệ, form khóa bắt buộc chuỗi không trắng khớp nhau, chỉ
 * giữ tham số gốc lên upstream. Submit: Create() đóng
 * CreateTime nhưng không đóng LastModifyTime nên client khai
 * audit tương lai được Insert thẳng — cắt CreateTime/
 * LastModifyTime khỏi entity (server đóng dấu, tiền lệ
 * dot-2486); yfbmmc/dlmc là tên VO lưới không phải property
 * entity, Ent bỏ qua lặng lẽ mà ack giả — chặn tường minh.
 */
import { isBadKeyText } from './alias-guard';

const CODE_FIELDS = [
  { name: 'yfbmcode', label: 'Mã khoa dược' },
  { name: 'dlcode', label: 'Mã nhóm thu phí lớn' },
] as const;

const ZT_VALUES = new Set(['1', '0', 'true', 'false', 'on', 'off']);

// Tên VO lưới (PharmacyDepartmentOpenMedicineRepoVO) không phải
// property SysPharmacyDepartmentOpenMedicineEntity: Ent bỏ qua.
const NON_ENTITY_FIELDS = new Set(['yfbmmc', 'dlmc']);

const READ_MAX_TEXT_LENGTH = 200;
const READ_MAX_PAGE = 1_000_000;
const READ_MAX_ROWS = 500;

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/** Các khóa entity khớp tên trường không phân biệt hoa/thường. */
function matchingKeys(
  entity: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(entity).filter((k) => k.toLowerCase() === lowerName);
}

/** Text duy nhất theo các tên alias không phân biệt hoa/thường. */
function uniqueReadText(
  payload: Record<string, unknown>,
  names: readonly string[],
): { value: string | null; invalid: boolean } {
  let value: string | null = null;
  for (const name of names) {
    for (const key of matchingKeys(payload, name)) {
      const raw = payload[key];
      if (typeof raw !== 'string') return { value: null, invalid: true };
      const text = raw.trim();
      if (!text) continue;
      if (text.length > READ_MAX_TEXT_LENGTH) {
        return { value: null, invalid: true };
      }
      if (value !== null && value !== text) {
        return { value: null, invalid: true };
      }
      value = text;
    }
  }
  return { value, invalid: false };
}

function positiveReadInt(value: unknown, max: number): number | null {
  const n =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && /^\d+$/.test(value.trim())
        ? Number(value.trim())
        : Number.NaN;
  return Number.isSafeInteger(n) && n >= 1 && n <= max ? n : null;
}

/**
 * Đọc hỗ trợ A129 Index (GetOpenMedicineGridJson) / A128 Form
 * (GetOpenMedicineFormJson): chỉ giữ tham số gốc lên upstream,
 * lỗi tiếng Việt không echo giá trị client.
 */
export function validateOpenMedicineRead(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  const out: Record<string, unknown> = {};
  if (action === 'PharmacyDepartment_GetOpenMedicineGridJson') {
    const keyword = uniqueReadText(payload, ['keyword', 'key']);
    if (keyword.invalid) return 'Tham số Tên/Mã/Mã đầu chữ không hợp lệ';
    if (keyword.value) out.keyword = keyword.value;
    for (const [name, label, max] of [
      ['page', 'Số trang', READ_MAX_PAGE],
      ['rows', 'Số dòng mỗi trang', READ_MAX_ROWS],
    ] as const) {
      const keys = matchingKeys(payload, name);
      if (keys.length === 0) continue;
      let parsed: number | null = null;
      for (const key of keys) {
        const n = positiveReadInt(payload[key], max);
        if (n === null || (parsed !== null && parsed !== n)) {
          return `Tham số ${label} không hợp lệ`;
        }
        parsed = n;
      }
      out[name] = parsed;
    }
  } else if (action === 'PharmacyDepartment_GetOpenMedicineFormJson') {
    const key = uniqueReadText(payload, ['keyvalue', 'id']);
    if (key.invalid || !key.value) {
      return 'Bản ghi khoa dược mở không hợp lệ';
    }
    out.keyValue = key.value;
  } else {
    return 'Thao tác không hợp lệ';
  }
  for (const key of Object.keys(payload)) delete payload[key];
  Object.assign(payload, out);
  return null;
}

export function validateOpenMedicineSubmit(
  payload: Record<string, unknown>,
): string | null {
  let editKey: string | null = null;
  for (const keyName of ['keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') continue;
      if (typeof value !== 'string') {
        return 'Bản ghi khoa dược mở không hợp lệ';
      }
      payload[key] = value.trim();
      if (editKey !== null && editKey !== value.trim()) {
        return 'Bản ghi khoa dược mở không hợp lệ';
      }
      editKey = value.trim();
    }
  }
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Mã khoa dược và Mã nhóm thu phí lớn';
  }

  for (const name of Object.keys(entity)) {
    if (NON_ENTITY_FIELDS.has(name.toLowerCase())) {
      return `Trường ${name} không hợp lệ`;
    }
  }

  // Audit date do server đóng dấu (Create/Modify), client không khai.
  for (const field of ['createtime', 'lastmodifytime'] as const) {
    for (const key of matchingKeys(entity, field)) {
      delete entity[key];
    }
  }

  for (const key of matchingKeys(entity, 'id')) {
    const value = entity[key];
    if (
      typeof value !== 'string' ||
      value.trim() === '' ||
      !isEdit ||
      value.trim() !== editKey
    ) {
      return 'Bản ghi khoa dược mở không hợp lệ';
    }
    entity[key] = value.trim();
  }

  for (const field of CODE_FIELDS) {
    const keys = matchingKeys(entity, field.name);
    if (keys.length === 0) {
      // Sửa vắng mặt: Ent overlay giữ mã cũ. Tạo mới: bắt buộc.
      if (!isEdit) return `Vui lòng nhập ${field.label}`;
      continue;
    }
    let seen: string | null = null;
    for (const key of keys) {
      const value = entity[key];
      if (
        typeof value !== 'string' ||
        value.trim() === '' ||
        // dot-2874 review156: mã FK khoa dược/nhóm thu phí,
        // key-check như strict fk (trước mã rác qua tier1).
        isBadKeyText(value.trim())
      ) {
        return `Vui lòng nhập ${field.label}`;
      }
      if (seen !== null && seen !== value.trim()) {
        return `Trường ${field.label} không hợp lệ`;
      }
      seen = value.trim();
      entity[key] = value.trim();
    }
  }

  let seenPx: number | null = null;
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
    if (seenPx !== null && seenPx !== px) {
      return 'Trường Thứ tự phải là số nguyên';
    }
    seenPx = px;
    entity[key] = px;
  }

  let seenZt: string | null = null;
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
        ZT_VALUES.has(value.trim().toLowerCase()));
    if (!valid) return 'Trạng thái Hiệu lực không hợp lệ';
    const normalized =
      value === true || value === 1 ||
      (typeof value === 'string' &&
        ['1', 'true', 'on'].includes(value.trim().toLowerCase()))
        ? '1'
        : '0';
    if (seenZt !== null && seenZt !== normalized) {
      return 'Trạng thái Hiệu lực không hợp lệ';
    }
    seenZt = normalized;
    if (typeof value === 'string') entity[key] = value.trim();
  }

  return null;
}
