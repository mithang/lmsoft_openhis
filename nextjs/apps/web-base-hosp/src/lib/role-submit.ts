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

export function validateRoleSubmit(
  payload: Record<string, unknown>,
): string | null {
  let editKey: string | null = null;
  for (const keyName of ['keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') continue;
      if (typeof value !== 'string') {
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
      if (!id || seen.has(id)) continue;
      seen.add(id);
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
    if (seenName !== null && seenName !== value.trim()) {
      return 'Trường Tên không hợp lệ';
    }
    seenName = value.trim();
    entity[key] = value.trim();
  }

  for (const field of [
    { name: 'code', label: 'Mã' },
    { name: 'description', label: 'Ghi chú' },
  ] as const) {
    let seenText: string | null = null;
    for (const key of matchingKeys(entity, field.name)) {
      const value = entity[key];
      if (typeof value !== 'string') {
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

  return null;
}
