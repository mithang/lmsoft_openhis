/**
 * dot-2445 review vòng 44 (User batch 81, A497–A499 + A338–A354):
 * Views/User/Form.cshtml gốc bắt buộc Tài khoản* Account + Mật
 * khẩu* UserPassword (sửa: ô mật khẩu disabled "******", không đổi
 * mật khẩu qua SubmitForm — đặt lại hộ BLOCKED A351, tự đổi qua
 * SubmitPersonalPassword A350 đã ép dot-2396), checkbox zt Hiệu
 * lực, px tùy chọn; Details.cshtml Account + zt Có/Không + px,
 * không submit riêng; Index.cshtml cột zt "Hiệu lực",
 * DepartmentName "Tên khoa", Locked "Cho phép đăng nhập".
 * HOSP.API User_SubmitForm chỉ ép mật khẩu ban đầu khi tạo mới,
 * KHÔNG Require Account (service chỉ kiểm trùng Account) — gọi
 * thẳng /api/base tạo user Account null/rỗng, sửa explicit rỗng
 * xóa Account cũ, zt lạ thành "0" (tắt Hiệu lực), LanguageType lạ
 * thành null lặng lẽ (bool true còn thành "True" != "true" nên
 * mất "en"), px lệch dạng lọt Ent, logOnEntity lệch dạng và
 * UserId/UserSecretkey client khai lọt upstream. UI Next required
 * đủ nhưng gọi thẳng bỏ qua UI được. BFF ép server (tiền lệ
 * dot-2427..2444): tạo mới ép Account + mật khẩu ban đầu (không
 * trim mật khẩu — khoảng trắng có thể là một phần mật khẩu như
 * BaseCrudClient), sửa vắng mặt giữ overlay, explicit rỗng/lệch
 * dạng 400; zt 1/0/true/false/on/off/bool, px int32, LanguageType
 * chỉ true/false/en/bool (rỗng bỏ như vắng mặt), bỏ
 * UserId/UserSecretkey/UserPwdPlaintext client khai khỏi
 * logOnEntity (API/service tự sinh). Không ép độ phức tạp mật
 * khẩu ban đầu: Form gốc chỉ required (khác RevisePassword cá
 * nhân 6–16 chữ+số dot-2396).
 * Quan hệ A347 Roles/A338 CorrelationPharmacy/A353
 * StaffCorrelation: modal gốc luôn gửi key + roleList/staffIds/
 * yfbmCode csv ('' = xóa hết liên kết) nhưng API PList vắng mặt =
 * mảng rỗng -> xóa sạch vai trò/nhân viên/nhà thuốc lặng lẽ — ép
 * tường minh cả khóa lẫn list, csv chuẩn hóa trim/bỏ rỗng/trùng.
 * Disabled/EnabledAccount API đã Require key + tồn tại + chặn tự
 * vô hiệu nên không thêm validator; Enabled khi zt="0" gốc chặn ở
 * Index (btn_enabled) nhưng API không kiểm zt — residual chờ
 * live/backend, không tự chế đọc thêm ở BFF vòng này.
 */
const FLAG_VALUES = new Set(['1', '0', 'true', 'false', 'on', 'off']);
const LOGON_STRIP = new Set(['userid', 'usersecretkey', 'userpwdplaintext']);

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function matchingKeys(
  record: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(record).filter((k) => k.toLowerCase() === lowerName);
}

function isFlagValue(value: unknown): boolean {
  return (
    typeof value === 'boolean' ||
    value === 1 ||
    value === 0 ||
    (typeof value === 'string' &&
      FLAG_VALUES.has(value.trim().toLowerCase()))
  );
}

/** csv mã liên kết: chuỗi csv hoặc mảng chuỗi/số -> csv trim/bỏ
 * rỗng/trùng giữ thứ tự; '' giữ '' (xóa hết chủ đích); lệch dạng
 * -> null. */
function normalizeCodeList(value: unknown): string | null {
  const parts: string[] = [];
  if (typeof value === 'string') {
    parts.push(...value.split(','));
  } else if (Array.isArray(value)) {
    for (const item of value) {
      if (typeof item === 'string') parts.push(item);
      else if (typeof item === 'number' && Number.isFinite(item)) {
        parts.push(String(item));
      } else return null;
    }
  } else {
    return null;
  }
  const out: string[] = [];
  for (const raw of parts) {
    const code = raw.trim();
    if (code && !out.includes(code)) out.push(code);
  }
  return out.join(',');
}

function editKeyOf(
  payload: Record<string, unknown>,
): { key: string | null } | { error: string } {
  let editKey: string | null = null;
  for (const keyName of ['keyValue', 'id'] as const) {
    const value = payload[keyName];
    if (value === undefined) continue;
    if (typeof value === 'string' && value.trim() === '') continue;
    if (typeof value !== 'string') {
      return { error: 'Bản ghi người dùng không hợp lệ' };
    }
    payload[keyName] = value.trim();
    editKey = value.trim();
  }
  return { key: editKey };
}

export function validateUserSubmit(
  payload: Record<string, unknown>,
): string | null {
  const keyResult = editKeyOf(payload);
  if ('error' in keyResult) return keyResult.error;
  const editKey = keyResult.key;
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tài khoản';
  }

  for (const key of matchingKeys(entity, 'id')) {
    const value = entity[key];
    if (typeof value !== 'string' || value.trim() === '') {
      return 'Bản ghi người dùng không hợp lệ';
    }
    entity[key] = value.trim();
    if (editKey !== null && entity[key] !== editKey) {
      return 'Bản ghi người dùng không hợp lệ';
    }
  }

  const accountKeys = matchingKeys(entity, 'account');
  if (accountKeys.length === 0 && !isEdit) {
    return 'Vui lòng nhập Tài khoản';
  }
  for (const key of accountKeys) {
    const value = entity[key];
    if (typeof value !== 'string' || value.trim() === '') {
      return 'Vui lòng nhập Tài khoản';
    }
    entity[key] = value.trim();
  }

  for (const key of matchingKeys(entity, 'languagetype')) {
    const value = entity[key];
    if (typeof value === 'string' && value.trim() === '') {
      delete entity[key];
      continue;
    }
    if (typeof value === 'boolean') {
      entity[key] = value ? 'true' : 'false';
      continue;
    }
    const normalized =
      typeof value === 'string' ? value.trim().toLowerCase() : '';
    if (!['true', 'false', 'en'].includes(normalized)) {
      return 'Ngôn ngữ không hợp lệ';
    }
    entity[key] = normalized;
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
      return 'Trường Thứ tự phải là số nguyên';
    }
    entity[key] = px;
  }

  for (const key of matchingKeys(entity, 'zt')) {
    const value = entity[key];
    if (typeof value === 'string' && value.trim() === '') {
      delete entity[key];
      continue;
    }
    if (!isFlagValue(value)) return 'Trạng thái Hiệu lực không hợp lệ';
    if (typeof value === 'string') entity[key] = value.trim();
  }

  // logOnEntity ưu tiên userLogOnEntity như API (ExtraToken ??).
  let effectiveLogOn: Record<string, unknown> | null = null;
  for (const name of ['logonentity', 'userlogonentity'] as const) {
    for (const key of matchingKeys(payload, name)) {
      const value = payload[key];
      if (!isPlainRecord(value)) {
        return 'Vui lòng nhập mật khẩu ban đầu';
      }
      for (const inner of Object.keys(value)) {
        if (LOGON_STRIP.has(inner.toLowerCase())) delete value[inner];
      }
      for (const pwdKey of matchingKeys(value, 'userpassword')) {
        if (typeof value[pwdKey] !== 'string') {
          return 'Vui lòng nhập mật khẩu ban đầu';
        }
      }
      if (effectiveLogOn === null) effectiveLogOn = value;
    }
  }
  if (!isEdit) {
    const pwdKeys = effectiveLogOn
      ? matchingKeys(effectiveLogOn, 'userpassword')
      : [];
    const hasPassword = pwdKeys.some(
      (k) =>
        typeof effectiveLogOn?.[k] === 'string' &&
        (effectiveLogOn[k] as string).trim() !== '',
    );
    if (!hasPassword) return 'Vui lòng nhập mật khẩu ban đầu';
  }

  return null;
}

/** A347/A338/A353: khóa + list csv tường minh ('' = xóa hết).
 * Vai trò khóa keyValue/id như API Key(); nhân viên/nhà thuốc
 * khóa userId như API P(r,"userId"). */
export function validateUserRelationSubmit(
  payload: Record<string, unknown>,
  listField: 'roleList' | 'staffIds' | 'yfbmCode',
  label: string,
): string | null {
  if (listField === 'roleList') {
    const keyResult = editKeyOf(payload);
    if ('error' in keyResult || keyResult.key === null) {
      return 'Vui lòng chọn người dùng';
    }
  } else {
    const userId = payload.userId;
    if (typeof userId !== 'string' || userId.trim() === '') {
      return 'Vui lòng chọn người dùng';
    }
    payload.userId = userId.trim();
  }
  const keys = matchingKeys(payload, listField.toLowerCase());
  if (keys.length === 0) {
    return `Vui lòng chọn ${label}`;
  }
  for (const key of keys) {
    const normalized = normalizeCodeList(payload[key]);
    if (normalized === null) return `Danh sách ${label} không hợp lệ`;
    payload[key] = normalized;
  }
  return null;
}
