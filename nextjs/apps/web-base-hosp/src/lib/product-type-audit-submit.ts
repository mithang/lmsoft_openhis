/**
 * dot-2619 review107 slice2 (X-22/X-23 PARTIAL): họ SubmitForm
 * tiếp theo chưa có validator fail-closed cắt audit/identity
 * sau ProductUnit dot-2616 — ProductType_SubmitForm đã có
 * validator dot-2448 (lib/product-type-submit) ép Tên loại bắt
 * buộc khi tạo, parentId không tự-làm-cha, remark/px/zt đúng
 * dạng và entity.Id khớp khóa sửa, nhưng chưa cắt audit/
 * identity/entity/top-level thừa, chưa gộp alias khác hoa/
 * thường (name/Name lệch nhau Ent lấy khóa cuối lặng lẽ theo
 * thứ tự JSON, payload.Entity bị 400 oan), khóa rỗng cạnh khóa
 * thật bị bỏ lặng, entity.Id khi tạo mới (client tự chọn khóa
 * chính wz_type) lọt qua, sửa chỉ kèm audit/field lạ thành ghi
 * chạm audit thành công giả.
 *
 * Đối chiếu gốc/backend: Form ProductType chỉ Cấp trên
 * parentId/Tên loại name/Ghi chú remark/Thứ tự px/Hiệu lực zt,
 * sửa kèm khóa. HOSP.API ProductType_SubmitForm
 * (BaseController.RehabProduct.cs): Key(r,"keyWord","keyValue",
 * "id") khóa đầu không phân biệt hoa/thường, Ent<WzTypeEntity>
 * overlay entity cũ khi sửa (Newtonsoft bind prop không phân
 * biệt hoa/thường, field lạ bỏ lặng, alias trùng lấy khóa
 * cuối), ApplyFlag zt, ForceIdentity ép CreatorCode/
 * LastModifierCode từ envelope phiên. WzTypeEntity 10 prop Id/
 * parentId/name/remark/px/zt/CreateTime/CreatorCode/
 * LastModifyTime/LastModifierCode — audit do backend đóng,
 * client khai không được ghi đè. UI Next BaseCrudClient gửi
 * {entity:{parentId,name,remark,px,zt}} khi tạo, thêm keyValue
 * + entity.Id khi sửa; audit chỉ cột hideInForm.
 *
 * Chuẩn app HIS/EMR tương tự (Planning, senior tự approve):
 * danh mục/metadata dùng chung (OpenMRS/Bahmni: creator/
 * dateCreated/changedBy do hệ thống đóng, service layer kiểm
 * quyền + validate phía server) — UI required chỉ là lớp một,
 * gọi thẳng /api/base bỏ qua được; giữ nguyên flow/nhãn gốc,
 * chỉ vá sanitize. Validator này chạy TRƯỚC validator dot-2448
 * trong dispatch: allowlist đúng param gốc {keyValue?,entity:
 * {parentId,name,remark,px,zt,Id?}} và cắt phần còn lại gồm
 * audit/identity/scopeOrganizeId/orgScope/entityList. Alias mọi
 * hoa/thường vẫn nhận như API gốc nhưng mọi khóa cùng trường
 * phải khớp giá trị đã chuẩn hóa, lệch/rỗng-cạnh-giá-trị-thật
 * = mơ hồ chặn (parentId/remark rỗng là giá trị thật: về gốc/
 * xóa ghi chú như form gốc, nên alias rỗng cạnh giá trị khác
 * cũng chặn); px/zt rỗng = vắng mặt như dot-2448 nhưng rỗng
 * cạnh giá trị thật vẫn mơ hồ chặn; entity vắng/list/phẳng
 * không thay entity được (không tạo/xóa lặng qua entityList/
 * list/data), sửa sau prune không còn trường form thật bị
 * chặn. Payload hợp lệ UI qua nguyên dạng; lỗi tiếng Việt chỉ
 * nêu tên trường, không echo giá trị client. Hàm sửa payload
 * đã sanitize, trả lỗi hoặc null; validator dot-2448 phía sau
 * kiểm lại required/parentId/remark/px/zt/khóa (phòng thủ 2
 * lớp).
 */

import { hasFoldedAliasKey, isBadKeyText } from './alias-guard';

const FLAG_ON = new Set(['1', 'true', 'on']);
const FLAG_OFF = new Set(['0', 'false', 'off']);
const RECORD_ERROR = 'Bản ghi loại sản phẩm không hợp lệ';

// dot-2659 review120: alias gấp padded/fullwidth/zero-width
// của khóa/field/audit chặn fail-closed (alias-guard).
const TOP_KNOWN_LOWERS: ReadonlySet<string> = new Set([
  'keyword',
  'keyvalue',
  'id',
  'entity',
]);
const ENTITY_KNOWN_LOWERS: ReadonlySet<string> = new Set([
  'parentid',
  'name',
  'remark',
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

/** Trường chuỗi form gốc; alias phải khớp nhau sau trim. */
function normalizeStringField(
  entity: Record<string, unknown>,
  lowerName: string,
  error: string,
): { value: string; key: string; count: number } | string | null {
  let value: string | null = null;
  let key = lowerName;
  let count = 0;
  for (const k of matchingKeys(entity, lowerName)) {
    const raw = entity[k];
    if (typeof raw !== 'string') return error;
    const trimmed = raw.trim();
    if (value !== null && value !== trimmed) return error;
    value = trimmed;
    key = k;
    count += 1;
  }
  if (value === null) return null;
  return { value, key, count };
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

  // parentId rỗng = về gốc như option rỗng gốc; không được
  // tự-làm-cha (bằng khóa sửa) như dot-2448. dot-2650
  // review117: khác hoa/thường vẫn là chính bản ghi dưới
  // SQL collation CI (tiền lệ Project sjkmdm dot-2505) nên
  // so không phân biệt hoa/thường như strict core/catalog.
  const parentId = normalizeStringField(
    entity,
    'parentid',
    'Trường Cấp trên không hợp lệ',
  );
  if (typeof parentId === 'string') return parentId;
  if (parentId !== null) {
    // dot-2659: parent whitespace/phẩy/control là FK không
    // thể tồn tại (core/catalog dot-2656).
    if (parentId.value !== '' && isBadKeyText(parentId.value)) {
      return 'Trường Cấp trên không hợp lệ';
    }
    if (
      parentId.value !== '' &&
      editKey !== null &&
      parentId.value.toLowerCase() === editKey.toLowerCase()
    ) {
      return 'Cấp trên không được là chính loại sản phẩm này';
    }
    out[parentId.count === 1 ? parentId.key : 'parentId'] = parentId.value;
  }

  // name bắt buộc khi tạo, sửa vắng mặt giữ overlay cũ; alias
  // phải khớp nhau, một alias giữ nguyên spelling đã gửi.
  const name = normalizeStringField(entity, 'name', 'Vui lòng nhập Tên loại');
  if (typeof name === 'string') return name;
  if (name === null || name.value === '') {
    if (!isEdit || name !== null) return 'Vui lòng nhập Tên loại';
  } else {
    out[name.count === 1 ? name.key : 'name'] = name.value;
  }

  // remark rỗng = xóa chủ đích như form gốc/dot-2448, nhưng
  // alias rỗng cạnh giá trị thật là mơ hồ thứ tự khóa ở Ent nên
  // chặn thay vì lấy khóa cuối lặng lẽ.
  const remark = normalizeStringField(
    entity,
    'remark',
    'Trường Ghi chú không hợp lệ',
  );
  if (typeof remark === 'string') return remark;
  if (remark !== null) {
    out[remark.count === 1 ? remark.key : 'remark'] = remark.value;
  }

  // px rỗng = vắng mặt như dot-2448; alias phải cùng số nguyên
  // int32, một alias giữ nguyên dạng UI (chuỗi/số), nhiều alias
  // gộp canonical số cho Ent.
  let pxValue: number | null = null;
  let pxKey = 'px';
  let pxKept: unknown;
  let pxCount = 0;
  let pxEmpty = false;
  for (const key of matchingKeys(entity, 'px')) {
    const value = entity[key];
    if (typeof value === 'string' && value.trim() === '') {
      pxEmpty = true;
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
    if (pxValue !== null && pxValue !== px) {
      return 'Trường Thứ tự phải là số nguyên';
    }
    pxValue = px;
    pxKey = key;
    pxCount += 1;
    pxKept = typeof value === 'string' ? value.trim() : value;
  }
  if (pxEmpty && pxValue !== null) return 'Trường Thứ tự phải là số nguyên';
  if (pxValue !== null) {
    if (pxCount > 1) out.px = pxValue;
    else out[pxKey] = pxKept;
  }

  // zt rỗng = vắng mặt như dot-2448; alias phải cùng nghĩa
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
  // mới kèm Id là client tự chọn khóa chính wz_type, chặn.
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
    !outLowers.has('parentid') &&
    !outLowers.has('name') &&
    !outLowers.has('remark') &&
    !outLowers.has('px') &&
    !outLowers.has('zt')
  ) {
    return 'Vui lòng nhập ít nhất một trường trước khi lưu';
  }

  return out;
}

export function validateProductTypeAuditWrite(
  payload: Record<string, unknown>,
): string | null {
  if (hasFoldedAliasKey(payload, TOP_KNOWN_LOWERS)) {
    return RECORD_ERROR;
  }
  // Khóa sửa keyWord/keyValue/id mọi hoa/thường phải cùng một
  // chuỗi không rỗng; khóa rỗng cạnh khóa thật là mơ hồ Key(r)
  // chọn lặng nên chặn, rỗng toàn bộ = tạo mới như dot-2448.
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
  if (entityKeys.length === 0) return 'Vui lòng nhập Tên loại';
  let entity: Record<string, unknown> | null = null;
  for (const key of entityKeys) {
    const raw = payload[key];
    if (!isPlainRecord(raw)) return RECORD_ERROR;
    const normalized = normalizeEntity(raw, editKey);
    if (typeof normalized === 'string') return normalized;
    if (entity !== null) {
      // zt true/'on'/1 cùng nghĩa bật, px '3'/3 cùng số dù dạng
      // giữ nguyên khác nhau giữa hai alias entity; so nghĩa
      // rồi gộp canonical.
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
              : lower === 'px'
                ? Number(v)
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
      for (const key of matchingKeys(entity, 'px')) {
        entity[key] = semantic(entity).px;
      }
    } else {
      entity = normalized;
    }
  }
  if (entity === null) return 'Vui lòng nhập Tên loại';

  for (const key of Object.keys(payload)) delete payload[key];
  if (editKey !== null) payload[editKeyName] = editKey;
  payload.entity = entity;
  return null;
}
