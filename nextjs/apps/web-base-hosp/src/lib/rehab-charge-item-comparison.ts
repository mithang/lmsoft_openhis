/**
 * dot-2464 review vòng 56 slice 1 (RehabChargeItemComparison đối
 * chiếu hạng mục phục hồi, A180 Form + A182/A183 lookup + A185
 * Index PARTIAL): RehabChargeItemComparison/Form.cshtml gốc bắt
 * buộc Tổ chức (OrganizeId select cây con) + Tên hạng mục phục
 * hồi chức năng (kfsfxmName, floating selector
 * GetRehabBindSelect) + HIS Tên hạng mục (xtsfxmName,
 * GetHisBindSelect) + Mã hạng mục phục hồi chức năng
 * (kfsfxmCode) + HIS Mã hạng mục (xtsfxmCode); zt checkbox Hiệu
 * lực mặc định tích. Entity xt_kf_sfxmdz chỉ lưu 2 mã + zt (tên
 * là VO join kf_sfxm/xt_sfxm, UI submitExclude) nên BFF ép 2 mã
 * phía server, không ép tên (UI không gửi tên). Controller gốc
 * SubmitForm chỉ ép zt "true"->1 còn lại 0 lặng lẽ; HOSP.API
 * RehabChargeItemComparison_SubmitForm lấy khóa
 * Key(r,"sfxmdzId","keyValue"), Ent overlay VO cũ khi sửa,
 * ApplyFlag zt, ForceIdentity(entity, Org(r)) — OrganizeId do
 * envelope phiên ép nên client không khai được (sanitize bỏ),
 * nhưng không Require mã nào, repo Insert thẳng/Update toàn
 * entity (chỉ khôi phục CreatorCode/CreateTime). UI Next
 * required đủ nhưng gọi thẳng /api/base bỏ qua UI tạo được đối
 * chiếu mồ côi (2 mã null/rỗng), sửa explicit rỗng xóa mã cũ,
 * zt lạ thành 0 lặng lẽ. Riêng zt khi sửa: VO overlay 8 cột
 * KHÔNG có zt nên vắng mặt/rỗng không giữ cũ như các họ khác —
 * ApplyFlag bỏ qua, entity.zt=null, Update ghi zt=null; UI luôn
 * gửi zt (checkbox mặc định 1 như gốc) nên BFF bắt buộc zt hợp
 * lệ khi sửa. Tạo mới zt vắng mặt giữ mặc định "1" của
 * ApplyFlag/checkbox gốc. Khóa sửa nhận cả sfxmdzId lẫn
 * keyValue như Key gốc, lệch dạng bị chặn; entity.sfxmdzId nếu
 * có phải khớp khóa sửa (Ent overlay ghi đè PK cũ). Khóa entity
 * khác hoa/thường vẫn nhận như Ent/Newtonsoft, chuỗi trim tại
 * chỗ. Hàm sửa payload đã sanitize và trả lỗi tiếng Việt hoặc
 * null khi hợp lệ.
 *
 * dot-2508 review vòng 70 slice 2 (A180 Form/A185 Index): khóa
 * quét cả khóa khác hoa/thường như P() của Key gốc (SFXMDZID
 * trước đây BFF tưởng tạo mới, API lại sửa overlay), hai alias
 * sfxmdzId/keyValue lệch nhau = mơ hồ chặn, khóa
 * number/bool/mảng chặn (P biến thành chuỗi). Submit chỉ giữ
 * field entity form gốc (2 mã + zt + PK): CreateTime/
 * LastModifyTime audit server-owned bị cắt (CreateTime tường
 * minh khi sửa viết lại được thời gian tạo, FIX-2B chỉ giữ cũ
 * khi default), tên VO join/dj/xtsfxm_duration/px/field lạ
 * ngoài form bị cắt thay vì lọt Ent. GetFormJson thiếu/lệch
 * khóa chặn 400 thay vì null giả; GetList/GetRehabBindSelect/
 * GetHisBindSelect keyword/keyWord/key (Keyword gốc) nếu có
 * phải chuỗi và alias không lệch nhau.
 */
const CODE_FIELDS = [
  { name: 'kfsfxmcode', label: 'Mã hạng mục phục hồi chức năng' },
  { name: 'xtsfxmcode', label: 'HIS Mã hạng mục' },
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

/** Field entity form gốc được giữ trong submit (còn lại cắt). */
const ENTITY_FIELDS = new Set([
  'sfxmdzid',
  'kfsfxmcode',
  'xtsfxmcode',
  'zt',
]);

/** Khóa sfxmdzId/keyValue mọi case: null = vắng (tạo mới), undefined = lệch. */
function editKeyOf(
  payload: Record<string, unknown>,
): string | null | undefined {
  let found: string | null = null;
  for (const keyName of ['sfxmdzid', 'keyvalue'] as const) {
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

export function validateRehabChargeItemComparisonRead(
  payload: Record<string, unknown>,
): string | null {
  const key = editKeyOf(payload);
  if (key === null || key === undefined) {
    return 'Bản ghi đối chiếu hạng mục phục hồi không hợp lệ';
  }
  return null;
}

export function validateRehabChargeItemComparisonList(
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

export function validateRehabChargeItemComparisonSubmit(
  payload: Record<string, unknown>,
): string | null {
  const editKey = editKeyOf(payload);
  if (editKey === undefined) {
    return 'Bản ghi đối chiếu hạng mục phục hồi không hợp lệ';
  }
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Mã hạng mục phục hồi chức năng';
  }

  // Audit date + field ngoài form gốc (tên VO join/giá/thời lượng/px) bị cắt.
  for (const key of Object.keys(entity)) {
    if (!ENTITY_FIELDS.has(key.toLowerCase())) delete entity[key];
  }

  for (const key of matchingKeys(entity, 'sfxmdzid')) {
    const value = entity[key];
    if (typeof value === 'string' && value.trim() === '') {
      delete entity[key];
      continue;
    }
    if (typeof value !== 'string' || !isEdit || value.trim() !== editKey) {
      return 'Bản ghi đối chiếu hạng mục phục hồi không hợp lệ';
    }
    entity[key] = value.trim();
  }

  for (const field of CODE_FIELDS) {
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

  const ztKeys = matchingKeys(entity, 'zt');
  let hasZt = false;
  for (const key of ztKeys) {
    const value = entity[key];
    if (
      value === null ||
      (typeof value === 'string' && value.trim() === '')
    ) {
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
    hasZt = true;
  }
  if (isEdit && !hasZt) {
    return 'Trạng thái Hiệu lực không hợp lệ';
  }

  return null;
}
