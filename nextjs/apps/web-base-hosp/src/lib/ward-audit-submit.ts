/**
 * dot-2605 review102 slice3 (X-22/X-23 PARTIAL; A358
 * Ward/submitForm + A500/A501 Index/Form PASS tĩnh, A502
 * Details PARTIAL route chết chờ user ký — không đụng, không
 * promote): Ward_SubmitForm đã có validator dot-2453 ép
 * Tên/Mã/Mã đầu chữ bắt buộc khi tạo, *_gh/px/zt đúng dạng
 * và khóa sửa khớp entity.bqId, nhưng chưa cắt audit/
 * identity/entity/top-level thừa, chưa gộp alias khác
 * hoa/thường.
 *
 * Đối chiếu gốc/backend: Form Ward chỉ Tổ chức (BFF/backend
 * ép org phiên, residual dot-2453)/Tên bqmc/Mã bqCode/Mã
 * đầu chữ py/Thứ tự px/Trưởng khoa kzr_gh/Y tá trưởng
 * hsz_gh/Trưởng KTV PHCN kfzlsz_gh/Hiệu lực zt, sửa kèm
 * keyValue. HOSP.API BaseController.Settlement
 * Ward_SubmitForm: KeyInt(r)=PInt(keyValue,id) lấy khóa đầu
 * không phân biệt hoa/thường, Ent<SysWardEntity> overlay
 * entity cũ khi sửa (Newtonsoft bind prop không phân biệt
 * hoa/thường, field lạ bỏ lặng, alias trùng lấy khóa cuối
 * theo thứ tự JSON), ApplyFlag zt đọc entity token đầu tiên
 * khớp zt, RequireMedicalOrg + ForceIdentity ép OrganizeId/
 * CreatorCode/LastModifierCode từ envelope phiên.
 * SysWardEntity đúng 14 prop bqId/bqCode/bqmc/OrganizeId/py/
 * CreatorCode/CreateTime/LastModifyTime/LastModifierCode/
 * zt/px/kzr_gh/hsz_gh/kfzlsz_gh; repo chỉ chặn trùng
 * bqCode + dừng khu khi còn bệnh nhân nội trú. UI Next
 * BaseCrudClient gửi {entity:{bqmc,bqCode,py,px?,kzr_gh?,
 * hsz_gh?,kfzlsz_gh?,zt}} khi tạo, thêm keyValue +
 * entity.bqId khi sửa; audit chỉ cột hideInForm.
 *
 * Lệch thật tại base da0194c55: entity kèm CreatorCode/
 * CreateTime/LastModifierCode/LastModifyTime/OrganizeId/
 * field lạ và top-level scopeOrganizeId/orgScope/page/rows/
 * entityList/list/data/trường phẳng lọt nguyên qua BFF tới
 * API (sanitize toàn cục cắt một phần identity/audit nhưng
 * không cắt field lạ/top-level thừa); alias bqmc/BQMC,
 * bqCode/BQCODE, py/PY, *_gh, px/PX, zt/ZT, Entity/entity,
 * keyValue/id lệch giá trị mơ hồ theo thứ tự khóa JSON ở
 * KeyInt/Ent/ApplyFlag (khóa rỗng cạnh khóa thật còn rơi
 * lặng xuống alias kế); sửa chỉ kèm audit/field lạ thành
 * ghi chạm audit thành công giả sau khi prune.
 *
 * Chuẩn app HIS/EMR tương tự (Planning, senior tự approve):
 * ghi danh mục dùng chung phải tường minh phía server — UI
 * confirm/required chỉ là lớp một, gọi thẳng /api/base bỏ
 * qua được; giữ nguyên flow/nhãn gốc, chỉ vá sanitize.
 * Validator này chạy TRƯỚC validator dot-2453 trong
 * dispatch: allowlist đúng param gốc {keyValue?,entity:
 * {bqmc,bqCode,py,px,kzr_gh,hsz_gh,kfzlsz_gh,zt,bqId?}} và
 * cắt phần còn lại gồm audit/identity/scopeOrganizeId/
 * orgScope (ghi luôn theo org phiên, action này không được
 * BFF cấp orgScope). Alias mọi hoa/thường vẫn nhận như API
 * gốc nhưng mọi khóa cùng trường phải khớp giá trị đã chuẩn
 * hóa, lệch/rỗng-cạnh-giá-trị-thật = mơ hồ chặn; entity
 * vắng/list/phẳng không thay entity được (không tạo/xóa
 * lặng qua entityList/list/data), sửa sau prune không còn
 * trường form thật bị chặn. Payload hợp lệ UI qua nguyên
 * dạng; lỗi tiếng Việt chỉ nêu tên trường, không echo giá
 * trị client. Hàm sửa payload đã sanitize, trả lỗi hoặc
 * null; validator dot-2453 phía sau kiểm lại required/
 * *_gh/px/zt/khóa (phòng thủ 2 lớp).
 */

const REQUIRED_FIELDS = [
  { lower: 'bqmc', canonical: 'bqmc', label: 'Tên' },
  { lower: 'bqcode', canonical: 'bqCode', label: 'Mã' },
  { lower: 'py', canonical: 'py', label: 'Mã đầu chữ' },
] as const;

const OPTIONAL_TEXT_FIELDS = [
  { lower: 'kzr_gh', canonical: 'kzr_gh', label: 'Trưởng khoa' },
  { lower: 'hsz_gh', canonical: 'hsz_gh', label: 'Y tá trưởng' },
  {
    lower: 'kfzlsz_gh',
    canonical: 'kfzlsz_gh',
    label: 'Trưởng kỹ thuật viên phục hồi chức năng',
  },
] as const;

import { hasFoldedAliasKey } from './alias-guard';

const FLAG_ON = new Set(['1', 'true', 'on']);
const FLAG_OFF = new Set(['0', 'false', 'off']);
const RECORD_ERROR = 'Bản ghi khu bệnh không hợp lệ';

// dot-2659 review120: alias gấp padded/fullwidth/zero-width
// của khóa/field/audit chặn fail-closed (alias-guard).
const TOP_KNOWN_LOWERS: ReadonlySet<string> = new Set([
  'keyword',
  'keyvalue',
  'id',
  'entity',
]);
const ENTITY_KNOWN_LOWERS: ReadonlySet<string> = new Set([
  'bqmc',
  'bqcode',
  'py',
  'kzr_gh',
  'hsz_gh',
  'kfzlsz_gh',
  'px',
  'zt',
  'bqid',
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

  // *_gh rỗng = xóa chủ đích như form gốc/dot-2453; alias
  // phải khớp nhau sau trim, lệch là mơ hồ thứ tự khóa ở Ent.
  for (const field of OPTIONAL_TEXT_FIELDS) {
    let seen: string | null = null;
    for (const key of matchingKeys(entity, field.lower)) {
      const value = entity[key];
      if (typeof value !== 'string') {
        return `Trường ${field.label} không hợp lệ`;
      }
      const trimmed = value.trim();
      if (seen !== null && seen !== trimmed) {
        return `Trường ${field.label} không hợp lệ`;
      }
      seen = trimmed;
    }
    if (seen !== null) out[field.canonical] = seen;
  }

  // px rỗng = vắng mặt như dot-2453; alias rỗng cạnh giá trị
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

  // zt rỗng = vắng mặt như dot-2453; alias phải cùng nghĩa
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

  let entityId: number | null = null;
  for (const key of matchingKeys(entity, 'bqid')) {
    const parsed = positiveInt(entity[key]);
    if (parsed === null || !isEdit || parsed !== editKey) {
      return RECORD_ERROR;
    }
    entityId = parsed;
  }
  if (entityId !== null) out.bqId = entityId;

  // Sửa mà sau prune chỉ còn bqId/audit/field lạ = không có
  // trường form thật để ghi, chặn thay vì chạm audit giả.
  if (
    isEdit &&
    !REQUIRED_FIELDS.some((f) => f.canonical in out) &&
    !OPTIONAL_TEXT_FIELDS.some((f) => f.canonical in out) &&
    !('px' in out) &&
    !('zt' in out)
  ) {
    return 'Vui lòng nhập ít nhất một trường trước khi lưu';
  }

  return out;
}

export function validateWardAuditWrite(
  payload: Record<string, unknown>,
): string | null {
  if (hasFoldedAliasKey(payload, TOP_KNOWN_LOWERS)) {
    return RECORD_ERROR;
  }
  // Khóa sửa keyValue/id mọi hoa/thường phải cùng một số
  // nguyên dương; khóa rỗng cạnh khóa thật là mơ hồ PInt
  // chọn lặng nên chặn, rỗng toàn bộ = tạo mới như dot-2453.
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
  if (editKey !== null) payload[editKeyName] = editKeyKept;
  payload.entity = entity;
  return null;
}
