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
 */
const TEXT_FIELDS = [
  { name: 'name', label: 'Tên' },
  { name: 'code', label: 'Mã' },
  { name: 'py', label: 'Mã đầu chữ' },
  { name: 'sfflcode', label: 'Phân loại' },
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

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên';
  }

  for (const key of matchingKeys(entity, 'sfxmid')) {
    const value = entity[key];
    if (typeof value === 'string' && value.trim() === '') {
      delete entity[key];
      continue;
    }
    if (typeof value !== 'string' || !isEdit || value.trim() !== editKey) {
      return 'Bản ghi hạng mục phí phục hồi không hợp lệ';
    }
    entity[key] = value.trim();
  }

  // Audit date + field ngoài form gốc do server/overlay giữ, client không khai.
  for (const key of Object.keys(entity)) {
    if (!ENTITY_FIELDS.has(key.toLowerCase())) delete entity[key];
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
      entity[key] = value.trim();
    }
  }

  const cmKeys = matchingKeys(entity, 'collectionmethod');
  if (cmKeys.length === 0) {
    if (!isEdit) return 'Vui lòng chọn Phương thức tính phí';
  }
  for (const key of cmKeys) {
    const value = entity[key];
    const cm =
      typeof value === 'number'
        ? String(value)
        : typeof value === 'string'
          ? value.trim()
          : '';
    if (cm !== '1' && cm !== '2') {
      return 'Vui lòng chọn Phương thức tính phí';
    }
    entity[key] = cm;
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
