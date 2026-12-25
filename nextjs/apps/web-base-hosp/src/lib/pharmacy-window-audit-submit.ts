/**
 * dot-2607 review103 slice2 (X-22/X-23 PARTIAL): quét allowlist
 * write actions — PharmacyWindow_SubmitForm đã có validator
 * dot-2429/2498 (lib/pharmacy-window.ts) ép Tên/Mã bắt buộc khi
 * tạo, px/zt đúng dạng và khóa sửa nguyên dương int32 khớp
 * entity.yfckId, nhưng chưa cắt audit/identity/entity/top-level
 * thừa, chưa gộp alias khác hoa/thường (payload.Entity bị 400
 * oan, alias trùng trong entity lấy giá trị cuối lặng lẽ ở Ent),
 * khóa rỗng cạnh khóa thật bị bỏ lặng, sửa chỉ kèm audit/field
 * lạ thành ghi chạm audit thành công giả.
 *
 * Đối chiếu gốc/backend: Form PharmacyWindow chỉ Tổ chức (BFF/
 * backend ép org phiên)/Tên yfckmc/Mã yfckCode/Thứ tự px/Hiệu
 * lực zt, sửa kèm keyValue. HOSP.API PharmacyWindow_SubmitForm:
 * KeyInt(r)=PInt(keyValue,id) lấy khóa đầu không phân biệt
 * hoa/thường, Ent<SysPharmacyWindowEntity> overlay entity cũ
 * khi sửa (Newtonsoft bind prop không phân biệt hoa/thường,
 * field lạ bỏ lặng, alias trùng lấy khóa cuối theo thứ tự JSON),
 * ApplyFlag zt, RequireMedicalOrg + ForceIdentity ép
 * OrganizeId/CreatorCode/LastModifierCode từ envelope phiên.
 * SysPharmacyWindowEntity 13 prop yfckId/yfckCode/yfckmc/
 * OrganizeId/yfbmCode[Obsolete]/pfyms/kqbz/CreatorCode/
 * CreateTime/LastModifyTime/LastModifierCode/zt/px — yfbmCode/
 * pfyms/kqbz không có trên form gốc/Next nhưng client khai qua
 * entity ghi thẳng xt_yfck; repo chỉ chặn trùng yfckCode cùng
 * org. UI Next BaseCrudClient gửi {entity:{yfckmc,yfckCode,
 * px?,zt}} khi tạo, thêm keyValue + entity.yfckId khi sửa;
 * audit chỉ cột hideInForm.
 *
 * Chuẩn app HIS/EMR tương tự (Planning, senior tự approve):
 * ghi danh mục dùng chung phải tường minh phía server — UI
 * confirm/required chỉ là lớp một, gọi thẳng /api/base bỏ qua
 * được; giữ nguyên flow/nhãn gốc, chỉ vá sanitize. Validator
 * này chạy TRƯỚC validator dot-2429/2498 trong dispatch:
 * allowlist đúng param gốc {keyValue?,entity:{yfckmc,yfckCode,
 * px,zt,yfckId?}} và cắt phần còn lại gồm audit/identity/
 * yfbmCode/pfyms/kqbz/scopeOrganizeId/orgScope (ghi luôn theo
 * org phiên, action này không được BFF cấp orgScope). Alias
 * mọi hoa/thường vẫn nhận như API gốc nhưng mọi khóa cùng
 * trường phải khớp giá trị đã chuẩn hóa, lệch/rỗng-cạnh-giá-
 * trị-thật = mơ hồ chặn; entity vắng/list/phẳng không thay
 * entity được (không tạo/xóa lặng qua entityList/list/data),
 * sửa sau prune không còn trường form thật bị chặn. Payload
 * hợp lệ UI qua nguyên dạng; lỗi tiếng Việt chỉ nêu tên
 * trường, không echo giá trị client. Hàm sửa payload đã
 * sanitize, trả lỗi hoặc null; validator dot-2429/2498 phía
 * sau kiểm lại required/px/zt/khóa (phòng thủ 2 lớp).
 */

const REQUIRED_FIELDS = [
  { lower: 'yfckmc', canonical: 'yfckmc', label: 'Tên' },
  { lower: 'yfckcode', canonical: 'yfckCode', label: 'Mã' },
] as const;

import { hasFoldedAliasKey } from './alias-guard';

const FLAG_ON = new Set(['1', 'true', 'on']);
const FLAG_OFF = new Set(['0', 'false', 'off']);
const RECORD_ERROR = 'Bản ghi cửa sổ phát thuốc không hợp lệ';

// dot-2659 review120: alias gấp padded/fullwidth/zero-width
// của khóa/field/audit chặn fail-closed (alias-guard).
const TOP_KNOWN_LOWERS: ReadonlySet<string> = new Set([
  'keyword',
  'keyvalue',
  'id',
  'entity',
]);
const ENTITY_KNOWN_LOWERS: ReadonlySet<string> = new Set([
  'yfckmc',
  'yfckcode',
  'px',
  'zt',
  'yfckid',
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

/** Số nguyên dương int32 từ chuỗi số/số JSON như PInt gốc, else null. */
function positiveInt(value: unknown): number | null {
  const n =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && /^[+-]?\d+$/.test(value.trim())
        ? Number(value.trim())
        : Number.NaN;
  return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : null;
}

/** Chuẩn hóa entity về allowlist form gốc; lỗi tiếng Việt khi lệch. */
function normalizeEntity(
  entity: Record<string, unknown>,
  editKey: number | null,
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
      // dot-2429/2498); nhiều alias gộp canonical.
      out[fieldKeys.length === 1 ? fieldKeys[0] : field.canonical] = seen;
    }
  }

  // px rỗng = vắng mặt như dot-2429; alias rỗng cạnh giá trị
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

  // zt rỗng = vắng mặt như dot-2429; alias phải cùng nghĩa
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

  let entityId: number | null = null;
  let entityIdKey = 'yfckId';
  let entityIdCount = 0;
  for (const key of matchingKeys(entity, 'yfckid')) {
    const parsed = positiveInt(entity[key]);
    if (parsed === null || !isEdit || parsed !== editKey) {
      return RECORD_ERROR;
    }
    entityId = parsed;
    entityIdKey = key;
    entityIdCount += 1;
  }
  if (entityId !== null) {
    out[entityIdCount === 1 ? entityIdKey : 'yfckId'] = entityId;
  }

  // Sửa mà sau prune chỉ còn yfckId/audit/field lạ = không có
  // trường form thật để ghi, chặn thay vì chạm audit giả.
  const outLowers = new Set(Object.keys(out).map((k) => k.toLowerCase()));
  if (
    isEdit &&
    !REQUIRED_FIELDS.some((f) => outLowers.has(f.lower)) &&
    !outLowers.has('px') &&
    !outLowers.has('zt')
  ) {
    return 'Vui lòng nhập ít nhất một trường trước khi lưu';
  }

  return out;
}

export function validatePharmacyWindowAuditWrite(
  payload: Record<string, unknown>,
): string | null {
  if (hasFoldedAliasKey(payload, TOP_KNOWN_LOWERS)) {
    return RECORD_ERROR;
  }
  // Khóa sửa keyValue/id mọi hoa/thường phải cùng một số
  // nguyên dương; khóa rỗng cạnh khóa thật là mơ hồ PInt
  // chọn lặng nên chặn, rỗng toàn bộ = tạo mới như dot-2498.
  let editKey: number | null = null;
  let editKeyName = 'keyValue';
  let editKeyKept: unknown;
  let editKeyCount = 0;
  let editKeyEmpty = false;
  for (const keyName of ['keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') {
        editKeyEmpty = true;
        continue;
      }
      const parsed = positiveInt(value);
      if (parsed === null) return RECORD_ERROR;
      if (editKey !== null && editKey !== parsed) return RECORD_ERROR;
      editKey = parsed;
      editKeyName = key;
      editKeyKept = typeof value === 'string' ? value.trim() : value;
      editKeyCount += 1;
    }
  }
  if (editKeyEmpty && editKey !== null) return RECORD_ERROR;
  // Một alias khóa duy nhất giữ nguyên spelling/dạng đã gửi
  // (KeyValue/id, chuỗi/số như API gốc nhận); nhiều alias
  // gộp canonical keyValue chuỗi.
  if (editKeyCount > 1) {
    editKeyName = 'keyValue';
    editKeyKept = String(editKey);
  }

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
  if (editKey !== null) payload[editKeyName] = editKeyKept;
  payload.entity = entity;
  return null;
}
