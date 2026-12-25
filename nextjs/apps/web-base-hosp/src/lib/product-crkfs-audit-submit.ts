/**
 * dot-2622 review108 slice2 (X-22/X-23 PARTIAL): họ SubmitForm
 * tiếp theo chưa có validator fail-closed cắt audit/identity
 * sau ProductType dot-2619 — ProductCrkfs_SubmitForm đã có
 * validator dot-2449 (lib/product-crkfs-submit) ép Tên phương
 * thức + Cờ xuất/nhập kho bắt buộc khi tạo, crkbz 0/1, zt đúng
 * dạng và entity.Id khớp khóa sửa, nhưng chưa cắt audit/
 * identity/entity/top-level thừa, chưa gộp alias khác hoa/
 * thường (crkfsmc/CRKFSMC lệch nhau Ent lấy khóa cuối lặng lẽ
 * theo thứ tự JSON, payload.Entity bị 400 oan vì validator cũ
 * chỉ đọc payload.entity), khóa rỗng cạnh khóa thật bị bỏ
 * lặng, entity.Id khi tạo mới (client tự chọn khóa chính
 * wz_crkfs) lọt qua, sửa chỉ kèm audit/field lạ thành ghi
 * chạm audit thành công giả.
 *
 * Đối chiếu gốc/backend: Form ProductCrkfs chỉ Cờ xuất/nhập
 * kho crkbz (0 Nhập kho/1 Xuất kho)/Tên phương thức crkfsmc/
 * Hiệu lực zt, sửa kèm khóa. HOSP.API ProductCrkfs_SubmitForm
 * (BaseController.RehabProduct.cs): Key(r,"keyWord","keyValue",
 * "id") khóa đầu không phân biệt hoa/thường, Ent<WzCrkfsEntity>
 * overlay entity cũ khi sửa (Newtonsoft bind prop không phân
 * biệt hoa/thường, field lạ bỏ lặng, alias trùng lấy khóa
 * cuối), ApplyFlag zt, ForceIdentity ép CreatorCode/
 * LastModifierCode từ envelope phiên. WzCrkfsEntity 8 prop Id/
 * crkfsmc/crkbz/zt/CreateTime/CreatorCode/LastModifyTime/
 * LastModifierCode — audit do backend đóng, client khai không
 * được ghi đè. UI Next BaseCrudClient gửi {entity:{crkbz,
 * crkfsmc,zt}} khi tạo, thêm keyValue + entity.Id khi sửa;
 * audit chỉ cột hideInForm.
 *
 * Chuẩn app HIS/EMR tương tự (Planning, senior tự approve):
 * danh mục/metadata dùng chung (OpenMRS/Bahmni: creator/
 * dateCreated/changedBy do hệ thống đóng, service layer kiểm
 * quyền + validate phía server) — UI required chỉ là lớp một,
 * gọi thẳng /api/base bỏ qua được; giữ nguyên flow/nhãn gốc,
 * chỉ vá sanitize. Validator này chạy TRƯỚC validator dot-2449
 * trong dispatch: allowlist đúng param gốc {keyValue?,entity:
 * {crkbz,crkfsmc,zt,Id?}} và cắt phần còn lại gồm audit/
 * identity/scopeOrganizeId/orgScope/entityList. Alias mọi
 * hoa/thường vẫn nhận như API gốc nhưng mọi khóa cùng trường
 * phải khớp giá trị đã chuẩn hóa, lệch/rỗng-cạnh-giá-trị-thật
 * = mơ hồ chặn; zt rỗng = vắng mặt như dot-2449 nhưng rỗng
 * cạnh giá trị thật vẫn mơ hồ chặn; crkbz rỗng explicit vẫn
 * chặn như dot-2449 (không phải giá trị xóa); entity vắng/
 * list/phẳng không thay entity được (không tạo/xóa lặng qua
 * entityList/list/data), sửa sau prune không còn trường form
 * thật bị chặn. Payload hợp lệ UI qua nguyên dạng; lỗi tiếng
 * Việt chỉ nêu tên trường, không echo giá trị client. Hàm sửa
 * payload đã sanitize, trả lỗi hoặc null; validator dot-2449
 * phía sau kiểm lại required/crkbz/zt/khóa (phòng thủ 2 lớp).
 */

import { hasFoldedAliasKey, isBadKeyText } from './alias-guard';

const FLAG_ON = new Set(['1', 'true', 'on']);
const FLAG_OFF = new Set(['0', 'false', 'off']);
const RECORD_ERROR = 'Bản ghi phương thức nhập/xuất không hợp lệ';

// dot-2659 review120: alias gấp padded/fullwidth/zero-width
// của khóa/field/audit chặn fail-closed (alias-guard).
const TOP_KNOWN_LOWERS: ReadonlySet<string> = new Set([
  'keyword',
  'keyvalue',
  'id',
  'entity',
]);
const ENTITY_KNOWN_LOWERS: ReadonlySet<string> = new Set([
  'crkbz',
  'crkfsmc',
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

  // crkbz bắt buộc khi tạo, sửa vắng mặt giữ overlay cũ; alias
  // phải cùng cờ 0/1 (chuỗi/số), một alias giữ nguyên dạng UI,
  // nhiều alias gộp canonical chuỗi cho Ent. Rỗng explicit
  // chặn như dot-2449, không lặng lẽ thành Nhập kho.
  let crkbzValue: string | null = null;
  let crkbzKey = 'crkbz';
  let crkbzKept: unknown;
  let crkbzCount = 0;
  for (const key of matchingKeys(entity, 'crkbz')) {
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
    if (crkbzValue !== null && crkbzValue !== normalized) {
      return 'Vui lòng chọn Cờ xuất/nhập kho';
    }
    crkbzValue = normalized;
    crkbzKey = key;
    crkbzCount += 1;
    crkbzKept = typeof value === 'string' ? value.trim() : value;
  }
  if (crkbzValue === null) {
    if (!isEdit) return 'Vui lòng chọn Cờ xuất/nhập kho';
  } else if (crkbzCount > 1) {
    out.crkbz = crkbzValue;
  } else {
    out[crkbzKey] = crkbzKept;
  }

  // crkfsmc bắt buộc khi tạo, sửa vắng mặt giữ overlay cũ;
  // alias phải khớp nhau sau trim, một alias giữ nguyên
  // spelling đã gửi. Explicit rỗng chặn (xóa tên cũ lặng).
  let nameValue: string | null = null;
  let nameKey = 'crkfsmc';
  let nameCount = 0;
  for (const key of matchingKeys(entity, 'crkfsmc')) {
    const value = entity[key];
    if (typeof value !== 'string' || value.trim() === '') {
      return 'Vui lòng nhập Tên phương thức';
    }
    const trimmed = value.trim();
    if (nameValue !== null && nameValue !== trimmed) {
      return 'Vui lòng nhập Tên phương thức';
    }
    nameValue = trimmed;
    nameKey = key;
    nameCount += 1;
  }
  if (nameValue === null) {
    if (!isEdit) return 'Vui lòng nhập Tên phương thức';
  } else {
    out[nameCount === 1 ? nameKey : 'crkfsmc'] = nameValue;
  }

  // zt rỗng = vắng mặt như dot-2449; alias phải cùng nghĩa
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
  // mới kèm Id là client tự chọn khóa chính wz_crkfs, chặn.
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
    !outLowers.has('crkbz') &&
    !outLowers.has('crkfsmc') &&
    !outLowers.has('zt')
  ) {
    return 'Vui lòng nhập ít nhất một trường trước khi lưu';
  }

  return out;
}

export function validateProductCrkfsAuditWrite(
  payload: Record<string, unknown>,
): string | null {
  if (hasFoldedAliasKey(payload, TOP_KNOWN_LOWERS)) {
    return RECORD_ERROR;
  }
  // Khóa sửa keyWord/keyValue/id mọi hoa/thường phải cùng một
  // chuỗi không rỗng; khóa rỗng cạnh khóa thật là mơ hồ Key(r)
  // chọn lặng nên chặn, rỗng toàn bộ = tạo mới như dot-2449.
  let editKey: string | null = null;
  let editKeyName = 'keyValue';
  let editKeyCount = 0;
  let editKeyEmpty = false;
  for (const keyName of ['keyword', 'keyvalue', 'id'] as const) {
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
  // (keyWord/keyValue/id như API gốc nhận); nhiều alias gộp
  // canonical keyValue.
  if (editKeyCount > 1) editKeyName = 'keyValue';

  // entity mọi hoa/thường phải là object và khớp nhau sau
  // chuẩn hóa; vắng/list/phẳng không thay entity được.
  const entityKeys = matchingKeys(payload, 'entity');
  if (entityKeys.length === 0) return 'Vui lòng nhập Tên phương thức';
  let entity: Record<string, unknown> | null = null;
  for (const key of entityKeys) {
    const raw = payload[key];
    if (!isPlainRecord(raw)) return RECORD_ERROR;
    const normalized = normalizeEntity(raw, editKey);
    if (typeof normalized === 'string') return normalized;
    if (entity !== null) {
      // zt true/'on'/1 cùng nghĩa bật, crkbz '1'/1 cùng cờ dù
      // dạng giữ nguyên khác nhau giữa hai alias entity; so
      // nghĩa rồi gộp canonical.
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
              : lower === 'crkbz'
                ? String(v)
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
      for (const key of matchingKeys(entity, 'crkbz')) {
        entity[key] = semantic(entity).crkbz;
      }
    } else {
      entity = normalized;
    }
  }
  if (entity === null) return 'Vui lòng nhập Tên phương thức';

  for (const key of Object.keys(payload)) delete payload[key];
  if (editKey !== null) payload[editKeyName] = editKey;
  payload.entity = entity;
  return null;
}
