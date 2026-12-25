/**
 * dot-2634 review112 slice2 (X-22/X-23 PARTIAL): strict allowlist
 * 10 action ghi còn lại họ quan hệ/dự án/mật khẩu cá nhân trong
 * mẫu số con dot-2626 (strict 75/100 -> 85/100, còn 15 action =
 * 3 DeleteForm + 12 khác).
 *
 * Đối chiếu gốc .NET (HOSP.API BaseController.Sys/UserStaff/Sys2)
 * vs BFF validator tầng một:
 * - Project_Insert/UpdateMl đọc phẳng kmmc/kmdm/sjkmdm/xmlx/
 *   gmlbz/sl/zt, Insert/UpdateProjectMx kmdm/xmdm, DeleteMl kmdm;
 *   tier1 project-submit đã dựng lại đúng tham số gốc, alias lệch
 *   chặn, entity UI lệch phẳng chặn — đã strict, nay khóa thêm
 *   tầng cắt top-level/entity lạ trước tier1 (entity hỏng dạng
 *   giữ nguyên cho tier1 chặn, không cắt lặng lẽ thành ghi phẳng).
 * - User_SubmitPersonalPassword gốc chỉ đổi mật khẩu của chính
 *   userCode session (P newpwd/newPassword + UserCode(r)); BFF
 *   dispatch đã chỉ gửi {newpwd}. Strict chỉ giữ đúng newpwd,
 *   cắt userId/keyValue/account/newPassword/audit — không mở
 *   đường đặt lại mật khẩu người khác (A346/X-26 chờ user chốt).
 * - Role_SubmitRoleUser (roleId + userList FirstSecond, tier1
 *   dot-2562 ép Second = tổ chức phiên, cấm csv userIds) và
 *   User_UpdateUserRole (keyValue/id + roleList) /
 *   User_SubmitUserStaff (userId + staffIds) /
 *   User_SubmitUserYfbm (userId + yfbmCode/yfbmCodes) tier1
 *   dot-2445/2562 chuẩn hóa khóa/list + alias lệch chặn nhưng
 *   top-level thừa (entity, khóa đích khác họ, field lạ) còn
 *   lọt upstream — strict cắt về đúng tham số gốc + alias tier1
 *   đã khóa, phần tử userList cắt về {First,Second}.
 *
 * Validator chạy TRƯỚC tier1 trong dispatch (1 import + 1 khối
 * if ở base-bff, sau khối core dot-2630): chỉ cắt, không tự
 * quyết required/list/org/mật khẩu — tier1 phía sau giữ nguyên
 * thông điệp và ngữ nghĩa (rỗng tường minh = xóa hết quan hệ,
 * Second khác cơ sở chặn, vắng list chặn). Audit/identity đã
 * được sanitize cắt, strict cắt thêm mọi top-level ngoài
 * allowlist gốc kể cả field lạ chưa biết. Chuẩn app HIS tương
 * tự (OpenMRS/Bahmni: audit hệ thống đóng, validate server) —
 * giữ nguyên flow/nhãn gốc, chỉ vá sanitize.
 */

import { hasFoldedAliasKey } from './alias-guard';

const ML_FIELDS = [
  'kmmc',
  'kmdm',
  'sjkmdm',
  'xmlx',
  'gmlbz',
  'sl',
  'zt',
] as const;

/** Allowlist top-level (lowercase) từng action; alias giữ cho
 *  tier1 kiểm khớp, khóa đích khác họ bị cắt. */
const SPECS: Record<string, readonly string[]> = {
  Role_SubmitRoleUser: ['roleid', 'userlist', 'userids'],
  // Chỉ newpwd đúng case như dispatch/UI; alias newPassword/
  // NEWPWD và mọi khóa đích bị cắt (chỉ đổi của chính mình).
  User_SubmitPersonalPassword: [],
  User_UpdateUserRole: ['keyvalue', 'id', 'rolelist'],
  User_SubmitUserStaff: ['userid', 'staffids'],
  User_SubmitUserYfbm: ['userid', 'yfbmcode', 'yfbmcodes'],
  Project_InsertProjectMx: ['kmdm', 'xmdm'],
  Project_UpdateProjectMx: ['kmdm', 'xmdm'],
  Project_DeleteMl: ['kmdm'],
  Project_InsertMl: [...ML_FIELDS, 'keyvalue', 'id', 'entity'],
  Project_UpdateMl: [...ML_FIELDS, 'keyvalue', 'id', 'entity'],
};

export const RELATION_PROJECT_STRICT_ACTIONS = Object.keys(SPECS);

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function pruneRecord(
  record: Record<string, unknown>,
  allowedLower: ReadonlySet<string>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record)) {
    if (allowedLower.has(key.toLowerCase())) out[key] = value;
  }
  return out;
}

export function validateRelationProjectStrict(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  const spec = SPECS[action];
  if (!spec) return null;

  if (action === 'User_SubmitPersonalPassword') {
    const hasNewpwd = Object.hasOwn(payload, 'newpwd');
    const newpwd = payload.newpwd;
    for (const key of Object.keys(payload)) delete payload[key];
    if (hasNewpwd) payload.newpwd = newpwd;
    return null;
  }

  const allowed = new Set(spec);
  // dot-2659 review120: alias gấp padded/fullwidth của param
  // gốc/audit chặn fail-closed thay vì cắt lặng thành vắng
  // mặt (sửa/gán thành tạo/xóa lặng). PersonalPassword ở
  // trên không đổi (ngoài phạm vi, A346/X-26 chờ user).
  if (hasFoldedAliasKey(payload, allowed)) {
    return 'Bản ghi không hợp lệ';
  }
  for (const key of Object.keys(payload)) {
    if (!allowed.has(key.toLowerCase())) delete payload[key];
  }

  if (action === 'Role_SubmitRoleUser') {
    // Phần tử cắt về First/Second gốc; phần tử hỏng dạng giữ
    // nguyên cho tier1 chặn (không cắt thành xóa hết lặng lẽ).
    for (const key of Object.keys(payload)) {
      if (key.toLowerCase() !== 'userlist') continue;
      const raw = payload[key];
      if (!Array.isArray(raw)) continue;
      if (
        raw.some(
          (item) =>
            isPlainRecord(item) &&
            hasFoldedAliasKey(item, new Set(['first', 'second'])),
        )
      ) {
        return 'Bản ghi không hợp lệ';
      }
      payload[key] = raw.map((item) =>
        isPlainRecord(item)
          ? pruneRecord(item, new Set(['first', 'second']))
          : item,
      );
    }
  }

  if (action === 'Project_InsertMl' || action === 'Project_UpdateMl') {
    // Entity là bản sao phẳng UI: cắt audit/field lạ trong
    // entity, giữ field form + id để tier1 đối chiếu lệch
    // phẳng/khóa; entity hỏng dạng giữ nguyên cho tier1 chặn.
    for (const key of Object.keys(payload)) {
      if (key.toLowerCase() !== 'entity') continue;
      const raw = payload[key];
      if (
        isPlainRecord(raw) &&
        hasFoldedAliasKey(raw, new Set([...ML_FIELDS, 'id']))
      ) {
        return 'Bản ghi không hợp lệ';
      }
      if (isPlainRecord(raw)) {
        payload[key] = pruneRecord(
          raw,
          new Set([...ML_FIELDS, 'id']),
        );
      }
    }
  }

  return null;
}
