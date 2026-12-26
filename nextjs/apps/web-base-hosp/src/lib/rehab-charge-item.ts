/**
 * dot-2463 review vòng 55 slice 3 (RehabChargeItem hạng mục phí
 * phục hồi, A174 Form PARTIAL + A178 SubmitForm):
 * RehabChargeItem/Form.cshtml gốc bắt buộc Tổ chức (OrganizeId
 * select cây con) + Tên (Name) + Mã (Code) + Mã đầu chữ (py) +
 * Phương thức tính phí (CollectionMethod select enum
 * EnumCollectionMethod Service=1 Số lần dịch vụ / Time=2 Thời
 * lượng — Index gốc formatter 0=Thời lượng là lệch enum, form
 * gửi 1/2) + Phân loại (sfflCode select GetsfflBindSelect);
 * px Thứ tự text, zt checkbox Hiệu lực mặc định tích.
 * Controller gốc SubmitForm chỉ ép zt "true"->1 còn lại 0 lặng
 * lẽ; HOSP.API RehabChargeItem_SubmitForm lấy khóa
 * Key(r,"sfxmId","keyValue"), Ent overlay entity cũ khi sửa,
 * ApplyFlag zt, ForceIdentity(entity, Org(r)) — OrganizeId do
 * envelope phiên ép nên client không khai được (sanitize bỏ),
 * nhưng không Require trường nào, repo chỉ chặn trùng Code
 * (mã null/rỗng không khớp equality). UI Next required đủ nhưng
 * gọi thẳng /api/base bỏ qua UI tạo được kf_sfxm mồ côi
 * (tên/mã/py/phân loại null, CollectionMethod 0), sửa explicit
 * rỗng xóa tên/mã/phân loại cũ, CollectionMethod lạ ghi thẳng,
 * zt lạ thành 0 lặng lẽ. BFF ép đúng form gốc phía server
 * (tiền lệ dot-2433 RehabChargeClassification): tạo mới 4 text
 * + CollectionMethod 1/2 bắt buộc, sửa vắng mặt giữ overlay cũ,
 * explicit rỗng/lệch dạng bị chặn; px nếu có số nguyên int32;
 * zt nếu có 1/0/true/false/on/off/bool (rỗng = vắng mặt).
 * Khóa sửa nhận cả sfxmId lẫn keyValue như Key gốc, lệch dạng
 * bị chặn. Khóa entity khác hoa/thường vẫn nhận như
 * Ent/Newtonsoft, chuỗi trim tại chỗ, CollectionMethod số 1/2
 * ép chuỗi như select gốc. Hàm sửa payload đã sanitize và trả
 * lỗi tiếng Việt hoặc null khi hợp lệ.
 *
 * dot-2508 review vòng 70 slice 2 (A174 Form): khóa quét cả
 * khóa khác hoa/thường như P() của Key gốc (SFXMID trước đây
 * BFF tưởng tạo mới, API lại sửa overlay), hai alias
 * sfxmId/keyValue lệch nhau = mơ hồ chặn (API ưu tiên sfxmId
 * lặng lẽ đè bản ghi khác), khóa number/bool/mảng chặn (P biến
 * thành chuỗi sửa bản ghi không tồn tại), entity.sfxmId nếu có
 * phải khớp khóa sửa và cấm khi tạo mới (repo sửa ghi đè
 * sfxmId = khóa, tạo mới Create(true, Guid) cấp PK mới).
 * Submit chỉ giữ field form gốc: CreateTime/LastModifyTime là
 * audit server-owned (Modify chỉ đóng dấu LastModifyTime,
 * CreateTime tường minh khi sửa viết lại được thời gian tạo vì
 * FIX-2B chỉ giữ cũ khi default), dw/duration/sfflName/field
 * lạ ngoài form bị cắt (sửa overlay VO giữ dw/duration cũ).
 * GetFormJson thiếu/lệch khóa chặn 400 thay vì null giả;
 * GetList/GetsfflBindSelect keyword/keyWord/key (Keyword gốc)
 * nếu có phải chuỗi và alias không lệch nhau, lệch dạng thành
 * chuỗi tìm kiếm rác.
 *
 * dot-2513 review vòng 72 slice 1 (A174 Form): field trong entity
 * trùng khác hoa/thường giá trị lệch (Name/name, CollectionMethod
 * 1/2, px/zt lệch) trước đây mỗi alias tự hợp lệ rồi cả hai gửi
 * lên, Ent/Newtonsoft last-wins mơ hồ; entity/Entity trùng cấp
 * cao nhất validator chỉ đọc bản entity, bản Entity lệch lọt lên
 * thắng last-wins. Nay entity chỉ nhận đúng một khóa (chuẩn hóa
 * 'entity'), alias trùng gộp về khóa chuẩn, giá trị chuẩn hóa
 * lệch = chặn.
 *
 * dot-2583 review95 (A174 Form): px gốc là input text bind int
 * .NET nên "+12" hợp lệ; regex cũ ^-?\d+$ chặn oan dấu +.
 * Nay nhận [+-]?\d+ vẫn trong int32, dạng khác fail-closed.
 */
// dot-2754 review137 X-22: Code/py/sfflCode mã rác
// fail-closed isBadKeyText (tier1 py khai 'text' nên lọt);
// tên khoảng trắng và px/zt rỗng giữ nguyên.
import { isBadKeyText } from './alias-guard';

const TEXT_FIELDS = [
  { name: 'name', canonical: 'Name', label: 'Tên', key: false },
  { name: 'code', canonical: 'Code', label: 'Mã', key: true },
  { name: 'py', canonical: 'py', label: 'Mã đầu chữ', key: true },
  {
    name: 'sfflcode',
    canonical: 'sfflCode',
    label: 'Phân loại',
    key: true,
  },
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

/**
 * Gộp alias trùng khác hoa/thường của một field về khóa chuẩn:
 * giá trị đã chuẩn hóa phải nhất quán, lệch = mơ hồ (Ent/
 * Newtonsoft last-wins) trả false. absent = mọi alias vắng/
 * rỗng-chuỗi (px/zt/PK) nên không đặt khóa chuẩn.
 */
function mergeAliases(
  entity: Record<string, unknown>,
  lowerName: string,
  canonical: string,
  normalize: (
    value: unknown,
  ) => { comparable: string; output: unknown } | 'absent' | null,
): boolean {
  const keys = matchingKeys(entity, lowerName);
  if (keys.length === 0) return true;
  let merged: { comparable: string; output: unknown } | null = null;
  for (const key of keys) {
    const normalized = normalize(entity[key]);
    if (normalized === null) return false;
    if (normalized === 'absent') continue;
    if (merged !== null && merged.comparable !== normalized.comparable) {
      return false;
    }
    if (merged === null) merged = normalized;
  }
  for (const key of keys) delete entity[key];
  if (merged !== null) entity[canonical] = merged.output;
  return true;
}

/** Field form gốc được giữ trong entity submit (còn lại cắt). */
const ENTITY_FIELDS = new Set([
  'sfxmid',
  'name',
  'code',
  'py',
  'collectionmethod',
  'sfflcode',
  'px',
  'zt',
]);

/** Khóa sfxmId/keyValue mọi case: null = vắng (tạo mới), undefined = lệch. */
function editKeyOf(
  payload: Record<string, unknown>,
): string | null | undefined {
  let found: string | null = null;
  for (const keyName of ['sfxmid', 'keyvalue'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (value === undefined) continue;
      if (typeof value === 'string' && value.trim() === '') continue;
      if (typeof value !== 'string') return undefined;
      const trimmed = value.trim();
      payload[key] = trimmed;
      if (found !== null && found !== trimmed) return undefined;
      found = trimmed;
    }
  }
  return found;
}

export function validateRehabChargeItemRead(
  payload: Record<string, unknown>,
): string | null {
  const key = editKeyOf(payload);
  if (key === null || key === undefined) {
    return 'Bản ghi hạng mục phí phục hồi không hợp lệ';
  }
  return null;
}

export function validateRehabChargeItemList(
  payload: Record<string, unknown>,
): string | null {
  let found: string | null = null;
  for (const keyName of ['keyword', 'key'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (value === undefined) continue;
      if (typeof value !== 'string') {
        return 'Từ khóa tìm kiếm không hợp lệ';
      }
      const trimmed = value.trim();
      payload[key] = trimmed;
      if (trimmed === '') continue;
      if (found !== null && found !== trimmed) {
        return 'Từ khóa tìm kiếm không hợp lệ';
      }
      found = trimmed;
    }
  }
  return null;
}

export function validateRehabChargeItemSubmit(
  payload: Record<string, unknown>,
): string | null {
  const editKey = editKeyOf(payload);
  if (editKey === undefined) {
    return 'Bản ghi hạng mục phí phục hồi không hợp lệ';
  }
  const isEdit = editKey !== null;

  // entity/Entity trùng cấp cao nhất: backend bind property
  // case-insensitive last-wins mơ hồ — chỉ nhận đúng một khóa,
  // chuẩn hóa về 'entity'.
  const entityKeys = matchingKeys(payload, 'entity');
  if (entityKeys.length > 1) {
    return 'Bản ghi hạng mục phí phục hồi không hợp lệ';
  }
  const entity =
    entityKeys.length === 1 ? payload[entityKeys[0]] : undefined;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên';
  }
  if (entityKeys[0] !== 'entity') {
    delete payload[entityKeys[0]];
    payload.entity = entity;
  }

  // Audit date + field ngoài form gốc do server/overlay giữ, client không khai.
  for (const key of Object.keys(entity)) {
    if (!ENTITY_FIELDS.has(key.toLowerCase())) delete entity[key];
  }

  if (
    !mergeAliases(entity, 'sfxmid', 'sfxmId', (value) => {
      if (typeof value === 'string' && value.trim() === '') return 'absent';
      return typeof value === 'string'
        ? { comparable: value.trim(), output: value.trim() }
        : null;
    })
  ) {
    return 'Bản ghi hạng mục phí phục hồi không hợp lệ';
  }
  if (
    entity.sfxmId !== undefined &&
    (!isEdit || entity.sfxmId !== editKey)
  ) {
    return 'Bản ghi hạng mục phí phục hồi không hợp lệ';
  }

  for (const field of TEXT_FIELDS) {
    const present = matchingKeys(entity, field.name).length > 0;
    if (!present) {
      if (!isEdit) return `Vui lòng nhập ${field.label}`;
      continue;
    }
    if (
      field.key &&
      matchingKeys(entity, field.name).some(
        (k) =>
          typeof entity[k] === 'string' &&
          (entity[k] as string).trim() !== '' &&
          isBadKeyText((entity[k] as string).trim()),
      )
    ) {
      return `Trường ${field.label} không hợp lệ`;
    }
    if (
      !mergeAliases(entity, field.name, field.canonical, (value) =>
        typeof value === 'string' && value.trim() !== ''
          ? { comparable: value.trim(), output: value.trim() }
          : null,
      )
    ) {
      return `Vui lòng nhập ${field.label}`;
    }
  }

  const cmPresent = matchingKeys(entity, 'collectionmethod').length > 0;
  if (!cmPresent && !isEdit) {
    return 'Vui lòng chọn Phương thức tính phí';
  }
  if (
    !mergeAliases(entity, 'collectionmethod', 'CollectionMethod', (value) => {
      const cm =
        typeof value === 'number'
          ? String(value)
          : typeof value === 'string'
            ? value.trim()
            : '';
      return cm === '1' || cm === '2'
        ? { comparable: cm, output: cm }
        : null;
    })
  ) {
    return 'Vui lòng chọn Phương thức tính phí';
  }

  if (
    !mergeAliases(entity, 'px', 'px', (value) => {
      if (typeof value === 'string' && value.trim() === '') return 'absent';
      const px =
        typeof value === 'number'
          ? value
          : typeof value === 'string' && /^[+-]?\d+$/.test(value.trim())
            ? Number(value.trim())
            : Number.NaN;
      return Number.isInteger(px) && px >= -2147483648 && px <= 2147483647
        ? { comparable: String(px), output: px }
        : null;
    })
  ) {
    return 'Trường Thứ tự phải là số nguyên';
  }

  if (
    !mergeAliases(entity, 'zt', 'zt', (value) => {
      if (typeof value === 'string' && value.trim() === '') return 'absent';
      const valid =
        typeof value === 'boolean' ||
        value === 1 ||
        value === 0 ||
        (typeof value === 'string' &&
          FLAG_VALUES.has(value.trim().toLowerCase()));
      if (!valid) return null;
      const on =
        value === true ||
        value === 1 ||
        (typeof value === 'string' &&
          ['1', 'true', 'on'].includes(value.trim().toLowerCase()));
      return {
        comparable: on ? '1' : '0',
        output: typeof value === 'string' ? value.trim() : value,
      };
    })
  ) {
    return 'Trạng thái Hiệu lực không hợp lệ';
  }

  return null;
}
