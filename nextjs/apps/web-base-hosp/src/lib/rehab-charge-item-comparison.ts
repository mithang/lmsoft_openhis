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
 *
 * dot-2513 review vòng 72 slice 1 (A180 Form/A185 Index): field
 * trong entity trùng khác hoa/thường giá trị lệch (hai mã đối
 * chiếu, zt 1/0) trước đây mỗi alias tự hợp lệ rồi cả hai gửi
 * lên, Ent/Newtonsoft last-wins mơ hồ; entity/Entity trùng cấp
 * cao nhất validator chỉ đọc bản entity, bản Entity lệch lọt lên
 * thắng last-wins. Nay entity chỉ nhận đúng một khóa (chuẩn hóa
 * 'entity'), alias trùng gộp về khóa chuẩn, giá trị chuẩn hóa
 * lệch = chặn.
 *
 * dot-2550 review vòng 84 slice 2 (A180 Form/A183 lookup/A185
 * Index): Index gốc chỉ Tạo mới + Sửa, không nút Xóa — trang
 * Next bỏ deleteAction; DeleteForm vẫn là action gốc nên BFF
 * validate khóa fail-closed (thiếu/lệch dạng/alias lệch/entity
 * PK lệch chặn 400 thay vì lọt upstream Key/P ép kiểu). Cả hai
 * floating selector Form gốc minlength 2 nên lookup BFF bắt
 * keyword trim >=2 ký tự như UI; lưới Index keyword tự do giữ
 * nguyên.
 */
import { isBadKeyText } from './alias-guard';

const CODE_FIELDS = [
  {
    name: 'kfsfxmcode',
    canonical: 'kfsfxmCode',
    label: 'Mã hạng mục phục hồi chức năng',
  },
  { name: 'xtsfxmcode', canonical: 'xtsfxmCode', label: 'HIS Mã hạng mục' },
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
 * rỗng (zt/PK) nên không đặt khóa chuẩn.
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

/** Keyword alias nhất quán đã trim: null = vắng/rỗng, undefined = lệch. */
function keywordOf(
  payload: Record<string, unknown>,
): string | null | undefined {
  let found: string | null = null;
  for (const keyName of ['keyword', 'key'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (value === undefined) continue;
      if (typeof value !== 'string') return undefined;
      const trimmed = value.trim();
      payload[key] = trimmed;
      if (trimmed === '') continue;
      if (found !== null && found !== trimmed) return undefined;
      found = trimmed;
    }
  }
  return found;
}

export function validateRehabChargeItemComparisonList(
  payload: Record<string, unknown>,
): string | null {
  return keywordOf(payload) === undefined
    ? 'Từ khóa tìm kiếm không hợp lệ'
    : null;
}

/**
 * Lookup Form gốc minlength 2: keyword trim phải >=2 ký tự.
 * dot-2596 (review99 A183): thêm trần 128 ký tự + chặn ký tự
 * điều khiển — trước đây keyword dài tùy ý/nhúng NUL-xuống
 * dòng lọt thẳng vào LIKE upstream (SQL gốc
 * GetRehabChargeItemList), trái cap chống lạm dụng BFF của
 * các họ lookup/notice khác.
 */
export function validateRehabChargeItemComparisonLookup(
  payload: Record<string, unknown>,
): string | null {
  const keyword = keywordOf(payload);
  if (
    keyword === undefined ||
    keyword === null ||
    keyword.length < 2 ||
    keyword.length > 128 ||
    // eslint-disable-next-line no-control-regex
    /[\u0000-\u001f\u007f]/.test(keyword)
  ) {
    return 'Từ khóa tìm kiếm không hợp lệ';
  }
  // dot-2599 (review100 A183): gốc GetRehabBindSelect chỉ
  // keyword + OrganizeId (API lấy Org(r) envelope phiên);
  // trước đây param lạ (orgId/scopeOrganizeId/page rác/entity)
  // và alias keyword+key trùng cùng lọt upstream. Chỉ giữ
  // keyword chuẩn hóa duy nhất như các validator đọc khác.
  for (const key of Object.keys(payload)) delete payload[key];
  payload.keyword = keyword;
  return null;
}

/**
 * DeleteForm gốc (không nút Xóa ở Index): khóa bắt buộc đúng
 * dạng, alias sfxmdzId/keyValue nhất quán; entity nếu có phải
 * là record và PK entity (mọi case) khớp khóa xóa.
 */
export function validateRehabChargeItemComparisonDelete(
  payload: Record<string, unknown>,
): string | null {
  const key = editKeyOf(payload);
  if (key === null || key === undefined) {
    return 'Bản ghi đối chiếu hạng mục phục hồi không hợp lệ';
  }
  const entityKeys = matchingKeys(payload, 'entity');
  if (entityKeys.length > 1) {
    return 'Bản ghi đối chiếu hạng mục phục hồi không hợp lệ';
  }
  if (entityKeys.length === 1) {
    const entity = payload[entityKeys[0]];
    if (!isPlainRecord(entity)) {
      return 'Bản ghi đối chiếu hạng mục phục hồi không hợp lệ';
    }
    for (const pkKey of matchingKeys(entity, 'sfxmdzid')) {
      const value = entity[pkKey];
      if (typeof value !== 'string' || value.trim() !== key) {
        return 'Bản ghi đối chiếu hạng mục phục hồi không hợp lệ';
      }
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

  // entity/Entity trùng cấp cao nhất: backend bind property
  // case-insensitive last-wins mơ hồ — chỉ nhận đúng một khóa,
  // chuẩn hóa về 'entity'.
  const entityKeys = matchingKeys(payload, 'entity');
  if (entityKeys.length > 1) {
    return 'Bản ghi đối chiếu hạng mục phục hồi không hợp lệ';
  }
  const entity =
    entityKeys.length === 1 ? payload[entityKeys[0]] : undefined;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Mã hạng mục phục hồi chức năng';
  }
  if (entityKeys[0] !== 'entity') {
    delete payload[entityKeys[0]];
    payload.entity = entity;
  }

  // Audit date + field ngoài form gốc (tên VO join/giá/thời lượng/px) bị cắt.
  for (const key of Object.keys(entity)) {
    if (!ENTITY_FIELDS.has(key.toLowerCase())) delete entity[key];
  }

  if (
    !mergeAliases(entity, 'sfxmdzid', 'sfxmdzId', (value) => {
      if (typeof value === 'string' && value.trim() === '') return 'absent';
      return typeof value === 'string'
        ? { comparable: value.trim(), output: value.trim() }
        : null;
    })
  ) {
    return 'Bản ghi đối chiếu hạng mục phục hồi không hợp lệ';
  }
  if (
    entity.sfxmdzId !== undefined &&
    (!isEdit || entity.sfxmdzId !== editKey)
  ) {
    return 'Bản ghi đối chiếu hạng mục phục hồi không hợp lệ';
  }

  for (const field of CODE_FIELDS) {
    const present = matchingKeys(entity, field.name).length > 0;
    if (!present) {
      if (!isEdit) return `Vui lòng nhập ${field.label}`;
      continue;
    }
    if (
      !mergeAliases(entity, field.name, field.canonical, (value) =>
        typeof value === 'string' &&
        value.trim() !== '' &&
        // dot-2874 review156: hai mã đối chiếu là FK kf/xt_sfxm,
        // key-check như strict fk (trước mã rác qua tier1).
        !isBadKeyText(value.trim())
          ? { comparable: value.trim(), output: value.trim() }
          : null,
      )
    ) {
      return `Vui lòng nhập ${field.label}`;
    }
  }

  if (
    !mergeAliases(entity, 'zt', 'zt', (value) => {
      if (
        value === null ||
        (typeof value === 'string' && value.trim() === '')
      ) {
        return 'absent';
      }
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
  if (isEdit && entity.zt === undefined) {
    return 'Trạng thái Hiệu lực không hợp lệ';
  }

  return null;
}
