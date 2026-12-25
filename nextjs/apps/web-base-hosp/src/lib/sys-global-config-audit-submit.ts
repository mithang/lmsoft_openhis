/**
 * dot-2577 review vòng 93 slice 2 (X-22/X-23, residual r92):
 * SysGlobalConfig_SubmitForm đã có validator dot-2454 ép
 * Tên/Mã/Giá trị bắt buộc khi tạo, Memo/px/zt đúng dạng và khóa
 * sửa khớp entity.Id, nhưng chưa cắt audit/identity/entity/
 * top-level thừa, chưa gộp alias khác hoa/thường.
 *
 * Đối chiếu gốc: Form.cshtml (Areas/Sys/Views/SysGlobalConfig)
 * chỉ post Name/Code/Value/Memo/px/zt, sửa kèm keyValue trên
 * URL; controller gốc ép zt "true"->"1" còn lại "0" rồi repo
 * SubmitForm. HOSP.API BaseController.Catalog
 * SysGlobalConfig_SubmitForm: Key(r)=P(keyValue,id) lấy khóa
 * đầu không phân biệt hoa/thường, Ent<SysGlobalConfigEntity>
 * overlay entity cũ khi sửa (Newtonsoft bind prop không phân
 * biệt hoa/thường, field lạ bị bỏ lặng), ApplyFlag zt đọc
 * entity token đầu tiên khớp zt, ForceIdentity(entity,r,null)
 * ép CreatorCode (tạo)/LastModifierCode từ envelope phiên.
 * SysGlobalConfigEntity đúng 11 prop Id/Name/Code/Value/Memo/
 * CreateTime/CreatorCode/LastModifyTime/LastModifierCode/px/zt
 * (không OrganizeId); repo sửa entity.Modify(keyValue) đóng
 * PK/LastModifierCode/LastModifyTime + khôi phục CreatorCode/
 * CreateTime cũ, tạo entity.Create(true) sinh PK + đóng
 * CreatorCode/CreateTime/zt="1". UI Next BaseCrudClient gửi
 * {entity:{Name,Code,Value,Memo?,px?,zt}} khi tạo, thêm
 * keyValue + entity.Id khi sửa; CreateTime/LastModifyTime chỉ
 * cột hideInForm, không vào payload.
 *
 * Lệch thật tại base: entity kèm CreatorCode/CreateTime/
 * LastModifierCode/LastModifyTime/OrganizeId/field lạ và
 * top-level scopeOrganizeId/orgScope/page/rows/entityList/
 * trường phẳng lọt nguyên qua BFF tới API (sanitize toàn cục
 * cắt một phần identity/audit nhưng không cắt field lạ/top-
 * level thừa); alias Name/name, Value/value, px/PX, zt/ZT,
 * Entity/entity, keyValue/id lệch giá trị mơ hồ theo thứ tự
 * khóa JSON ở Ent/ApplyFlag/Key; sửa chỉ kèm audit/field lạ
 * thành ghi chạm audit thành công giả sau khi prune.
 *
 * Validator này chạy TRƯỚC validator dot-2454 trong dispatch:
 * allowlist đúng param gốc {keyValue?,entity:{Name,Code,Value,
 * Memo,px,zt,Id?}} và cắt phần còn lại gồm audit/identity/
 * scopeOrganizeId/orgScope (ghi luôn theo phiên, action này
 * không được BFF cấp orgScope). Alias mọi hoa/thường vẫn nhận
 * như API gốc nhưng mọi khóa cùng trường phải khớp giá trị đã
 * chuẩn hóa, lệch = mơ hồ chặn; entity vắng/list/phẳng không
 * thay entity được (không tạo/xóa lặng qua entityList/list/
 * data), sửa sau prune không còn trường form thật bị chặn.
 * Payload hợp lệ UI qua nguyên dạng; lỗi chỉ nêu tên trường,
 * không echo Giá trị cấu hình. Hàm sửa payload đã sanitize,
 * trả lỗi tiếng Việt hoặc null; validator dot-2454 phía sau
 * kiểm lại required/Memo/px/zt/khóa (phòng thủ 2 lớp).
 */

const REQUIRED_FIELDS = [
  { lower: 'name', canonical: 'Name', label: 'Tên' },
  { lower: 'code', canonical: 'Code', label: 'Mã' },
  { lower: 'value', canonical: 'Value', label: 'Giá trị' },
] as const;

import { hasFoldedAliasKey, isBadKeyText } from './alias-guard';

const FLAG_ON = new Set(['1', 'true', 'on']);
const FLAG_OFF = new Set(['0', 'false', 'off']);
const RECORD_ERROR = 'Bản ghi cấu hình toàn cục không hợp lệ';

// dot-2659 review120: alias gấp padded/fullwidth/zero-width
// của khóa/field/audit chặn fail-closed (alias-guard).
const TOP_KNOWN_LOWERS: ReadonlySet<string> = new Set([
  'keyword',
  'keyvalue',
  'id',
  'entity',
]);
const ENTITY_KNOWN_LOWERS: ReadonlySet<string> = new Set([
  'name',
  'code',
  'value',
  'memo',
  'px',
  'zt',
  'id',
]);

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function matchingKeys(
  record: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(record).filter((k) => k.toLowerCase() === lowerName);
}

/** Chuẩn hóa entity về allowlist form gốc; lỗi tiếng Việt khi lệch. */
function normalizeEntity(
  entity: Record<string, unknown>,
  editKey: string | null,
): Record<string, unknown> | string {
  if (hasFoldedAliasKey(entity, ENTITY_KNOWN_LOWERS)) {
    return RECORD_ERROR;
  }
  const out: Record<string, unknown> = {};
  const isEdit = editKey !== null;

  for (const field of REQUIRED_FIELDS) {
    let seen: string | null = null;
    for (const key of matchingKeys(entity, field.lower)) {
      const value = entity[key];
      if (typeof value !== 'string' || value.trim() === '') {
        return `Vui lòng nhập ${field.label}`;
      }
      const trimmed = value.trim();
      if (seen !== null && seen !== trimmed) {
        return `Vui lòng nhập ${field.label}`;
      }
      seen = trimmed;
    }
    if (seen === null) {
      if (!isEdit) return `Vui lòng nhập ${field.label}`;
    } else {
      out[field.canonical] = seen;
    }
  }

  let memo: string | null = null;
  for (const key of matchingKeys(entity, 'memo')) {
    const value = entity[key];
    if (typeof value !== 'string') return 'Trường Mô tả không hợp lệ';
    const trimmed = value.trim();
    if (memo !== null && memo !== trimmed) {
      return 'Trường Mô tả không hợp lệ';
    }
    memo = trimmed;
  }
  if (memo !== null) out.Memo = memo;

  // px rỗng = vắng mặt như dot-2454; alias rỗng cạnh giá trị
  // thật là mơ hồ thứ tự khóa ở Ent nên chặn thay vì bỏ lặng.
  let px: number | null = null;
  let pxSeen = false;
  let pxEmpty = false;
  for (const key of matchingKeys(entity, 'px')) {
    pxSeen = true;
    const value = entity[key];
    if (typeof value === 'string' && value.trim() === '') {
      pxEmpty = true;
      continue;
    }
    const parsed =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && /^-?\d+$/.test(value.trim())
          ? Number(value.trim())
          : Number.NaN;
    if (
      !Number.isInteger(parsed) ||
      parsed < -2147483648 ||
      parsed > 2147483647
    ) {
      return 'Trường Thứ tự phải là số nguyên';
    }
    if (px !== null && px !== parsed) {
      return 'Trường Thứ tự phải là số nguyên';
    }
    px = parsed;
  }
  if (pxSeen && pxEmpty && px !== null) {
    return 'Trường Thứ tự phải là số nguyên';
  }
  if (px !== null) out.px = px;

  // zt rỗng = vắng mặt như dot-2454; alias phải cùng nghĩa
  // bật/tắt, một alias giữ nguyên dạng UI ('1'/'0'/bool),
  // nhiều alias gộp canonical '1'/'0' cho ApplyFlag.
  let ztOn: boolean | null = null;
  let ztKept: unknown;
  let ztCount = 0;
  let ztEmpty = false;
  for (const key of matchingKeys(entity, 'zt')) {
    const value = entity[key];
    if (typeof value === 'string' && value.trim() === '') {
      ztEmpty = true;
      continue;
    }
    const on =
      typeof value === 'boolean'
        ? value
        : value === 1
          ? true
          : value === 0
            ? false
            : typeof value === 'string' &&
                FLAG_ON.has(value.trim().toLowerCase())
              ? true
              : typeof value === 'string' &&
                  FLAG_OFF.has(value.trim().toLowerCase())
                ? false
                : null;
    if (on === null) return 'Trạng thái Hiệu lực không hợp lệ';
    if (ztOn !== null && ztOn !== on) {
      return 'Trạng thái Hiệu lực không hợp lệ';
    }
    ztOn = on;
    ztCount += 1;
    ztKept = typeof value === 'string' ? value.trim() : value;
  }
  if (ztEmpty && ztOn !== null) return 'Trạng thái Hiệu lực không hợp lệ';
  if (ztOn !== null) out.zt = ztCount > 1 ? (ztOn ? '1' : '0') : ztKept;

  let entityId: string | null = null;
  for (const key of matchingKeys(entity, 'id')) {
    const value = entity[key];
    if (
      typeof value !== 'string' ||
      value.trim() === '' ||
      !isEdit ||
      value.trim() !== editKey
    ) {
      return RECORD_ERROR;
    }
    entityId = value.trim();
  }
  if (entityId !== null) out.Id = entityId;

  // Sửa mà sau prune chỉ còn Id/audit/field lạ = không có
  // trường form thật để ghi, chặn thay vì chạm audit giả.
  if (
    isEdit &&
    !('Name' in out) &&
    !('Code' in out) &&
    !('Value' in out) &&
    !('Memo' in out) &&
    !('px' in out) &&
    !('zt' in out)
  ) {
    return 'Vui lòng nhập ít nhất một trường trước khi lưu';
  }

  return out;
}

export function validateSysGlobalConfigAuditWrite(
  payload: Record<string, unknown>,
): string | null {
  if (hasFoldedAliasKey(payload, TOP_KNOWN_LOWERS)) {
    return RECORD_ERROR;
  }
  // Khóa sửa keyValue/id mọi hoa/thường: chuỗi trắng = vắng
  // mặt như P gốc (rơi xuống alias kế), lệch giá trị = mơ hồ.
  let editKey: string | null = null;
  let editKeyName = 'keyValue';
  let editKeyCount = 0;
  for (const keyName of ['keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') continue;
      if (typeof value !== 'string') return RECORD_ERROR;
      const trimmed = value.trim();
      // dot-2659: khóa chuỗi whitespace/phẩy/control nội bộ
      // là identity không thể tồn tại (core/catalog dot-2656).
      if (isBadKeyText(trimmed)) return RECORD_ERROR;
      if (editKey !== null && editKey !== trimmed) return RECORD_ERROR;
      editKey = trimmed;
      editKeyName = key;
      editKeyCount += 1;
    }
  }
  // Một alias khóa duy nhất giữ nguyên spelling đã gửi
  // (KeyValue/id như API gốc nhận); nhiều alias gộp keyValue.
  if (editKeyCount > 1) editKeyName = 'keyValue';

  // entity mọi hoa/thường phải là object và khớp nhau sau
  // chuẩn hóa; vắng/list/phẳng không thay entity được.
  const entityKeys = matchingKeys(payload, 'entity');
  if (entityKeys.length === 0) return 'Vui lòng nhập Tên';
  let entity: Record<string, unknown> | null = null;
  for (const key of entityKeys) {
    const raw = payload[key];
    if (!isPlainRecord(raw)) return RECORD_ERROR;
    const normalized = normalizeEntity(raw, editKey);
    if (typeof normalized === 'string') return normalized;
    if (entity !== null) {
      // zt true/'on'/1 cùng nghĩa bật dù dạng giữ nguyên khác
      // nhau giữa hai alias entity; so nghĩa rồi gộp canonical.
      const semantic = (e: Record<string, unknown>) => ({
        ...e,
        ...('zt' in e
          ? {
              zt:
                e.zt === true ||
                e.zt === 1 ||
                (typeof e.zt === 'string' &&
                  FLAG_ON.has(e.zt.trim().toLowerCase()))
                  ? '1'
                  : '0',
            }
          : {}),
      });
      if (
        JSON.stringify(semantic(entity)) !==
        JSON.stringify(semantic(normalized))
      ) {
        return RECORD_ERROR;
      }
      if ('zt' in entity) entity.zt = semantic(entity).zt;
    } else {
      entity = normalized;
    }
  }
  if (entity === null) return 'Vui lòng nhập Tên';

  for (const key of Object.keys(payload)) delete payload[key];
  if (editKey !== null) payload[editKeyName] = editKey;
  payload.entity = entity;
  return null;
}
