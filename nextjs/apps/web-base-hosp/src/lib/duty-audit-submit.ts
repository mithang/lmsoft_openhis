/**
 * dot-2613 review105 slice2 (X-22/X-23 PARTIAL): quét allowlist
 * write actions — Duty_SubmitForm đã có validator dot-2446
 * (lib/duty-submit) ép Tên/Mã bắt buộc khi tạo, px/zt đúng dạng
 * và entity.Id khớp khóa sửa, nhưng chưa cắt audit/identity/
 * entity/top-level thừa, chưa gộp alias khác hoa/thường (Name/
 * name lệch nhau Ent lấy khóa cuối lặng lẽ theo thứ tự JSON,
 * payload.Entity bị 400 oan), khóa rỗng cạnh khóa thật bị bỏ
 * lặng, entity.Id khi tạo mới (client tự chọn khóa chính
 * Sys_Duty) lọt qua, sửa chỉ kèm audit/field lạ thành ghi chạm
 * audit thành công giả.
 *
 * Đối chiếu gốc/backend: Form Duty chỉ Tên Name/Mã Code/Mô tả
 * Description/Thứ tự px/Hiệu lực zt, sửa kèm keyValue. HOSP.API
 * Duty_SubmitForm: Key(r) lấy keyValue/id đầu không phân biệt
 * hoa/thường, Ent<SysDutyEntity> overlay entity cũ khi sửa
 * (Newtonsoft bind prop không phân biệt hoa/thường, field lạ bỏ
 * lặng, alias trùng lấy khóa cuối), ApplyFlag zt, ForceIdentity
 * ép CreatorCode/LastModifierCode từ envelope phiên.
 * SysDutyEntity 10 prop Id/Name/Code/Description/px/CreateTime/
 * CreatorCode/LastModifyTime/LastModifierCode/zt — audit do
 * backend đóng, client khai không được ghi đè. UI Next
 * BaseCrudClient gửi {entity:{Name,Code,Description?,px?,zt}}
 * khi tạo, thêm keyValue + entity.Id khi sửa; audit chỉ cột
 * hideInForm.
 *
 * Chuẩn app HIS/EMR tương tự (Planning, senior tự approve):
 * danh mục/metadata dùng chung (OpenMRS/Bahmni: creator/
 * dateCreated/changedBy do hệ thống đóng, service layer kiểm
 * quyền + validate phía server) — UI required chỉ là lớp một,
 * gọi thẳng /api/base bỏ qua được; giữ nguyên flow/nhãn gốc,
 * chỉ vá sanitize. Validator này chạy TRƯỚC validator dot-2446
 * trong dispatch: allowlist đúng param gốc {keyValue?,entity:
 * {Name,Code,Description,px,zt,Id?}} và cắt phần còn lại gồm
 * audit/identity/scopeOrganizeId/orgScope/entityList. Alias mọi
 * hoa/thường vẫn nhận như API gốc nhưng mọi khóa cùng trường
 * phải khớp giá trị đã chuẩn hóa, lệch/rỗng-cạnh-giá-trị-thật =
 * mơ hồ chặn; entity vắng/list/phẳng không thay entity được
 * (không tạo/xóa lặng qua entityList/list/data), sửa sau prune
 * không còn trường form thật bị chặn. Payload hợp lệ UI qua
 * nguyên dạng; lỗi tiếng Việt chỉ nêu tên trường, không echo
 * giá trị client. Hàm sửa payload đã sanitize, trả lỗi hoặc
 * null; validator dot-2446 phía sau kiểm lại required/px/zt/
 * khóa (phòng thủ 2 lớp).
 */

const REQUIRED_FIELDS = [
  { lower: 'name', canonical: 'Name', label: 'Tên' },
  { lower: 'code', canonical: 'Code', label: 'Mã' },
] as const;

import { hasFoldedAliasKey, isBadKeyText } from './alias-guard';

const FLAG_ON = new Set(['1', 'true', 'on']);
const FLAG_OFF = new Set(['0', 'false', 'off']);
const RECORD_ERROR = 'Bản ghi chức vụ không hợp lệ';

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
  'description',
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
    const fieldKeys = matchingKeys(entity, field.lower);
    for (const key of fieldKeys) {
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
      // Một alias duy nhất giữ nguyên spelling đã gửi (Ent/
      // Newtonsoft bind không phân biệt hoa/thường, khóa cũ
      // dot-2446); nhiều alias gộp canonical.
      out[fieldKeys.length === 1 ? fieldKeys[0] : field.canonical] = seen;
    }
  }

  // Description rỗng = xóa chủ đích như form gốc/dot-2446,
  // nhưng alias rỗng cạnh giá trị thật là mơ hồ thứ tự khóa ở
  // Ent nên chặn thay vì lấy khóa cuối lặng lẽ.
  let description: string | null = null;
  let descriptionKey = 'Description';
  let descriptionCount = 0;
  for (const key of matchingKeys(entity, 'description')) {
    const value = entity[key];
    if (typeof value !== 'string') return 'Trường Mô tả không hợp lệ';
    const trimmed = value.trim();
    if (description !== null && description !== trimmed) {
      return 'Trường Mô tả không hợp lệ';
    }
    description = trimmed;
    descriptionKey = key;
    descriptionCount += 1;
  }
  if (description !== null) {
    out[descriptionCount === 1 ? descriptionKey : 'Description'] =
      description;
  }

  // px rỗng = vắng mặt như dot-2446; alias rỗng cạnh giá trị
  // thật là mơ hồ thứ tự khóa ở Ent nên chặn thay vì bỏ lặng.
  let px: number | null = null;
  let pxSeen = false;
  let pxEmpty = false;
  let pxKey = 'px';
  let pxCount = 0;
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
    pxKey = key;
    pxCount += 1;
  }
  if (pxSeen && pxEmpty && px !== null) {
    return 'Trường Thứ tự phải là số nguyên';
  }
  if (px !== null) out[pxCount === 1 ? pxKey : 'px'] = px;

  // zt rỗng = vắng mặt như dot-2446; alias phải cùng nghĩa
  // bật/tắt, một alias giữ nguyên dạng UI ('1'/'0'/bool),
  // nhiều alias gộp canonical '1'/'0' cho ApplyFlag.
  let ztOn: boolean | null = null;
  let ztKey = 'zt';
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
    ztKey = key;
    ztCount += 1;
    ztKept = typeof value === 'string' ? value.trim() : value;
  }
  if (ztEmpty && ztOn !== null) return 'Trạng thái Hiệu lực không hợp lệ';
  if (ztOn !== null) {
    if (ztCount > 1) out.zt = ztOn ? '1' : '0';
    else out[ztKey] = ztKept;
  }

  // entity.Id chỉ được đi kèm sửa và phải khớp khóa sửa; tạo
  // mới kèm Id là client tự chọn khóa chính Sys_Duty, chặn.
  let entityId: string | null = null;
  let entityIdKey = 'Id';
  let entityIdCount = 0;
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
    entityIdKey = key;
    entityIdCount += 1;
  }
  if (entityId !== null) {
    out[entityIdCount === 1 ? entityIdKey : 'Id'] = entityId;
  }

  // Sửa mà sau prune chỉ còn Id/audit/field lạ = không có
  // trường form thật để ghi, chặn thay vì chạm audit giả.
  const outLowers = new Set(Object.keys(out).map((k) => k.toLowerCase()));
  if (
    isEdit &&
    !REQUIRED_FIELDS.some((f) => outLowers.has(f.lower)) &&
    !outLowers.has('description') &&
    !outLowers.has('px') &&
    !outLowers.has('zt')
  ) {
    return 'Vui lòng nhập ít nhất một trường trước khi lưu';
  }

  return out;
}

export function validateDutyAuditWrite(
  payload: Record<string, unknown>,
): string | null {
  if (hasFoldedAliasKey(payload, TOP_KNOWN_LOWERS)) {
    return RECORD_ERROR;
  }
  // Khóa sửa keyValue/id mọi hoa/thường phải cùng một chuỗi
  // không rỗng; khóa rỗng cạnh khóa thật là mơ hồ Key(r) chọn
  // lặng nên chặn, rỗng toàn bộ = tạo mới như dot-2446.
  let editKey: string | null = null;
  let editKeyName = 'keyValue';
  let editKeyCount = 0;
  let editKeyEmpty = false;
  for (const keyName of ['keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') {
        editKeyEmpty = true;
        continue;
      }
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
  if (editKeyEmpty && editKey !== null) return RECORD_ERROR;
  // Một alias khóa duy nhất giữ nguyên spelling đã gửi
  // (KeyValue/id như API gốc nhận); nhiều alias gộp canonical
  // keyValue.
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
      const semantic = (e: Record<string, unknown>) => {
        const copy: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(e)) {
          const lower = k.toLowerCase();
          copy[lower] =
            lower === 'zt'
              ? v === true ||
                v === 1 ||
                (typeof v === 'string' &&
                  FLAG_ON.has(v.trim().toLowerCase()))
                ? '1'
                : '0'
              : v;
        }
        return copy;
      };
      if (
        JSON.stringify(semantic(entity)) !==
        JSON.stringify(semantic(normalized))
      ) {
        return RECORD_ERROR;
      }
      for (const key of matchingKeys(entity, 'zt')) {
        entity[key] = semantic(entity).zt;
      }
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
