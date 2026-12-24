/**
 * dot-2433 review vòng 32 (RehabChargeClassification phân loại phí
 * phục hồi, A169 Form PARTIAL + A172 SubmitForm):
 * RehabChargeClassification/Form.cshtml gốc bắt buộc Tổ chức
 * (OrganizeId select cây con) + Tên (Name) + Mã (Code) + Mã đầu
 * chữ (py); px Thứ tự text, zt checkbox Hiệu lực mặc định tích.
 * Controller gốc SubmitForm chỉ ép zt "true"->1 còn lại 0 lặng lẽ;
 * HOSP.API RehabChargeClassification_SubmitForm lấy khóa
 * Key(r,"sfflId","keyValue"), Ent overlay entity cũ khi sửa,
 * ApplyFlag zt, ForceIdentity(entity, Org(r)) — OrganizeId do
 * envelope phiên ép nên client không khai được (sanitize bỏ),
 * nhưng không Require Name/Code/py, repo chỉ chặn trùng Code
 * (mã null/rỗng không khớp equality). UI Next required đủ 3
 * trường nhưng gọi thẳng /api/base bỏ qua UI tạo được kf_sffl
 * mồ côi (tên/mã/py null), sửa explicit rỗng xóa tên/mã cũ, zt
 * lạ thành 0 lặng lẽ (tắt hiệu lực mà người gọi không biết).
 * BFF ép đúng form gốc phía server (tiền lệ dot-2427/28/29):
 * tạo mới 3 trường bắt buộc, sửa vắng mặt giữ overlay cũ,
 * explicit rỗng/lệch dạng bị chặn; px nếu có số nguyên int32;
 * zt nếu có 1/0/true/false/on/off/bool (rỗng = vắng mặt).
 * Khóa sửa nhận cả sfflId lẫn keyValue như Key gốc (UI gửi
 * keyValue + entity.sfflId), lệch dạng bị chặn. Khóa entity
 * khác hoa/thường vẫn nhận như Ent/Newtonsoft, chuỗi trim tại
 * chỗ. Hàm sửa payload đã sanitize và trả lỗi tiếng Việt hoặc
 * null khi hợp lệ.
 *
 * dot-2486 review vòng 63 slice 1 (A169/A170/A171/A172): khóa
 * quét cả khóa khác hoa/thường như ExtraToken của Key/P gốc
 * (SFFLID trước đây BFF tưởng tạo mới, API lại sửa overlay),
 * hai khóa sfflId/keyValue lệch nhau = mơ hồ chặn (API ưu tiên
 * sfflId lặng lẽ đè bản ghi khác), khóa number/bool/mảng chặn
 * (P biến thành chuỗi sửa bản ghi không tồn tại), entity.sfflId
 * nếu có phải khớp khóa sửa và cấm khi tạo mới (tiền lệ
 * dot-2481/2485; repo sửa ghi đè sfflId = khóa, tạo mới
 * Create(true, Guid) cấp PK mới). CreateTime/LastModifyTime là
 * audit server-owned bị cắt khỏi entity: Modify() chỉ đóng dấu
 * LastModifyTime, CreateTime tường minh khi sửa viết lại được
 * thời gian tạo (FIX-2B chỉ giữ cũ khi default), lệch dạng còn
 * làm Ent binding fail. GetFormJson thiếu/lệch khóa chặn 400
 * thay vì null giả; GetList keyword/keyWord/key (Keyword gốc)
 * nếu có phải chuỗi, lệch dạng thành chuỗi tìm kiếm rác.
 */
const TEXT_FIELDS = [
  { name: 'name', label: 'Tên' },
  { name: 'code', label: 'Mã' },
  { name: 'py', label: 'Mã đầu chữ' },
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

/** Khóa sfflId/keyValue mọi case: null = vắng (tạo mới), undefined = lệch. */
function editKeyOf(
  payload: Record<string, unknown>,
): string | null | undefined {
  let found: string | null = null;
  for (const keyName of ['sfflid', 'keyvalue'] as const) {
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

export function validateRehabChargeClassificationRead(
  payload: Record<string, unknown>,
): string | null {
  const key = editKeyOf(payload);
  if (key === null || key === undefined) {
    return 'Bản ghi phân loại phí phục hồi không hợp lệ';
  }
  return null;
}

export function validateRehabChargeClassificationList(
  payload: Record<string, unknown>,
): string | null {
  for (const keyName of ['keyword', 'key'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (value === undefined) continue;
      if (typeof value !== 'string') {
        return 'Từ khóa tìm kiếm không hợp lệ';
      }
      payload[key] = value.trim();
    }
  }
  return null;
}

export function validateRehabChargeClassificationSubmit(
  payload: Record<string, unknown>,
): string | null {
  const editKey = editKeyOf(payload);
  if (editKey === undefined) {
    return 'Bản ghi phân loại phí phục hồi không hợp lệ';
  }
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên';
  }

  for (const key of matchingKeys(entity, 'sfflid')) {
    const value = entity[key];
    if (
      typeof value !== 'string' ||
      value.trim() === '' ||
      !isEdit ||
      value.trim() !== editKey
    ) {
      return 'Bản ghi phân loại phí phục hồi không hợp lệ';
    }
    entity[key] = value.trim();
  }

  // Audit date do server đóng dấu (Create/Modify), client không khai.
  for (const field of ['createtime', 'lastmodifytime'] as const) {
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
