/**
 * dot-2571 review vòng 91 slice 2 (X-22/X-23, họ
 * Application/ModuleButton auth-organize — họ ghi nhạy cảm tiếp
 * theo sau ReportManagement dot-2566 + Consult dot-2568): 6
 * action ghi ủy quyền tổ chức trong allowlist BFF
 * (Application_/ModuleButton_ UpdateAuthOrganizeList +
 * AuthAllOrganize + AuthCancelAllOrganize) trước đây không có
 * validator, không nêu tên trong dispatch base-bff, đi đường
 * generic chỉ qua sanitize (ModuleButton đã có gate root
 * dot-2405 ở authority.ts, Application chưa gate riêng — slice
 * này không tự bịa ma trận quyền, chỉ validation/audit).
 * Đối chiếu gốc: Application/ModuleButton Organizes.cshtml
 * submit UpdateAuthOrganizeList {keyValue, orgList=String(
 * checkedNodes) csv Id tổ chức}, AuthAll/CancelAll {keyValue}
 * kèm modalConfirm; UI Next ApplicationOrganizeAuth gửi
 * {keyValue, orgList[]} rỗng chặn trước (canSaveAuthOrganize),
 * module-button.ts saveButtonOrgs gửi orgList[] trong đó [] =
 * xóa hết ủy quyền như domain gốc, authAllButtonOrgs {keyValue}.
 * HOSP.API BaseController.Sys.cs: Key(r)=P(r,"keyValue","id")
 * lấy khóa đầu không phân biệt hoa/thường, PList(r,"orgList")
 * bỏ phần tử rỗng lặng; Require(keyValue) cả 6 action,
 * Application_Update chặn orgList rỗng, ModuleButton_Update
 * orgList rỗng = xóa hết (dot-478 giữ nghĩa gốc).
 *
 * Lệch thật tại base: ModuleButton_Update vắng mặt orgList (hay
 * null, ["",null]) -> PList rỗng -> domain xóa sạch
 * Sys_OrganizeAuthorize, không phân biệt vắng mặt với [] chủ
 * đích của UI — gọi thẳng /api/base thiếu một trường là thu hồi
 * toàn bộ ủy quyền nút. Application_Update phần tử rỗng/sai
 * kiểu bị PList bỏ lặng rồi ghi tập con. Alias keyValue/id/
 * KEYVALUE và orgList/OrgList lệch giá trị mơ hồ theo thứ tự
 * khóa JSON (ExtraToken khóa đầu); keyValue số/bool/mảng bị P
 * ép thành chuỗi ("123"/"true"/csv) thay vì chặn. orgList chứa
 * '*' (wildcard chỉ AuthAll mới ghi), Id chứa khoảng trắng/
 * phẩy lọt xuống join(",") rồi Split domain thành Id khác.
 *
 * Audit/identity: Sys_OrganizeApplication/Sys_OrganizeAuthorize
 * CreatorCode/CreateTime/zt/ItemType/TopOrganizeId do domain
 * đóng từ operator phiên + GETDATE() + hằng ItemType=2/'*'
 * (SysApplicationDmnService/SysModuleDmnService), client không
 * có trường nào để khai; nhưng payload kèm entity{...}/
 * CreatorCode/CreateTime/OrganizeId/itemType/ItemId/zt/
 * scopeOrganizeId/page/rows trước đây lọt nguyên qua BFF tới
 * API (sanitize toàn cục dot-2547/2553 chỉ cắt một phần).
 * Validator allowlist đúng param gốc từng action
 * ({keyValue,orgList} / {keyValue}), cắt phần còn lại
 * fail-closed như tiền lệ consult-submit dot-2568;
 * scopeOrganizeId bị cắt nên ghi luôn theo tổ chức phiên.
 *
 * Quy ước: khóa khác hoa/thường + alias id vẫn nhận như Key/PList
 * gốc nhưng hai khóa cùng trường lệch giá trị đã chuẩn hóa =
 * mơ hồ, chặn, khớp thì gộp về canonical; keyValue/Id tổ chức
 * chuỗi không trắng, không khoảng trắng/phẩy bên trong, trim;
 * orgList mảng chuỗi hoặc csv gốc, phần tử rỗng/sai kiểu/'*'
 * chặn (thay vì PList bỏ lặng), trùng dedupe không phân biệt
 * hoa/thường giữ thứ tự (domain Distinct OrdinalIgnoreCase),
 * chuẩn hóa mảng. Application_Update orgList bắt buộc không
 * rỗng như API/UI; ModuleButton_Update orgList bắt buộc có mặt
 * tường minh, []/"" tường minh = xóa hết như gốc/UI. Hàm sửa
 * payload đã sanitize, trả lỗi tiếng Việt hoặc null khi hợp lệ;
 * action ngoài họ trả null, không sửa payload.
 */

import { hasFoldedAliasKey, isBadKeyText } from './alias-guard';

const KNOWN_LOWERS = new Set(['keyvalue', 'id', 'orglist']);

const UPDATE_ACTIONS = new Set([
  'Application_UpdateAuthOrganizeList',
  'ModuleButton_UpdateAuthOrganizeList',
]);

const AUTH_ALL_ACTIONS = new Set([
  'Application_AuthAllOrganize',
  'Application_AuthCancelAllOrganize',
  'ModuleButton_AuthAllOrganize',
  'ModuleButton_AuthCancelAllOrganize',
]);

function matchingKeys(
  record: Record<string, unknown>,
  lowerNames: string[],
): string[] {
  return Object.keys(record).filter((k) =>
    lowerNames.includes(k.toLowerCase()),
  );
}

/** Id không trắng, không khoảng trắng/phẩy bên trong. */
function idText(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const trimmed = v.trim();
  // dot-2590: cap độ dài khóa như organize-auth-read (200) —
  // chuỗi 200k sanitize cho qua vẫn xuống SQL param/domain.
  // dot-2597 review100: '*' là wildcard OrganizeId AuthAll ghi,
  // không phải Id ứng dụng/nút — keyValue='*' trước đây qua BFF
  // (chỉ orgList chặn '*'), domain xóa theo ItemId không kiểm tra
  // tồn tại ở nhánh rỗng/cancel-all.
  if (
    trimmed === '' ||
    trimmed === '*' ||
    trimmed.length > 200 ||
    // dot-2662: control/zero-width/'&nbsp;' cũng là Id không
    // thể tồn tại như whitespace/phẩy.
    isBadKeyText(trimmed)
  ) {
    return null;
  }
  return trimmed;
}

/**
 * keyValue bắt buộc: mọi alias keyValue/id khác hoa/thường phải
 * cùng một Id (Key gốc lấy khóa đầu, lệch nhau = mơ hồ).
 */
function requireKeyValue(
  payload: Record<string, unknown>,
  chooseMessage: string,
): string | null {
  let seen: string | null = null;
  for (const key of matchingKeys(payload, ['keyvalue', 'id'])) {
    const id = idText(payload[key]);
    if (id === null) return chooseMessage;
    if (seen !== null && seen !== id) return 'Bản ghi không hợp lệ';
    seen = id;
    if (key !== 'keyValue') delete payload[key];
  }
  if (seen === null) return chooseMessage;
  payload.keyValue = seen;
  return null;
}

/**
 * Chuẩn hóa một giá trị orgList (mảng/csv) thành mảng Id dedupe;
 * null khi lệch. Rỗng tường minh ([]/"") trả [] — caller quyết
 * định rỗng có hợp lệ không theo từng họ.
 */
function orgListValue(v: unknown): string[] | null {
  if (typeof v === 'string' && v.trim() === '') return [];
  const parts: unknown[] =
    typeof v === 'string' ? v.split(',') : Array.isArray(v) ? v : [];
  if (!Array.isArray(v) && typeof v !== 'string') return null;
  // dot-2590: mảng >1000 sanitize đã chặn, csv gốc lách cap đó —
  // chặn cùng ngưỡng trước khi join/Split domain quét hàng nghìn Id.
  if (parts.length > 1000) return null;
  const out: string[] = [];
  const seen = new Set<string>();
  for (const part of parts) {
    const id = idText(part);
    // Phần tử rỗng/sai kiểu: PList gốc bỏ lặng (ModuleButton
    // thành xóa sạch, Application ghi tập con) — chặn từ BFF.
    // '*' là wildcard AuthAll ghi, không phải Id tổ chức chọn.
    if (id === null || id === '*') return null;
    const lower = id.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      out.push(id);
    }
  }
  return out;
}

function requireOrgList(
  payload: Record<string, unknown>,
  allowEmpty: boolean,
): string | null {
  let seen: string[] | null = null;
  for (const key of matchingKeys(payload, ['orglist'])) {
    const list = orgListValue(payload[key]);
    if (list === null) return 'Danh sách cơ sở ủy quyền không hợp lệ';
    if (
      seen !== null &&
      (seen.length !== list.length ||
        seen.some((id, i) => id.toLowerCase() !== list[i].toLowerCase()))
    ) {
      return 'Danh sách cơ sở ủy quyền không hợp lệ';
    }
    seen = list;
    if (key !== 'orgList') delete payload[key];
  }
  // Vắng mặt orgList: ModuleButton gốc/API biến thành xóa sạch
  // ủy quyền — bắt buộc khai tường minh ([] mới là xóa hết).
  if (seen === null) return 'Vui lòng chọn cơ sở được ủy quyền.';
  if (!allowEmpty && seen.length === 0) {
    return 'Vui lòng chọn tổ chức được ủy quyền.';
  }
  payload.orgList = seen;
  return null;
}

/** Cắt mọi khóa ngoài param gốc của action (audit/identity/entity-only). */
function prunePayload(
  payload: Record<string, unknown>,
  allowed: Set<string>,
): void {
  for (const key of Object.keys(payload)) {
    if (!allowed.has(key)) delete payload[key];
  }
}

export function validateAuthOrganizeWrite(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  // dot-2662 review121: alias gấp bị prune cắt lặng — ' orgList'
  // cạnh orgList=[] thành xóa sạch ủy quyền ModuleButton, alias
  // keyValue padded cạnh khóa thật mơ hồ đích ủy quyền.
  if (
    (UPDATE_ACTIONS.has(action) || AUTH_ALL_ACTIONS.has(action)) &&
    hasFoldedAliasKey(payload, KNOWN_LOWERS)
  ) {
    return 'Bản ghi không hợp lệ';
  }
  const isApplication = action.startsWith('Application_');
  const chooseMessage = isApplication
    ? 'Vui lòng chọn ứng dụng'
    : 'Vui lòng chọn nút chức năng';
  if (UPDATE_ACTIONS.has(action)) {
    const keyError = requireKeyValue(payload, chooseMessage);
    if (keyError) return keyError;
    // Application: orgList rỗng chặn như API/UI; ModuleButton:
    // [] tường minh = xóa hết như gốc, vắng mặt vẫn chặn trên.
    const orgError = requireOrgList(payload, !isApplication);
    if (orgError) return orgError;
    prunePayload(payload, new Set(['keyValue', 'orgList']));
    return null;
  }
  if (AUTH_ALL_ACTIONS.has(action)) {
    const keyError = requireKeyValue(payload, chooseMessage);
    if (keyError) return keyError;
    prunePayload(payload, new Set(['keyValue']));
    return null;
  }
  return null;
}
