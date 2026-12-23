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
  let isEdit = false;
  for (const keyName of ['keyValue', 'id'] as const) {
    const value = payload[keyName];
    if (value === undefined) continue;
    if (typeof value === 'string' && value.trim() === '') continue;
    if (typeof value !== 'string') {
      return 'Bản ghi vai trò không hợp lệ';
    }
    payload[keyName] = value.trim();
    isEdit = true;
  }

  // permissionIds: vắng mặt/sai kiểu không được hiểu là "xóa hết
  // quyền" — chỉ rỗng tường minh mới là chủ đích như UI gốc.
  const rawPermissions = payload.permissionIds;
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
  payload.permissionIds = normalized.join(',');

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên';
  }

  const nameKeys = matchingKeys(entity, 'name');
  if (nameKeys.length === 0) {
    if (!isEdit) return 'Vui lòng nhập Tên';
  }
  for (const key of nameKeys) {
    const value = entity[key];
    if (typeof value !== 'string' || value.trim() === '') {
      return 'Vui lòng nhập Tên';
    }
    entity[key] = value.trim();
  }

  for (const field of [
    { name: 'code', label: 'Mã' },
    { name: 'description', label: 'Ghi chú' },
  ] as const) {
    for (const key of matchingKeys(entity, field.name)) {
      const value = entity[key];
      if (typeof value !== 'string') {
        return `Trường ${field.label} không hợp lệ`;
      }
      entity[key] = value.trim();
    }
  }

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
    entity[key] = px;
  }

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
    if (typeof value === 'string') entity[key] = value.trim();
  }

  return null;
}
