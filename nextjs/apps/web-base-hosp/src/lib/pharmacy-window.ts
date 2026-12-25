/**
 * dot-2429 review vòng 29 (PharmacyWindow cửa sổ phát thuốc):
 * PharmacyWindow/Form.cshtml gốc bắt buộc Tên (yfckmc) + Mã
 * (yfckCode); px Thứ tự text, zt checkbox Hiệu lực mặc định tích.
 * Controller gốc submitForm chỉ kiểm OrganizeId/cơ sở y tế rồi ép
 * zt "true"->1 còn lại 0 lặng lẽ; HOSP.API
 * PharmacyWindow_SubmitForm chỉ RequireMedicalOrg(Org(r)) +
 * ForceIdentity + ApplyFlag zt, Ent overlay entity cũ khi sửa —
 * không Require trường nào, repo chỉ chặn trùng yfckCode cùng org
 * (mã null/rỗng không khớp equality). UI Next required Tên/Mã
 * nhưng gọi thẳng /api/base bỏ qua UI tạo được xt_yfck mồ côi
 * (tên/mã null), sửa explicit rỗng xóa tên/mã cũ, zt lạ thành 0
 * lặng lẽ (tắt hiệu lực mà người gọi không biết). BFF ép đúng
 * form gốc phía server (tiền lệ dot-2427/2428): tạo mới Tên/Mã
 * bắt buộc, sửa vắng mặt giữ overlay cũ, explicit rỗng/lệch dạng
 * bị chặn; px nếu có số nguyên int32; zt nếu có
 * 1/0/true/false/on/off/bool (rỗng = vắng mặt). Khóa entity khác
 * hoa/thường vẫn nhận như Ent/Newtonsoft, chuỗi trim tại chỗ.
 * dot-2498 review vòng 67 slice 1 (A411 Index/A412 Form, view
 * thật, tiền lệ đọc dot-2495): validator cũ chỉ đọc đúng
 * payload.keyValue và nhận 0/âm/thập phân/chuỗi không số là sửa
 * — repo submitForm chỉ sửa khi keyValue>0, còn lại rơi nhánh
 * tạo nên keyValue=0 kèm entity thiếu Tên/Mã tạo xt_yfck mồ côi,
 * sửa qua id/KEYVALUE (KeyInt = PInt("keyValue","id") không phân
 * biệt hoa/thường) bị 400 oan như tạo mới; Create() đóng
 * CreatorCode/CreateTime/zt="1" nhưng không đóng LastModifyTime
 * nên client khai audit tương lai được Insert thẳng, CreateTime
 * lệch dạng vỡ Ent binding; entity.yfckId khai khi tạo/lệch khóa
 * sửa và trùng khóa khác case lệch giá trị (Ent overlay lấy giá
 * trị cuối lặng lẽ) đều lọt. Nay khóa sửa quét keyValue/id mọi
 * hoa/thường, phải nguyên dương int32 và khớp nhau (trắng = tạo
 * mới như P bỏ qua trắng), chuẩn hoá chuỗi như UI; cắt
 * CreateTime/LastModifyTime khỏi entity (server đóng dấu);
 * entity.yfckId nếu có phải khớp khóa sửa, cấm khi tạo; trùng
 * khóa khác case phải khớp giá trị đã chuẩn hoá. Hai đường đọc
 * hỗ trợ Index/Form: lưới Keyword(r) = FirstNonEmpty(keyword,
 * keyWord, P("key")) với P ép mảng->csv/bool->true-false/
 * object->JSON thành chuỗi tìm kiếm rác (lưới rỗng giả),
 * page/rows rác Page() ép thầm 1/15/cap 500, pagination lồng bị
 * bỏ lặng lẽ đổi trang; form FindEntity(KeyInt(r)) thiếu/trắng/
 * 0/âm trả data null giả. Nay lưới keyword alias nếu có phải
 * chuỗi ≤200 khớp nhau + page/rows nguyên hợp lệ, form khóa bắt
 * buộc nguyên dương int32 khớp nhau, chỉ giữ tham số gốc lên
 * upstream, lỗi tiếng Việt không echo giá trị client. Hàm sửa
 * payload đã sanitize (null đã bị sanitize bỏ = vắng mặt) và trả
 * lỗi tiếng Việt hoặc null khi hợp lệ.
 */
import { isBadKeyText } from './alias-guard';

// dot-2728 review133 X-22: yfckcode mã rác fail-closed
// isBadKeyText; yfckmc tên có khoảng trắng giữ nguyên.
const TEXT_FIELDS = [
  { name: 'yfckmc', label: 'Tên', key: false },
  { name: 'yfckcode', label: 'Mã', key: true },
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

/**
 * Đọc hỗ trợ A411 Index (GetWindowsInformation) / A412 Form
 * (GetFormJson): chỉ giữ tham số gốc lên upstream.
 */
export function validatePharmacyWindowRead(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  const out: Record<string, unknown> = {};
  if (action === 'PharmacyWindow_GetWindowsInformation') {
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
          return 'Tham số Tên/Mã không hợp lệ';
        }
        const text = raw.trim();
        if (!text) continue;
        if (text.length > READ_MAX_TEXT_LENGTH) {
          return 'Tham số Tên/Mã không hợp lệ';
        }
        if (keyword !== null && keyword !== text) {
          return 'Tham số Tên/Mã không hợp lệ';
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
  } else if (action === 'PharmacyWindow_GetFormJson') {
    let editKey: number | null = null;
    for (const name of ['keyvalue', 'id'] as const) {
      for (const key of matchingKeys(payload, name)) {
        const raw = payload[key];
        if (typeof raw === 'string' && raw.trim() === '') continue;
        const n = positiveInt32(raw);
        if (n === null || (editKey !== null && editKey !== n)) {
          return 'Bản ghi cửa sổ phát thuốc không hợp lệ';
        }
        editKey = n;
      }
    }
    if (editKey === null) {
      return 'Bản ghi cửa sổ phát thuốc không hợp lệ';
    }
    out.keyValue = String(editKey);
  } else {
    return 'Thao tác không hợp lệ';
  }
  for (const key of Object.keys(payload)) delete payload[key];
  Object.assign(payload, out);
  return null;
}

export function validatePharmacyWindowSubmit(
  payload: Record<string, unknown>,
): string | null {
  let editKey: number | null = null;
  for (const name of ['keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, name)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') continue;
      const n = positiveInt32(value);
      if (n === null || (editKey !== null && editKey !== n)) {
        return 'Bản ghi cửa sổ phát thuốc không hợp lệ';
      }
      editKey = n;
      payload[key] = String(n);
    }
  }
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên';
  }

  // Audit date do server đóng dấu (Create/Modify), client không khai.
  for (const field of ['createtime', 'lastmodifytime'] as const) {
    for (const key of matchingKeys(entity, field)) {
      delete entity[key];
    }
  }

  for (const key of matchingKeys(entity, 'yfckid')) {
    const n = positiveInt32(entity[key]);
    if (n === null || !isEdit || n !== editKey) {
      return 'Bản ghi cửa sổ phát thuốc không hợp lệ';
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
        FLAG_VALUES.has(value.trim().toLowerCase()));
    if (!valid) return 'Trạng thái Hiệu lực không hợp lệ';
    const normalized =
      value === true ||
      value === 1 ||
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
