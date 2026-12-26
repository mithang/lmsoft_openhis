/**
 * dot-2435 review vòng 34 (SysMedicineFormulation Dạng bào chế,
 * A297/A474-A476 PARTIAL + A300 GetGridJson/A302 SubmitForm):
 * Areas PharmacyDrugStorage/Views/SysMedicineFormulation/Form.cshtml
 * gốc bắt buộc Tên* (jxmc) + Mã* (jxCode) + Mã đầu chữ* (py), px
 * Thứ tự tùy chọn, zt checkbox Hiệu lực mặc định tích. Controller
 * gốc chỉ ép zt "true"->"1" còn lại "0" lặng lẽ; HOSP.API
 * SysMedicineFormulation_SubmitForm lấy khóa KeyInt(r)
 * (keyValue/id, PInt ném lỗi khi lệch dạng), Ent overlay entity cũ
 * khi sửa, ApplyFlag zt, Require jxCode/jxmc — nhưng không Require
 * py; repo chỉ chặn trùng jxCode/jxmc. UI Next required đủ 3
 * trường nhưng gọi thẳng /api/base bỏ qua UI tạo được xt_ypjx py
 * null/rỗng (mất tra cứu mã đầu chữ), sửa explicit rỗng xóa
 * tên/mã/py cũ, zt lạ thành "0" lặng lẽ (lưới gốc chỉ hiện zt='1'
 * nên bản ghi tắt biến mất), px lệch dạng lọt tới Ent. BFF ép đúng
 * form gốc phía server (tiền lệ dot-2427/28/29/2433/2434): tạo mới
 * 3 trường bắt buộc, sửa vắng mặt giữ overlay cũ, explicit
 * rỗng/lệch dạng bị chặn; khóa sửa keyValue/id phải số nguyên
 * dương (repo chỉ sửa khi keyValue>0, rỗng = tạo mới; entity.jxId
 * không phải khóa API); px nếu có số nguyên int32 (rỗng = vắng
 * mặt); zt nếu có 1/0/true/false/on/off/bool (rỗng = vắng mặt).
 * Khóa entity khác hoa/thường vẫn nhận như Ent/Newtonsoft, chuỗi
 * trim tại chỗ. Hàm sửa payload đã sanitize và trả lỗi tiếng Việt
 * hoặc null khi hợp lệ.
 *
 * dot-2500 review vòng 67 slice 3 (A474 Index/A475 Form): đọc
 * GetGridJson/GetListSelectJson/GetFormJson chưa validate —
 * Keyword(r) ưu tiên lặng lẽ keyword/keyWord/key + P ép
 * mảng->csv/bool/số/object thành chuỗi tìm rác (lưới/select
 * rỗng giả), Page(r) page/rows rác ép thầm 1/15/clamp 500,
 * FindEntity(KeyInt) thiếu khóa trả null giả như không có bản
 * ghi. Nay keyword alias nếu có phải chuỗi ≤200 khớp nhau +
 * page nguyên ≥1/rows 1..500 + khóa form bắt buộc nguyên
 * dương, chỉ giữ tham số gốc lên upstream (tiền lệ
 * dot-2486/2495/2496). Submit: khóa quét mọi hoa/thường như
 * ExtraToken của KeyInt (trước {KEYVALUE:5,entity:{}} bị coi
 * tạo mới ở BFF nhưng API sửa overlay bản ghi 5), keyValue/id
 * lệch nhau = mơ hồ chặn, entity.jxId phải khớp khóa sửa và
 * không được có khi tạo mới (UI sửa gửi cả keyValue +
 * entity.jxId; tiền lệ dot-2481/2489), cắt audit
 * CreatorCode/CreateTime/LastModifierCode/LastModifyTime khỏi
 * entity (Create/Modify/ForceIdentity server đóng dấu, riêng
 * LastModifyTime client khai trước đây lọt Insert thẳng).
 */
// dot-2742 review135 X-22: jxCode/py mã rác fail-closed
// isBadKeyText (tier1 py khai 'text' nên lọt); jxmc tên có
// khoảng trắng và px/zt rỗng giữ nguyên.
import { isBadKeyText } from './alias-guard';

const TEXT_FIELDS = [
  { name: 'jxmc', label: 'Tên', key: false },
  { name: 'jxcode', label: 'Mã', key: true },
  { name: 'py', label: 'Mã đầu chữ', key: true },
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

function positiveInt(value: unknown): number | null {
  const n =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && /^[+-]?\d+$/.test(value.trim())
        ? Number(value.trim())
        : Number.NaN;
  return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : null;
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
      const parsed = positiveInt(value);
      if (parsed === null) return undefined;
      if (typeof value === 'string') payload[key] = value.trim();
      if (found !== null && found !== parsed) return undefined;
      found = parsed;
    }
  }
  return found;
}

const READ_MAX_TEXT_LENGTH = 200;
const READ_MAX_PAGE = 1_000_000;
const READ_MAX_ROWS = 500;

/** Keyword duy nhất qua keyword/keyWord/key mọi case; undefined = lệch. */
function readKeyword(
  payload: Record<string, unknown>,
): string | null | undefined {
  let found: string | null = null;
  for (const alias of ['keyword', 'key'] as const) {
    for (const key of matchingKeys(payload, alias)) {
      const value = payload[key];
      if (value === undefined) continue;
      if (typeof value !== 'string') return undefined;
      const text = value.trim();
      if (text === '') continue;
      if (text.length > READ_MAX_TEXT_LENGTH) return undefined;
      if (found !== null && found !== text) return undefined;
      found = text;
    }
  }
  return found;
}

function readPageRows(
  payload: Record<string, unknown>,
  out: Record<string, unknown>,
): string | null {
  for (const [name, label, max] of [
    ['page', 'Số trang', READ_MAX_PAGE],
    ['rows', 'Số dòng mỗi trang', READ_MAX_ROWS],
  ] as const) {
    let found: number | null = null;
    for (const key of matchingKeys(payload, name)) {
      const value = payload[key];
      if (value === undefined) continue;
      if (typeof value === 'string' && value.trim() === '') continue;
      const parsed =
        typeof value === 'number'
          ? value
          : typeof value === 'string' && /^\d+$/.test(value.trim())
            ? Number(value.trim())
            : Number.NaN;
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > max) {
        return `Tham số ${label} không hợp lệ`;
      }
      if (found !== null && found !== parsed) {
        return `Tham số ${label} không hợp lệ`;
      }
      found = parsed;
    }
    if (found !== null) out[name] = found;
  }
  return null;
}

/**
 * Đọc hỗ trợ A474 Index (GetGridJson/GetListSelectJson) + A475
 * Form (GetFormJson): chỉ giữ tham số gốc lên upstream, lỗi
 * tiếng Việt không echo giá trị client.
 */
export function validateSysMedicineFormulationRead(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  const out: Record<string, unknown> = {};
  if (
    action === 'SysMedicineFormulation_GetGridJson' ||
    action === 'SysMedicineFormulation_GetListSelectJson'
  ) {
    const keyword = readKeyword(payload);
    if (keyword === undefined) return 'Từ khóa tìm kiếm không hợp lệ';
    if (keyword !== null) out.keyword = keyword;
    if (action === 'SysMedicineFormulation_GetGridJson') {
      const invalid = readPageRows(payload, out);
      if (invalid) return invalid;
    }
  } else if (action === 'SysMedicineFormulation_GetFormJson') {
    const key = editKeyOf(payload);
    if (key === null || key === undefined) {
      return 'Bản ghi dạng bào chế không hợp lệ';
    }
    out.keyValue = key;
  } else {
    return 'Thao tác không hợp lệ';
  }
  for (const key of Object.keys(payload)) delete payload[key];
  Object.assign(payload, out);
  return null;
}

export function validateSysMedicineFormulationSubmit(
  payload: Record<string, unknown>,
): string | null {
  const editKey = editKeyOf(payload);
  if (editKey === undefined) {
    return 'Bản ghi dạng bào chế không hợp lệ';
  }
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên';
  }

  for (const key of matchingKeys(entity, 'jxid')) {
    const parsed = positiveInt(entity[key]);
    if (parsed === null || !isEdit || parsed !== editKey) {
      return 'Bản ghi dạng bào chế không hợp lệ';
    }
    entity[key] = parsed;
  }

  // Audit do server đóng dấu (Create/Modify/ForceIdentity),
  // client không khai.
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
