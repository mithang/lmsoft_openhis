/**
 * dot-2601 review vòng 101 slice 2 (X-22/X-23): họ DeleteForm —
 * họ ghi thật tiếp theo chưa có validator fail-closed. Tại base
 * 6037e2c72, 11/100 action ghi allowlist chưa nêu tên trong
 * dispatch base-bff.ts và chưa có validator: Organize/Role/
 * Module/ModuleButton/SysMedicineStorageIOMode/SysWardBed/
 * RehabChargeClassification/RehabChargeItem/ProductType/
 * ProductUnit/ProductCrkfs _DeleteForm (còn lại ngoài họ:
 * Department_UpdateYbUpload + User_Disabled/EnabledAccount).
 * DeleteForm đã có validator riêng không đụng: SysMedicineUsage
 * dot-2487, SysMedicalOrderFrequency dot-2487,
 * RehabChargeItemComparison dot-2463, AntibioticType_DeleteData
 * dot-2497.
 *
 * Đối chiếu gốc/backend HOSP.API: Organize/Role/Module/
 * ModuleButton Key(r)=P(keyValue,id); RehabChargeClassification
 * Key(sfflId,keyValue), RehabChargeItem Key(sfxmId,keyValue);
 * Product* Key(keyValue,keyWord,id); SysMedicineStorageIOMode
 * KeyInt(keyValue,id); SysWardBed KeyInt(cwId,keyValue) (không
 * đọc id). P lấy tên đầu tiên có giá trị không trắng, mảng join
 * csv, bool thành "true"/"false", object thành JSON, khóa trùng
 * khác hoa/thường lấy khóa đầu theo thứ tự JSON — alias lệch bị
 * chọn lặng một đích xóa, khóa sai kiểu bị ép chuỗi, entity kèm
 * audit/identity/zt và top-level scopeOrganizeId/entityList/list
 * lọt nguyên qua BFF (sanitize toàn cục chỉ cắt một phần).
 * Backend Require khóa + domain xóa 0 dòng fail rõ (dot-478/491),
 * Organize chặn xóa org phiên/top/còn cấp dưới, Module chặn còn
 * cấp dưới, ModuleButton đã gate root ở BFF dot-2405 — validator
 * này không bịa thêm ma trận quyền, chỉ ép đích xóa tường minh.
 * UI Next: BaseCrudClient gửi {keyValue, entity:{[idField]:id}}
 * (idField Id/crkfsId/sfflId), RoleClient + ModuleButton gửi
 * {keyValue}; SysWardBed/RehabChargeItem không nút Xóa ở UI gốc
 * nhưng action vẫn trong allowlist nên vẫn phải fail-closed.
 *
 * Chuẩn app HIS/EMR tương tự (Planning, senior tự approve):
 * xóa là ghi không đảo ngược nên đích xóa phải duy nhất và
 * tường minh phía server — UI confirm chỉ là lớp một, gọi thẳng
 * /api/base bỏ qua được. Giữ nguyên flow/nhãn gốc, chỉ vá
 * sanitize: allowlist đúng {keyValue, entity?:{[PK]:keyValue}},
 * cắt audit/identity/scope/list/top-level thừa (xóa luôn theo
 * tổ chức phiên như Org(r) gốc), alias mọi hoa/thường + alias
 * gốc từng họ + entity PK phải khớp nhau rồi gộp canonical
 * keyValue, lệch/rỗng-cạnh-giá-trị-thật/sai kiểu chặn 400 thay
 * vì chọn lặng; vắng khóa (chỉ entityList/list/data) không xóa
 * lặng. Khóa chuỗi: không trắng/phẩy/control, tối đa 256 ký tự;
 * khóa nguyên (crkfsId/cwId): nguyên dương int32, số hoặc chuỗi
 * số khớp nhau gộp canonical chuỗi. Lỗi tiếng Việt theo đúng
 * thông điệp Require gốc từng họ, không echo khóa.
 */

import { hasFoldedAliasKey, isBadKeyText } from './alias-guard';

interface DeleteFormSpec {
  /** Tên khóa backend đọc (mọi alias phải khớp nhau). */
  aliases: readonly string[];
  /** Trường PK trong entity UI gửi kèm (giữ lại khi khớp). */
  entityPk: string;
  intKey?: boolean;
  error: string;
}

const SPECS: Record<string, DeleteFormSpec> = {
  Organize_DeleteForm: {
    aliases: ['keyvalue', 'id'],
    entityPk: 'Id',
    error: 'Vui lòng chọn tổ chức cần xóa',
  },
  Role_DeleteForm: {
    aliases: ['keyvalue', 'id'],
    entityPk: 'Id',
    error: 'Vui lòng chọn vai trò cần xóa',
  },
  Module_DeleteForm: {
    aliases: ['keyvalue', 'id'],
    entityPk: 'Id',
    error: 'Vui lòng chọn menu cần xóa',
  },
  ModuleButton_DeleteForm: {
    aliases: ['keyvalue', 'id'],
    entityPk: 'Id',
    error: 'Vui lòng chọn nút chức năng cần xóa',
  },
  SysMedicineStorageIOMode_DeleteForm: {
    aliases: ['keyvalue', 'id'],
    entityPk: 'crkfsId',
    intKey: true,
    error: 'Vui lòng chọn phương thức nhập/xuất thuốc cần xóa',
  },
  SysWardBed_DeleteForm: {
    // Backend KeyInt(cwId,keyValue) không đọc id, nhưng id lệch
    // cạnh cwId vẫn mơ hồ đích xóa nên chặn như alias.
    aliases: ['cwid', 'keyvalue', 'id'],
    entityPk: 'cwId',
    intKey: true,
    error: 'Vui lòng chọn giường bệnh cần xóa',
  },
  RehabChargeClassification_DeleteForm: {
    aliases: ['sfflid', 'keyvalue', 'id'],
    entityPk: 'sfflId',
    error: 'Vui lòng chọn phân loại phí cần xóa',
  },
  RehabChargeItem_DeleteForm: {
    aliases: ['sfxmid', 'keyvalue', 'id'],
    entityPk: 'sfxmId',
    error: 'Vui lòng chọn hạng mục phí cần xóa',
  },
  ProductType_DeleteForm: {
    aliases: ['keyvalue', 'keyword', 'id'],
    entityPk: 'Id',
    error: 'Vui lòng chọn loại sản phẩm cần xóa',
  },
  ProductUnit_DeleteForm: {
    aliases: ['keyvalue', 'keyword', 'id'],
    entityPk: 'Id',
    error: 'Vui lòng chọn đơn vị sản phẩm cần xóa',
  },
  ProductCrkfs_DeleteForm: {
    aliases: ['keyvalue', 'keyword', 'id'],
    entityPk: 'Id',
    error: 'Vui lòng chọn phương thức nhập/xuất cần xóa',
  },
};

export const DELETE_FORM_ACTIONS = Object.keys(SPECS);

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/** Chuẩn hóa một giá trị khóa; null = sai dạng/rỗng. */
function normalizeKey(value: unknown, intKey: boolean): string | null {
  if (intKey) {
    const parsed =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && /^\d+$/.test(value.trim())
          ? Number(value.trim())
          : Number.NaN;
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 2147483647) {
      return null;
    }
    return String(parsed);
  }
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (
    trimmed === '' ||
    // dot-2662: thêm zero-width/'&nbsp;' vào khóa không thể có.
    isBadKeyText(trimmed)
  ) {
    return null;
  }
  return trimmed;
}

/**
 * Ép đích xóa duy nhất cho 11 DeleteForm chưa validator; sửa
 * payload đã sanitize về {keyValue, entity?} canonical, trả lỗi
 * tiếng Việt hoặc null. Action ngoài họ trả lỗi (fail-closed,
 * dispatch chỉ gọi đúng họ này).
 */
export function validateDeleteFormWrite(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  const spec = SPECS[action];
  if (!spec) return 'Bản ghi cần xóa không hợp lệ';
  // dot-2662 review121: alias gấp đích xóa/entity bị rebuild
  // cắt lặng cạnh khóa thật lệch giá trị — mơ hồ đích xóa
  // không đảo ngược, chặn tường minh.
  if (
    hasFoldedAliasKey(
      payload,
      new Set([...spec.aliases, 'entity']),
    )
  ) {
    return spec.error;
  }
  const intKey = spec.intKey === true;

  // Mọi alias cấp cao nhất (mọi hoa/thường) phải cùng một khóa;
  // alias rỗng/sai kiểu cạnh giá trị thật là mơ hồ P() chọn lặng
  // nên chặn, không bỏ qua.
  let key: string | null = null;
  for (const name of Object.keys(payload)) {
    if (!spec.aliases.includes(name.toLowerCase())) continue;
    const normalized = normalizeKey(payload[name], intKey);
    if (normalized === null) return spec.error;
    if (key !== null && key !== normalized) return spec.error;
    key = normalized;
  }
  if (key === null) return spec.error;

  // entity UI gửi kèm chỉ giữ PK khớp khóa; entity list/chuỗi
  // hoặc PK lệch/sai kiểu chặn, audit/identity/field lạ cắt.
  const entityKeys = Object.keys(payload).filter(
    (name) => name.toLowerCase() === 'entity',
  );
  if (entityKeys.length > 1) return spec.error;
  let entity: Record<string, unknown> | null = null;
  if (entityKeys.length === 1) {
    const raw = payload[entityKeys[0]];
    if (!isPlainRecord(raw)) return spec.error;
    if (
      hasFoldedAliasKey(raw, new Set([spec.entityPk.toLowerCase()]))
    ) {
      return spec.error;
    }
    let pkSeen = false;
    for (const name of Object.keys(raw)) {
      if (name.toLowerCase() !== spec.entityPk.toLowerCase()) continue;
      if (normalizeKey(raw[name], intKey) !== key) return spec.error;
      pkSeen = true;
    }
    if (pkSeen) entity = { [spec.entityPk]: key };
  }

  for (const name of Object.keys(payload)) delete payload[name];
  payload.keyValue = key;
  if (entity) payload.entity = entity;
  return null;
}
