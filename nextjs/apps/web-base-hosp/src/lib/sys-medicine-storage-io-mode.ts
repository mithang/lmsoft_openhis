/**
 * dot-2438 review vòng 37 (SysMedicineStorageIOMode Phương thức
 * nhập/xuất thuốc, A304 DeleteForm/A305 GetFormJson/A306
 * GetGridJson/A307 submitForm + A477–A479 Index/Form/Details
 * PARTIAL): Areas PharmacyDrugStorage/Views/
 * SysMedicineStorageIOMode/Form.cshtml gốc bắt buộc Tên*
 * (crkfsmc) + Mã* (crkfsCode) + Cờ xuất/nhập kho* (crkbz
 * dropdown EnumCrkbz In=0 Nhập kho / Out=1 Xuất kho; bản
 * non-Areas Base.Web Form mang class required), px Thứ tự tùy
 * chọn, zt checkbox Hiệu lực mặc định tích; HOSP.API
 * SysMedicineStorageIOMode_SubmitForm lấy khóa KeyInt(r)
 * (keyValue/id, PInt ném lỗi khi lệch dạng), Ent overlay entity
 * cũ khi sửa, ApplyFlag zt, chỉ Require crkfsCode — không
 * Require crkfsmc/crkbz; repo SubmitForm chỉ chặn trùng
 * crkfsCode, GetList tìm theo crkfsmc/crkfsCode, GetValidList
 * lọc zt='1', lưới Index formatter crkbz=="0" ? "Nhập kho" :
 * "Xuất kho" nên crkbz rỗng/lạ hiển thị sai thành Xuất kho. UI
 * Next required đủ Tên/Mã/crkbz nhưng gọi thẳng /api/base bỏ
 * qua UI tạo được xt_ypcrkfs crkfsmc/crkbz null/rỗng/lạ, sửa
 * explicit rỗng xóa Tên/Mã/crkbz cũ, zt lạ thành "0" lặng lẽ
 * (bản ghi biến mất khỏi GetValidList), px lệch dạng lọt tới
 * Ent. BFF ép đúng form gốc phía server (tiền lệ
 * dot-2427/28/29/2433/2434/2435/2436/2437): tạo mới 3 trường
 * bắt buộc (crkbz chỉ 0/1, số 0/1 chuẩn hóa chuỗi), sửa vắng
 * mặt giữ overlay cũ, explicit rỗng/lệch dạng bị chặn; khóa sửa
 * keyValue/id phải số nguyên dương (repo chỉ sửa khi
 * keyValue>0, rỗng = tạo mới; entity.crkfsId không phải khóa
 * API); px nếu có số nguyên int32 (rỗng = vắng mặt); zt nếu có
 * 1/0/true/false/on/off/bool (rỗng = vắng mặt). Khóa entity
 * khác hoa/thường vẫn nhận như Ent/Newtonsoft, chuỗi trim tại
 * chỗ. Hàm sửa payload đã sanitize và trả lỗi tiếng Việt hoặc
 * null khi hợp lệ.
 *
 * dot-2501 review vòng 68 slice 1 (A477 Index/A478 Form):
 * khóa alias chưa khóa — keyValue/id (kể cả khác hoa/thường)
 * lệch nhau PInt ưu tiên lặng lẽ, entity.crkfsId lệch khóa sửa
 * hoặc khai khi tạo mới, trùng field khác hoa/thường giá trị
 * lệch Ent overlay lấy sau lặng lẽ, audit client khai
 * CreateTime/LastModifyTime lọt entity (CreatorCode/
 * LastModifierCode sanitize toàn cục đã cắt, vẫn cắt lại tại
 * đây). Nay alias khóa phải nhất quán (nhiều alias khớp gộp
 * về keyValue), entity.crkfsId nếu khai phải khớp khóa sửa
 * và cấm khi tạo mới, trùng field lệch giá trị bị chặn, audit
 * 4 cột bị cắt trước upstream (ForceIdentity/repo tự cấp).
 */
import { isBadKeyText } from './alias-guard';

const TEXT_FIELDS = [
  { name: 'crkfsmc', label: 'Tên', key: false },
  // dot-2874 review156: crkfsCode mã chính, key-check như
  // strict fk (trước mã rác qua tier1); tên giữ khoảng trắng.
  { name: 'crkfscode', label: 'Mã', key: true },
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

export function validateSysMedicineStorageIOModeSubmit(
  payload: Record<string, unknown>,
): string | null {
  let editKey: number | null = null;
  const aliasKeys: string[] = [];
  for (const alias of ['keyvalue', 'id'] as const) {
    for (const keyName of matchingKeys(payload, alias)) {
      const value = payload[keyName];
      if (value === undefined) continue;
      if (typeof value === 'string' && value.trim() === '') continue;
      const key =
        typeof value === 'number'
          ? value
          : typeof value === 'string' && /^-?\d+$/.test(value.trim())
            ? Number(value.trim())
            : Number.NaN;
      if (!Number.isInteger(key) || key <= 0 || key > 2147483647) {
        return 'Bản ghi phương thức nhập/xuất thuốc không hợp lệ';
      }
      if (editKey !== null && editKey !== key) {
        return 'Bản ghi phương thức nhập/xuất thuốc không hợp lệ';
      }
      editKey = key;
      aliasKeys.push(keyName);
    }
  }
  const isEdit = editKey !== null;
  if (aliasKeys.length > 1) {
    for (const alias of ['keyvalue', 'id'] as const) {
      for (const keyName of matchingKeys(payload, alias)) {
        delete payload[keyName];
      }
    }
    payload.keyValue = editKey;
  }

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên';
  }

  // Audit do ForceIdentity/repo cấp, không tin client khai.
  for (const audit of [
    'creatorcode',
    'createtime',
    'lastmodifiercode',
    'lastmodifytime',
  ] as const) {
    for (const key of matchingKeys(entity, audit)) delete entity[key];
  }

  // entity.crkfsId không phải khóa API: khai thì phải khớp khóa
  // sửa, tạo mới cấm khai (identity do DB cấp).
  for (const key of matchingKeys(entity, 'crkfsid')) {
    const value = entity[key];
    if (value === undefined || value === null) continue;
    if (typeof value === 'string' && value.trim() === '') continue;
    const parsed =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && /^-?\d+$/.test(value.trim())
          ? Number(value.trim())
          : Number.NaN;
    if (!Number.isInteger(parsed) || parsed !== editKey) {
      return 'Bản ghi phương thức nhập/xuất thuốc không hợp lệ';
    }
  }

  for (const field of TEXT_FIELDS) {
    const keys = matchingKeys(entity, field.name);
    if (keys.length === 0) {
      if (!isEdit) return `Vui lòng nhập ${field.label}`;
      continue;
    }
    const seen = new Set<string>();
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
      seen.add(value.trim());
    }
    if (seen.size > 1) return `Vui lòng nhập ${field.label}`;
  }

  const crkbzKeys = matchingKeys(entity, 'crkbz');
  if (crkbzKeys.length === 0) {
    if (!isEdit) return 'Vui lòng chọn Cờ xuất/nhập kho';
  }
  const crkbzSeen = new Set<string>();
  for (const key of crkbzKeys) {
    const value = entity[key];
    const normalized =
      value === 0 || value === 1
        ? String(value)
        : typeof value === 'string'
          ? value.trim()
          : '';
    if (normalized !== '0' && normalized !== '1') {
      return 'Vui lòng chọn Cờ xuất/nhập kho';
    }
    entity[key] = normalized;
    crkbzSeen.add(normalized);
  }
  if (crkbzSeen.size > 1) return 'Vui lòng chọn Cờ xuất/nhập kho';

  const pxSeen = new Set<number>();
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
    pxSeen.add(px);
  }
  if (pxSeen.size > 1) return 'Trường Thứ tự phải là số nguyên';

  const ztSeen = new Set<string>();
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
    const on =
      value === true ||
      value === 1 ||
      (typeof value === 'string' &&
        ['1', 'true', 'on'].includes(value.trim().toLowerCase()));
    ztSeen.add(on ? '1' : '0');
  }
  if (ztSeen.size > 1) return 'Trạng thái Hiệu lực không hợp lệ';

  return null;
}
