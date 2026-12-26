/**
 * dot-2428 review vòng 28 (Tier A Khoa dược A408/A409/A131):
 * PharmacyDepartment/Form.cshtml gốc bắt buộc Tên (yfbmmc) + Mã
 * (yfbmCode) + Mã khoa tương ứng (ksCode) + Cấp khoa dược (yjbmjb
 * select 1/2) + Cờ ngoại trú/nội trú (mzzybz select 0/1/2/3) + Mã
 * đầu chữ (py); ynwbz/fybz/zt checkbox mặc định tích, px thứ tự.
 * Controller gốc submitForm chỉ kiểm OrganizeId/cơ sở y tế rồi ép
 * 3 cờ "true"->1 còn lại 0 lặng lẽ; HOSP.API
 * PharmacyDepartment_SubmitForm chỉ RequireMedicalOrg(Org(r)) +
 * ForceIdentity + ApplyFlag, Ent overlay entity cũ khi sửa — không
 * Require trường nào (yjbmjb là byte không nullable nên thiếu = 0
 * ngoài select gốc). UI Next required đủ 6 trường nhưng gọi thẳng
 * /api/base bỏ qua UI tạo được xt_yfbm mồ côi (tên/mã null, cấp 0,
 * mzzybz null), sửa explicit rỗng xóa tên/mã cũ, enum lạ lưu
 * nguyên, cờ lạ thành 0 lặng lẽ (tắt phát thuốc/trong viện/hiệu
 * lực mà người gọi không biết). BFF ép đúng form gốc phía server
 * (tiền lệ dot-2427 OpenMedicine): tạo mới 6 trường bắt buộc, sửa
 * vắng mặt giữ overlay cũ, explicit rỗng/lệch dạng/enum ngoài
 * select bị chặn; px nếu có số nguyên int32; cờ nếu có
 * 1/0/true/false/on/off/bool (rỗng = vắng mặt). Khóa entity khác
 * hoa/thường vẫn nhận như Ent/Newtonsoft, chuỗi trim tại chỗ,
 * enum số nguyên hóa chuỗi như UI select gửi. Hàm sửa payload đã
 * sanitize và trả lỗi tiếng Việt hoặc null khi hợp lệ.
 *
 * dot-2503 review vòng 68 slice 3 (A408 Index/A409 Form kế thừa):
 * đọc GetGridJson/GetFormJson chưa validate — Keyword(r) ưu tiên
 * lặng lẽ keyword/keyWord/key + P ép mảng->csv/bool->true-false/
 * object->JSON thành chuỗi tìm rác (lưới rỗng giả), Page(r)
 * page/rows rác ép thầm 1/15/clamp 500, pagination lồng bị bỏ
 * lặng lẽ đổi trang, FindEntity(KeyInt) thiếu/trắng/0/âm trả data
 * null giả. Nay keyword alias nếu có phải chuỗi ≤200 khớp nhau +
 * page nguyên 1..1.000.000/rows 1..500 + khóa form bắt buộc
 * nguyên dương int32 mọi hoa/thường, chỉ giữ tham số gốc lên
 * upstream (tiền lệ dot-2495/2498/2500). Submit: validator cũ chỉ
 * đọc đúng payload.keyValue và nhận 0/âm/thập phân/chuỗi không số
 * là sửa — repo submitForm chỉ sửa khi keyValue>0, còn lại rơi
 * nhánh tạo nên keyValue=0 kèm entity thiếu trường tạo xt_yfbm mồ
 * côi, sửa qua id/KEYVALUE (KeyInt = PInt("keyValue","id") không
 * phân biệt hoa/thường) bị 400 oan như tạo mới; keyValue/id lệch
 * nhau không chặn; entity.yfbmId lệch khóa/khai khi tạo (UI sửa
 * gửi cả keyValue + entity.yfbmId) và trùng khóa khác case lệch
 * giá trị (Ent overlay lấy giá trị cuối lặng lẽ) đều lọt; Create()
 * đóng CreatorCode/CreateTime/zt="1" nhưng không đóng
 * LastModifyTime nên client khai audit tương lai Insert thẳng.
 * Nay khóa mọi case nhất quán nguyên dương int32 (trắng = tạo
 * mới như P bỏ qua trắng), entity.yfbmId phải khớp khóa sửa và
 * cấm khi tạo, trùng khóa khác case khớp giá trị chuẩn hoá, cắt
 * CreatorCode/CreateTime/LastModifierCode/LastModifyTime khỏi
 * entity (server đóng dấu), nhãn lỗi đúng Form gốc Tên/Mã/Mã khoa
 * tương ứng.
 */
import { isBadKeyText } from './alias-guard';

// dot-2736 review134 X-22: yfbmCode/ksCode/py mã rác fail-closed
// isBadKeyText (tier1 py khai 'text' nên lọt); yfbmmc tên có
// khoảng trắng giữ nguyên.
const TEXT_FIELDS = [
  { name: 'yfbmmc', label: 'Tên', key: false },
  { name: 'yfbmcode', label: 'Mã', key: true },
  { name: 'kscode', label: 'Mã khoa tương ứng', key: true },
  { name: 'py', label: 'Mã đầu chữ', key: true },
] as const;

const ENUM_FIELDS = [
  { name: 'yjbmjb', label: 'Cấp khoa dược', values: new Set(['1', '2']) },
  {
    name: 'mzzybz',
    label: 'Cờ ngoại trú/nội trú',
    values: new Set(['0', '1', '2', '3']),
  },
] as const;

const FLAG_FIELDS = [
  { name: 'zt', label: 'Trạng thái Hiệu lực' },
  { name: 'fybz', label: 'Cờ phát thuốc' },
  { name: 'ynwbz', label: 'Cờ trong/ngoài viện' },
] as const;

const FLAG_VALUES = new Set(['1', '0', 'true', 'false', 'on', 'off']);

const READ_MAX_TEXT_LENGTH = 200;
const READ_MAX_PAGE = 1_000_000;
const READ_MAX_ROWS = 500;
const INT32_MAX = 2147483647;

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function matchingKeys(
  entity: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(entity).filter((k) => k.toLowerCase() === lowerName);
}

/** Nguyên dương int32 từ số nguyên hoặc chuỗi chữ số; còn lại null. */
function positiveInt32(value: unknown): number | null {
  const n =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && /^\d+$/.test(value.trim())
        ? Number(value.trim())
        : Number.NaN;
  return Number.isSafeInteger(n) && n >= 1 && n <= INT32_MAX ? n : null;
}

/** Khóa keyValue/id mọi case: null = vắng (tạo mới), undefined = lệch. */
function editKeyOf(
  payload: Record<string, unknown>,
): number | null | undefined {
  let found: number | null = null;
  for (const keyName of ['keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (value === undefined) continue;
      if (typeof value === 'string' && value.trim() === '') continue;
      const parsed = positiveInt32(value);
      if (parsed === null) return undefined;
      payload[key] = String(parsed);
      if (found !== null && found !== parsed) return undefined;
      found = parsed;
    }
  }
  return found;
}

/**
 * Đọc hỗ trợ A408 Index (GetGridJson) / A409 Form (GetFormJson):
 * chỉ giữ tham số gốc lên upstream, lỗi tiếng Việt không echo giá
 * trị client.
 */
export function validatePharmacyDepartmentRead(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  const out: Record<string, unknown> = {};
  if (action === 'PharmacyDepartment_GetGridJson') {
    // pagination lồng là param backend Page() đọc thật: bỏ lặng lẽ
    // sẽ đổi trang/cỡ trang, chặn tường minh thay vì strip.
    if (matchingKeys(payload, 'pagination').length > 0) {
      return 'Tham số phân trang không hợp lệ';
    }
    let keyword: string | null = null;
    for (const name of ['keyword', 'key'] as const) {
      for (const key of matchingKeys(payload, name)) {
        const raw = payload[key];
        if (typeof raw !== 'string') {
          return 'Tham số Tên/Mã/Mã đầu chữ không hợp lệ';
        }
        const text = raw.trim();
        if (!text) continue;
        if (text.length > READ_MAX_TEXT_LENGTH) {
          return 'Tham số Tên/Mã/Mã đầu chữ không hợp lệ';
        }
        if (keyword !== null && keyword !== text) {
          return 'Tham số Tên/Mã/Mã đầu chữ không hợp lệ';
        }
        keyword = text;
      }
    }
    if (keyword) out.keyword = keyword;
    for (const [name, label, max] of [
      ['page', 'Số trang', READ_MAX_PAGE],
      ['rows', 'Số dòng mỗi trang', READ_MAX_ROWS],
    ] as const) {
      let parsed: number | null = null;
      for (const key of matchingKeys(payload, name)) {
        const raw = payload[key];
        if (typeof raw === 'string' && raw.trim() === '') continue;
        const n =
          typeof raw === 'number' || typeof raw === 'string'
            ? positiveInt32(raw)
            : null;
        if (n === null || n > max || (parsed !== null && parsed !== n)) {
          return `Tham số ${label} không hợp lệ`;
        }
        parsed = n;
      }
      if (parsed !== null) out[name] = parsed;
    }
  } else if (action === 'PharmacyDepartment_GetFormJson') {
    const editKey = editKeyOf(payload);
    if (editKey === null || editKey === undefined) {
      return 'Bản ghi khoa dược không hợp lệ';
    }
    out.keyValue = String(editKey);
  } else {
    return 'Thao tác không hợp lệ';
  }
  for (const key of Object.keys(payload)) delete payload[key];
  Object.assign(payload, out);
  return null;
}

export function validatePharmacyDepartmentSubmit(
  payload: Record<string, unknown>,
): string | null {
  const editKey = editKeyOf(payload);
  if (editKey === undefined) {
    return 'Bản ghi khoa dược không hợp lệ';
  }
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên';
  }

  // Audit do server đóng dấu (Create/Modify/ForceIdentity), client
  // không khai.
  for (const field of [
    'creatorcode',
    'createtime',
    'lastmodifiercode',
    'lastmodifytime',
  ] as const) {
    for (const key of matchingKeys(entity, field)) {
      delete entity[key];
    }
  }

  for (const key of matchingKeys(entity, 'yfbmid')) {
    const n = positiveInt32(entity[key]);
    if (n === null || !isEdit || n !== editKey) {
      return 'Bản ghi khoa dược không hợp lệ';
    }
    entity[key] = n;
  }

  for (const field of TEXT_FIELDS) {
    const keys = matchingKeys(entity, field.name);
    if (keys.length === 0) {
      if (!isEdit) return `Vui lòng nhập ${field.label}`;
      continue;
    }
    let seen: string | null = null;
    for (const key of keys) {
      const value = entity[key];
      if (typeof value !== 'string' || value.trim() === '') {
        return `Vui lòng nhập ${field.label}`;
      }
      if (field.key && isBadKeyText(value.trim())) {
        return `Trường ${field.label} không hợp lệ`;
      }
      if (seen !== null && seen !== value.trim()) {
        return `Trường ${field.label} không hợp lệ`;
      }
      seen = value.trim();
      entity[key] = value.trim();
    }
  }

  for (const field of ENUM_FIELDS) {
    const keys = matchingKeys(entity, field.name);
    if (keys.length === 0) {
      if (!isEdit) return `Vui lòng chọn ${field.label}`;
      continue;
    }
    let seen: string | null = null;
    for (const key of keys) {
      const value = entity[key];
      const text =
        typeof value === 'string'
          ? value.trim()
          : typeof value === 'number' && Number.isInteger(value)
            ? String(value)
            : '';
      if (!field.values.has(text)) {
        return `Vui lòng chọn ${field.label}`;
      }
      if (seen !== null && seen !== text) {
        return `Trường ${field.label} không hợp lệ`;
      }
      seen = text;
      entity[key] = text;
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
    if (!Number.isInteger(px) || px < -2147483648 || px > INT32_MAX) {
      return 'Trường Thứ tự phải là số nguyên';
    }
    if (seenPx !== null && seenPx !== px) {
      return 'Trường Thứ tự phải là số nguyên';
    }
    seenPx = px;
    entity[key] = px;
  }

  for (const field of FLAG_FIELDS) {
    let seen: string | null = null;
    for (const key of matchingKeys(entity, field.name)) {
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
      if (!valid) return `${field.label} không hợp lệ`;
      const normalized =
        value === true ||
        value === 1 ||
        (typeof value === 'string' &&
          ['1', 'true', 'on'].includes(value.trim().toLowerCase()))
          ? '1'
          : '0';
      if (seen !== null && seen !== normalized) {
        return `${field.label} không hợp lệ`;
      }
      seen = normalized;
      if (typeof value === 'string') entity[key] = value.trim();
    }
  }

  return null;
}
