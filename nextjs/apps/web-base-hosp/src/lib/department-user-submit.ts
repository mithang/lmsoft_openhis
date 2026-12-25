/**
 * dot-2604 review vòng 102 slice2: 3 action ghi cuối chưa
 * validator fail-closed sau họ DeleteForm dot-2601 (X-22/X-23) —
 * Department_UpdateYbUpload + User_Disabled/EnabledAccount.
 *
 * Đối chiếu gốc .NET Web: DepartmentController.UpdateYbUpload
 * (int uploadYB, string id) ghi thẳng repo; Views/Department/
 * Index UploadYB chỉ 1 "đã tải lên BHYT" / 0 "chưa tải" (btn
 * upload/update/revoke chặn theo 1/0). UserController.Disabled/
 * EnabledAccount(string keyValue) + antiforgery; Views/User/Index
 * btn_disabled/btn_enabled chỉ gửi {keyValue: Id} sau confirm,
 * btn_enabled còn chặn zt tắt ở UI ("Tài khoản đang ở trạng thái
 * vô hiệu,không thể bật").
 *
 * HOSP.API: Department PInt(r,"uploadYB") ?? 0 + Key(r,"id",
 * "keyValue") + Require(id,"Vui lòng chọn khoa") rồi repo
 * UpdateYbUpload (khoa không tồn tại Fail "Khoa không tồn tại")
 * — vắng/rỗng uploadYB thành 0 ghi lặng hạ cờ BHYT, uploadYB
 * nguyên bất kỳ (2/-1/999) lưu nguyên vào Sys_Department.
 * UploadYB. User Key(r)=P(keyValue,id) + Require(keyValue,"Vui
 * lòng chọn tài khoản") + kiểm tồn tại logon + Disabled chặn tự
 * vô hiệu — nhưng P lấy tên đầu tiên có giá trị không trắng,
 * mảng join csv, bool thành "true"/"false", object thành JSON,
 * khóa trùng khác hoa/thường lấy khóa đầu theo thứ tự JSON:
 * alias lệch/rỗng cạnh giá trị thật bị chọn lặng một đích
 * khóa/mở, khóa sai kiểu bị ép chuỗi, entity kèm audit/identity
 * (Locked/zt/Account/mật khẩu lạc) + scope/list/top-level thừa
 * lọt nguyên qua BFF (sanitize toàn cục chỉ cắt một phần).
 * UI Next: khoa/phòng rowAction {id, uploadYB:'0'|'1'} (prompt
 * allowedValues), người dùng rowAction {keyValue} — gọi thẳng
 * /api/base bỏ qua UI/confirm được.
 *
 * Chuẩn app HIS/EMR tương tự (Planning, senior tự approve):
 * đổi cờ BHYT và khóa/mở tài khoản là ghi nhạy cảm, đích ghi +
 * giá trị cờ phải duy nhất và tường minh phía server — confirm/
 * prompt UI chỉ là lớp một. Giữ nguyên flow/nhãn gốc, chỉ vá
 * sanitize: allowlist đúng {id, uploadYB, entity?:{Id}} cho
 * khoa và {keyValue, entity?:{Id}} cho người dùng, cắt audit/
 * identity/scope/list/top-level thừa, alias mọi hoa/thường +
 * alias gốc (id/keyValue) + entity PK phải khớp nhau rồi gộp
 * canonical, lệch/rỗng-cạnh-giá-trị-thật/sai kiểu chặn 400 thay
 * vì chọn lặng; vắng uploadYB không hạ cờ lặng, uploadYB chỉ
 * 0/1 (số hoặc chuỗi '0'/'1' khớp nhau gộp canonical chuỗi như
 * UI prompt gửi). Khóa chuỗi: không trắng/phẩy/control, tối đa
 * 256 ký tự. Lỗi tiếng Việt theo đúng thông điệp Require gốc,
 * không echo khóa/mật khẩu. Residual không tự chế ở BFF: Enabled
 * khi zt="0" gốc chỉ chặn ở UI, API không kiểm zt (đã ghi ở
 * user-submit dot-2445) — chờ backend/live, validator không đọc
 * thêm dữ liệu.
 */

import { hasFoldedAliasKey, isBadKeyText } from './alias-guard';

interface DeptUserSpec {
  /** Tên khóa backend đọc (mọi alias phải khớp nhau). */
  aliases: readonly string[];
  /** Khóa canonical giữ lại như UI Next gửi. */
  canonicalKey: string;
  error: string;
  /** Department_UpdateYbUpload bắt buộc cờ uploadYB 0/1. */
  requireUploadYb?: boolean;
}

const SPECS: Record<string, DeptUserSpec> = {
  Department_UpdateYbUpload: {
    aliases: ['id', 'keyvalue'],
    canonicalKey: 'id',
    error: 'Vui lòng chọn khoa',
    requireUploadYb: true,
  },
  User_DisabledAccount: {
    aliases: ['keyvalue', 'id'],
    canonicalKey: 'keyValue',
    error: 'Vui lòng chọn tài khoản',
  },
  User_EnabledAccount: {
    aliases: ['keyvalue', 'id'],
    canonicalKey: 'keyValue',
    error: 'Vui lòng chọn tài khoản',
  },
};

export const DEPT_USER_ACTIONS = Object.keys(SPECS);

const UPLOAD_YB_ERROR =
  'Vui lòng chọn trạng thái tải lên BHYT (1 = đã tải, 0 = chưa)';

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/** Chuẩn hóa một giá trị khóa; null = sai dạng/rỗng. */
function normalizeKey(value: unknown): string | null {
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

/** Cờ UploadYB chỉ 0/1; null = vắng/sai miền/sai kiểu. */
function normalizeUploadYb(value: unknown): string | null {
  if (value === 0 || value === 1) return String(value);
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed === '0' || trimmed === '1') return trimmed;
  }
  return null;
}

/**
 * Ép đích ghi duy nhất cho Department_UpdateYbUpload + User
 * khóa/mở; sửa payload đã sanitize về allowlist canonical, trả
 * lỗi tiếng Việt hoặc null. Action ngoài họ trả lỗi
 * (fail-closed, dispatch chỉ gọi đúng họ này).
 */
export function validateDeptUserWrite(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  const spec = SPECS[action];
  if (!spec) return 'Bản ghi không hợp lệ';
  // dot-2662 review121: alias gấp đích khóa/mở tài khoản +
  // cờ uploadYB bị rebuild cắt lặng cạnh giá trị thật lệch —
  // mơ hồ đích/cờ, chặn tường minh.
  if (
    hasFoldedAliasKey(
      payload,
      new Set([...spec.aliases, 'entity', 'uploadyb']),
    )
  ) {
    return spec.error;
  }

  // Mọi alias cấp cao nhất (mọi hoa/thường) phải cùng một khóa;
  // alias rỗng/sai kiểu cạnh giá trị thật là mơ hồ P() chọn lặng
  // nên chặn, không bỏ qua.
  let key: string | null = null;
  for (const name of Object.keys(payload)) {
    if (!spec.aliases.includes(name.toLowerCase())) continue;
    const normalized = normalizeKey(payload[name]);
    if (normalized === null) return spec.error;
    if (key !== null && key !== normalized) return spec.error;
    key = normalized;
  }
  if (key === null) return spec.error;

  // uploadYB bắt buộc tường minh 0/1: vắng/rỗng không thành 0
  // lặng như PInt ?? 0 ở API, alias trùng phải khớp nhau.
  let uploadYB: string | null = null;
  if (spec.requireUploadYb) {
    for (const name of Object.keys(payload)) {
      if (name.toLowerCase() !== 'uploadyb') continue;
      const normalized = normalizeUploadYb(payload[name]);
      if (normalized === null) return UPLOAD_YB_ERROR;
      if (uploadYB !== null && uploadYB !== normalized) {
        return UPLOAD_YB_ERROR;
      }
      uploadYB = normalized;
    }
    if (uploadYB === null) return UPLOAD_YB_ERROR;
  }

  // entity kèm theo chỉ giữ PK Id khớp khóa; entity list/chuỗi
  // hoặc PK lệch/sai kiểu chặn, audit/identity/field lạ cắt.
  const entityKeys = Object.keys(payload).filter(
    (name) => name.toLowerCase() === 'entity',
  );
  if (entityKeys.length > 1) return spec.error;
  let entity: Record<string, unknown> | null = null;
  if (entityKeys.length === 1) {
    const raw = payload[entityKeys[0]];
    if (!isPlainRecord(raw)) return spec.error;
    if (hasFoldedAliasKey(raw, new Set(['id']))) return spec.error;
    let pkSeen = false;
    for (const name of Object.keys(raw)) {
      if (name.toLowerCase() !== 'id') continue;
      if (normalizeKey(raw[name]) !== key) return spec.error;
      pkSeen = true;
    }
    if (pkSeen) entity = { Id: key };
  }

  for (const name of Object.keys(payload)) delete payload[name];
  payload[spec.canonicalKey] = key;
  if (uploadYB !== null) payload.uploadYB = uploadYB;
  if (entity) payload.entity = entity;
  return null;
}
