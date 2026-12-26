/**
 * dot-2440 review vòng 39 lát 2 (Role/Permission, A198–A204 +
 * A434–A436 Role Index/Form/Details PARTIAL): Views/Role/Form.cshtml
 * gốc bắt buộc Tổ chức* (OrganizeId — Next ép org session qua
 * ForceIdentity nên client không gửi) + Tên* (Name class required,
 * wizard formValid trước bước 2), Code/px/Description tùy chọn, zt
 * checkbox Hiệu lực mặc định tích; bước 2 cây quyền luôn gửi
 * permissionIds=String(getCheckedNodes()) csv, rỗng tường minh khi
 * bỏ tích hết. RoleController.SubmitForm gốc permissionIds.Split(',')
 * — thiếu param thì lỗi chứ không xóa quyền lặng lẽ. HOSP.API
 * Role_SubmitForm (BaseController.Sys.cs) lấy khóa Key(r)
 * (keyValue/id top-level), Ent overlay entity cũ khi sửa, ApplyFlag
 * zt, ForceIdentity — nhưng KHÔNG Require Name, và
 * PList(permissionIds) thiếu/null/sai kiểu trả mảng rỗng;
 * SysRoleDmnService.SubmitForm xóa toàn bộ SysRoleAuthorize của vai
 * trò rồi insert lại theo danh sách, nên gọi thẳng /api/base sửa vai
 * trò mà thiếu permissionIds = xóa sạch quyền thật, tạo mới Name
 * rỗng = Sys_Role không tên, sửa explicit rỗng xóa Name cũ, zt lạ
 * thành "0" lặng lẽ (GetRoleList lọc zt='1' nên vai trò biến mất
 * khỏi cây gán người dùng), px lệch dạng lọt tới Ent. UI Next
 * (vai-tro/phan-quyen, buildRoleSubmitPayload dot-2414) luôn gửi đủ
 * nhưng BFF phải ép phía server (tiền lệ dot-2427..2438):
 * permissionIds bắt buộc có mặt tường minh — csv hoặc mảng chuỗi,
 * rỗng = xóa quyền chủ đích như UI, trim/bỏ rỗng/dedupe giữ thứ tự
 * rồi chuẩn hóa csv; tạo mới ép Name, sửa vắng mặt giữ overlay cũ,
 * explicit rỗng/lệch dạng bị chặn; Code/Description tùy chọn nhưng
 * phải chuỗi (rỗng = xóa chủ đích như form gốc); khóa sửa
 * keyValue/id phải chuỗi không trắng (entity.Id không phải khóa
 * API); px nếu có số nguyên int32 (rỗng = vắng mặt); zt nếu có
 * 1/0/true/false/on/off/bool (rỗng = vắng mặt). Khóa entity khác
 * hoa/thường vẫn nhận như Ent/Newtonsoft, chuỗi trim tại chỗ. Hàm
 * sửa payload đã sanitize và trả lỗi tiếng Việt hoặc null khi hợp lệ.
 * dot-2472 review vòng 58 slice 3 (RoleAuthorize A437/A438 + Role
 * A201/A202, tiền lệ khóa dot-2446/dot-2460): Key(r)=P(r,
 * "keyValue","id") đọc Extra không phân biệt hoa/thường + property
 * keyValue/entity bind cả khóa khác case, PList(permissionIds)
 * ExtraToken cũng không phân biệt case, Ent overlay lấy khóa
 * entity trùng khác case cuối — validator cũ chỉ đọc đúng
 * keyValue/id/permissionIds/entity nên keyValue+id lệch nhau,
 * KeyValue khác case (API sửa vai trò đó, BFF tưởng tạo mới),
 * entity.Id lệch khóa sửa/tạo mới mang Id, PermissionIds trùng
 * khác case lệch giá trị (API lấy khóa đầu), Entity trùng khác
 * case (bind lấy cuối), trường entity trùng khác case lệch giá
 * trị đều lọt: sửa nhầm vai trò + thay toàn bộ SysRoleAuthorize
 * của vai trò khác. Nay khóa sửa quét keyValue/id không phân
 * biệt case và phải khớp nhau, entity.Id phải khớp khóa sửa và
 * cấm khi tạo mới (UI sửa gửi entity.Id=keyValue, tạo mới không
 * gửi Id, PK do RoleApp.Create sinh), permissionIds quét mọi
 * khóa khác case, lệch tập đã chuẩn hóa thì chặn, khớp thì gộp
 * về một khóa permissionIds duy nhất, Entity khác case bị chặn,
 * trường trùng khác case phải khớp giá trị đã chuẩn hóa.
 */
/**
 * dot-2562 review vòng 88 slice 2 (X-27 gán vai trò): Role/Index
 * btn_users gốc mở User/Selector?from=rolerelatioinuser&
 * callbackType=json, userStaffTreeCallback POST
 * /Role/submitRoleUser?roleId {userList:[{First:UserId,
 * Second:OrganizeId}]}; domain submitRoleUser kiểm Second ==
 * role.OrganizeId rồi xóa hết Sys_UserRole của vai trò, chèn lại
 * (rỗng = xóa hết chủ đích, UI hỏi xác nhận). HOSP.API
 * Role_SubmitRoleUser vắng userList/null (sanitize BFF cắt null)
 * rơi nhánh csv PList(userList,userIds) rỗng -> xóa hết lặng lẽ +
 * success; csv userList/userIds tự đặt Second=tổ chức phiên bỏ qua
 * cây chọn; phần tử First rỗng/trùng chèn Sys_UserRole rác/trùng,
 * Second cơ sở khác phiên gán chéo cơ sở nếu khớp tổ chức vai trò.
 * UI Next (RoleUsersPanel + UserSelectorDialog, validate callback
 * dot-2528) luôn gửi đúng dạng nhưng gọi thẳng /api/base bỏ qua
 * được. BFF ép server như tiền lệ dot-2440/dot-2445/dot-2472:
 * roleId mọi khóa khác case phải khớp, chuẩn hóa một khóa;
 * userList bắt buộc mảng tường minh ([] = xóa hết), cấm alias csv
 * userIds; phần tử First/Second chuỗi không trắng, trùng
 * First+Second chặn, Second phải là tổ chức phiên (cây chọn gốc
 * isContansChildOrg=false chỉ người dùng cơ sở hiện tại; vai trò
 * hệ thống '*' UI đã khóa), cắt mọi field lạ/identity-audit trong
 * phần tử về đúng {First,Second} gốc. Hàm sửa payload đã sanitize,
 * trả lỗi tiếng Việt hoặc null.
 */
import { isBadKeyText } from './alias-guard';

export function validateRoleUserSubmit(
  payload: Record<string, unknown>,
  sessionOrganizeId: string,
): string | null {
  let roleId: string | null = null;
  for (const key of matchingKeys(payload, 'roleid')) {
    const value = payload[key];
    if (typeof value !== 'string' || value.trim() === '') {
      return 'Vui lòng chọn vai trò';
    }
    // dot-2700 review128: roleId mã rác là FK không thể
    // tồn tại (relation-project-strict chỉ cắt field).
    if (isBadKeyText(value.trim())) {
      return 'Bản ghi vai trò không hợp lệ';
    }
    if (roleId !== null && roleId !== value.trim()) {
      return 'Bản ghi vai trò không hợp lệ';
    }
    roleId = value.trim();
    if (key !== 'roleId') delete payload[key];
  }
  if (roleId === null) return 'Vui lòng chọn vai trò';
  payload.roleId = roleId;

  // Nhánh csv userIds của API không phải payload gốc — mơ hồ với
  // userList tường minh nên chặn thay vì để API tự chọn nhánh.
  if (matchingKeys(payload, 'userids').length > 0) {
    return 'Danh sách người dùng không hợp lệ';
  }
  const listKeys = matchingKeys(payload, 'userlist');
  if (listKeys.length === 0) {
    return 'Vui lòng gửi danh sách người dùng (userList) của vai trò';
  }
  let normalized: { First: string; Second: string }[] | null = null;
  for (const key of listKeys) {
    const raw = payload[key];
    if (!Array.isArray(raw)) return 'Danh sách người dùng không hợp lệ';
    const entries: { First: string; Second: string }[] = [];
    const seen = new Set<string>();
    for (const item of raw) {
      if (!isPlainRecord(item)) return 'Danh sách người dùng không hợp lệ';
      let first: string | null = null;
      let second: string | null = null;
      for (const [field, set] of [
        ['first', (v: string) => (first = v)],
        ['second', (v: string) => (second = v)],
      ] as const) {
        for (const inner of matchingKeys(item, field)) {
          const value = item[inner];
          if (typeof value !== 'string' || value.trim() === '') {
            return 'Danh sách người dùng không hợp lệ';
          }
          const current = field === 'first' ? first : second;
          if (current !== null && current !== value.trim()) {
            return 'Danh sách người dùng không hợp lệ';
          }
          set(value.trim());
        }
      }
      if (first === null || second === null) {
        return 'Danh sách người dùng không hợp lệ';
      }
      const firstStr: string = first;
      const secondStr: string = second;
      // dot-2700 review128: First mã rác (phẩy/whitespace nội
      // bộ/zero-width) là FK người dùng không thể tồn tại.
      if (isBadKeyText(firstStr)) {
        return 'Danh sách người dùng không hợp lệ';
      }
      if (secondStr !== sessionOrganizeId) {
        return 'Gửi sai, người dùng và vai trò không tương ứng cơ sở';
      }
      // dot-2695 review127: trùng cặp khác hoa/thường là cùng
      // một FK dưới SQL collation CI, chặn như trùng đúng tên
      // (relation-project-strict phía trước chỉ cắt field).
      const pair = `${secondStr.toLowerCase()}\u0000${firstStr.toLowerCase()}`;
      if (seen.has(pair)) return 'Danh sách người dùng không hợp lệ';
      seen.add(pair);
      entries.push({ First: firstStr, Second: secondStr });
    }
    if (
      normalized !== null &&
      JSON.stringify(normalized) !== JSON.stringify(entries)
    ) {
      return 'Danh sách người dùng không hợp lệ';
    }
    normalized = entries;
    if (key !== 'userList') delete payload[key];
  }
  payload.userList = normalized ?? [];
  return null;
}

const FLAG_VALUES = new Set(['1', '0', 'true', 'false', 'on', 'off']);

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function matchingKeys(
  entity: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(entity).filter((k) => k.toLowerCase() === lowerName);
}

// dot-2593 review98 (A437/A438): allowlist param gốc
// RoleController.SubmitForm (entity SysRole + permissionIds +
// keyValue) — field lạ trước đây lọt lên Ent bỏ qua lặng lẽ,
// audit/identity chỉ trông cậy sanitize, độ dài/số lượng không
// giới hạn. Nay field lạ chặn, audit/identity cắt tại
// validator, cap khóa/tên/mã 200, mô tả 500, id quyền 200 và
// tối đa 5000 quyền, gộp khóa trùng khác case về một khóa.
const ROLE_SUBMIT_AUDIT_FIELDS = new Set([
  'organizeid', 'toporganizeid', 'creatorcode', 'createtime',
  'lastmodifiercode', 'lastmodifytime', 'usercode', 'username',
  'rygh', 'userid', 'staffid', 'deptcode', 'deptname',
  'isroot', 'isadministrator', 'ishospadministrator',
]);
const ROLE_SUBMIT_TOP_FIELDS = new Set([
  'keyvalue', 'id', 'permissionids', 'entity',
  ...ROLE_SUBMIT_AUDIT_FIELDS,
]);
const ROLE_SUBMIT_ENTITY_FIELDS = new Set([
  'id', 'name', 'code', 'description', 'px', 'zt',
  ...ROLE_SUBMIT_AUDIT_FIELDS,
]);
const ROLE_SUBMIT_MAX_TEXT = 200;
const ROLE_SUBMIT_MAX_DESCRIPTION = 500;
const ROLE_SUBMIT_MAX_PERMISSIONS = 5000;

export function validateRoleSubmit(
  payload: Record<string, unknown>,
): string | null {
  for (const key of Object.keys(payload)) {
    if (!ROLE_SUBMIT_TOP_FIELDS.has(key.toLowerCase())) {
      return 'Tham số vai trò không hợp lệ';
    }
  }
  let editKey: string | null = null;
  for (const keyName of ['keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') continue;
      if (typeof value !== 'string') {
        return 'Bản ghi vai trò không hợp lệ';
      }
      if (value.trim().length > ROLE_SUBMIT_MAX_TEXT) {
        return 'Bản ghi vai trò không hợp lệ';
      }
      payload[key] = value.trim();
      if (editKey !== null && editKey !== value.trim()) {
        return 'Bản ghi vai trò không hợp lệ';
      }
      editKey = value.trim();
    }
  }
  const isEdit = editKey !== null;

  // permissionIds: vắng mặt/sai kiểu không được hiểu là "xóa hết
  // quyền" — chỉ rỗng tường minh mới là chủ đích như UI gốc.
  // Mọi khóa khác case đều bị PList đọc nên phải khớp tập đã
  // chuẩn hóa, rồi gộp về một khóa duy nhất cho upstream.
  const permissionKeys = matchingKeys(payload, 'permissionids');
  if (permissionKeys.length === 0) {
    return 'Vui lòng gửi danh sách quyền (permissionIds) của vai trò';
  }
  let normalizedCsv: string | null = null;
  for (const key of permissionKeys) {
    const rawPermissions = payload[key];
    let permissionIds: string[];
    if (typeof rawPermissions === 'string') {
      permissionIds = rawPermissions.split(',');
    } else if (
      Array.isArray(rawPermissions) &&
      rawPermissions.every((v) => typeof v === 'string')
    ) {
      permissionIds = rawPermissions as string[];
    } else {
      return 'Vui lòng gửi danh sách quyền (permissionIds) của vai trò';
    }
    const seen = new Set<string>();
    const normalized: string[] = [];
    for (const item of permissionIds) {
      const id = item.trim();
      // dot-2695 review127: dedupe CI giữ đầu như core strict
      // phía trước/relation dot-2675 (SQL CI một FK).
      if (!id || seen.has(id.toLowerCase())) continue;
      if (
        id.length > ROLE_SUBMIT_MAX_TEXT ||
        normalized.length >= ROLE_SUBMIT_MAX_PERMISSIONS
      ) {
        return 'Danh sách quyền không hợp lệ';
      }
      seen.add(id.toLowerCase());
      normalized.push(id);
    }
    const csv = normalized.join(',');
    if (normalizedCsv !== null && normalizedCsv !== csv) {
      return 'Vui lòng gửi danh sách quyền (permissionIds) của vai trò';
    }
    normalizedCsv = csv;
    if (key !== 'permissionIds') delete payload[key];
  }
  payload.permissionIds = normalizedCsv ?? '';

  // Entity khác case: Newtonsoft bind property entity lấy giá trị
  // cuối, validator chỉ kiểm entity đúng case -> chặn mơ hồ.
  if (matchingKeys(payload, 'entity').some((k) => k !== 'entity')) {
    return 'Bản ghi vai trò không hợp lệ';
  }
  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên';
  }
  for (const key of Object.keys(entity)) {
    if (!ROLE_SUBMIT_ENTITY_FIELDS.has(key.toLowerCase())) {
      return 'Trường vai trò không hợp lệ';
    }
  }

  for (const key of matchingKeys(entity, 'id')) {
    const value = entity[key];
    if (
      typeof value !== 'string' ||
      value.trim() === '' ||
      !isEdit ||
      value.trim() !== editKey
    ) {
      return 'Bản ghi vai trò không hợp lệ';
    }
    entity[key] = value.trim();
  }

  const nameKeys = matchingKeys(entity, 'name');
  if (nameKeys.length === 0) {
    if (!isEdit) return 'Vui lòng nhập Tên';
  }
  let seenName: string | null = null;
  for (const key of nameKeys) {
    const value = entity[key];
    if (typeof value !== 'string' || value.trim() === '') {
      return 'Vui lòng nhập Tên';
    }
    if (value.trim().length > ROLE_SUBMIT_MAX_TEXT) {
      return 'Trường Tên không hợp lệ';
    }
    if (seenName !== null && seenName !== value.trim()) {
      return 'Trường Tên không hợp lệ';
    }
    seenName = value.trim();
    entity[key] = value.trim();
  }

  // dot-2847 review152 X-22/X-23: Code mã vai trò key-check
  // isBadKeyText như strict 'fk'; ghi chú khoảng trắng giữ.
  for (const field of [
    { name: 'code', label: 'Mã', key: true },
    { name: 'description', label: 'Ghi chú', key: false },
  ] as const) {
    let seenText: string | null = null;
    for (const key of matchingKeys(entity, field.name)) {
      const value = entity[key];
      if (typeof value !== 'string') {
        return `Trường ${field.label} không hợp lệ`;
      }
      const max =
        field.name === 'description'
          ? ROLE_SUBMIT_MAX_DESCRIPTION
          : ROLE_SUBMIT_MAX_TEXT;
      if (value.trim().length > max) {
        return `Trường ${field.label} không hợp lệ`;
      }
      if (field.key && value.trim() !== '' && isBadKeyText(value.trim())) {
        return `Trường ${field.label} không hợp lệ`;
      }
      if (seenText !== null && seenText !== value.trim()) {
        return `Trường ${field.label} không hợp lệ`;
      }
      seenText = value.trim();
      entity[key] = value.trim();
    }
  }

  let seenPx: number | null = null;
  for (const key of matchingKeys(entity, 'px')) {
    const value = entity[key];
    if (typeof value === 'string' && value.trim() === '') {
      delete entity[key];
      continue;
    }
    const px =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && /^-?\d+$/.test(value.trim())
          ? Number(value.trim())
          : Number.NaN;
    if (!Number.isInteger(px) || px < -2147483648 || px > 2147483647) {
      return 'Trường Thứ tự hiển thị phải là số nguyên';
    }
    if (seenPx !== null && seenPx !== px) {
      return 'Trường Thứ tự hiển thị phải là số nguyên';
    }
    seenPx = px;
    entity[key] = px;
  }

  let seenZt: boolean | null = null;
  for (const key of matchingKeys(entity, 'zt')) {
    const value = entity[key];
    if (typeof value === 'string' && value.trim() === '') {
      delete entity[key];
      continue;
    }
    const valid =
      typeof value === 'boolean' ||
      value === 1 ||
      value === 0 ||
      (typeof value === 'string' &&
        FLAG_VALUES.has(value.trim().toLowerCase()));
    if (!valid) return 'Trạng thái Hiệu lực không hợp lệ';
    const on =
      value === true ||
      value === 1 ||
      (typeof value === 'string' &&
        ['1', 'true', 'on'].includes(value.trim().toLowerCase()));
    if (seenZt !== null && seenZt !== on) {
      return 'Trạng thái Hiệu lực không hợp lệ';
    }
    seenZt = on;
    if (typeof value === 'string') entity[key] = value.trim();
  }

  // Chỉ giữ khóa gốc (giữ spelling client gửi như Ent bind
  // không phân biệt case), audit/identity bị cắt, khóa trùng
  // khác case gộp về khóa đầu (giá trị đã kiểm nhất quán).
  const outEntity: Record<string, unknown> = {};
  const seenEntity = new Set<string>();
  for (const [key, value] of Object.entries(entity)) {
    const lower = key.toLowerCase();
    if (ROLE_SUBMIT_AUDIT_FIELDS.has(lower) || seenEntity.has(lower)) {
      continue;
    }
    seenEntity.add(lower);
    outEntity[key] = value;
  }
  const editKeyName = Object.keys(payload).find(
    (k) => k.toLowerCase() === 'keyvalue' || k.toLowerCase() === 'id',
  );
  const editKeyRaw = editKeyName ? payload[editKeyName] : undefined;
  for (const key of Object.keys(payload)) delete payload[key];
  if (editKeyName) {
    payload[editKeyName] =
      editKey ?? (typeof editKeyRaw === 'string' ? editKeyRaw.trim() : '');
  }
  payload.entity = outEntity;
  payload.permissionIds = normalizedCsv ?? '';
  return null;
}
