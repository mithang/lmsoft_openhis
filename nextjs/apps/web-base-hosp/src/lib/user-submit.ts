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
 * dot-2491 (review64 slice3, A346/A351): sửa kèm mật khẩu ở
 * logOnEntity/entity/cấp cao nhất/alias trùng bị chặn 400
 * (không echo) thay vì chuyển lên upstream cho API bỏ qua —
 * không để SubmitForm thành đường vòng đặt lại mật khẩu hộ;
 * tạo mới chỉ giữ đúng logOnEntity.UserPassword hiệu lực, bỏ
 * Locked/zt/LogOnCount/... client khai trong logOnEntity và
 * alias userLogOnEntity trùng (API chỉ đọc một container).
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
import { isBadKeyText } from './alias-guard';

const FLAG_VALUES = new Set(['1', '0', 'true', 'false', 'on', 'off']);
const PASSWORD_KEYS = new Set([
  'userpassword',
  'newpwd',
  'renewpwd',
  'userpwdplaintext',
  'usersecretkey',
]);
const EDIT_PASSWORD_ERROR =
  'Sửa người dùng không đổi mật khẩu; đặt lại mật khẩu người khác không mở qua API dịch vụ';
const STRAY_PASSWORD_ERROR =
  'Mật khẩu ban đầu chỉ gửi khi tạo mới qua logOnEntity; sửa người dùng không đổi mật khẩu';

function hasSecretValue(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  return typeof value !== 'string' || value.trim() !== '';
}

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
      // dot-2700 review128: phần tử chứa phẩy vỡ thành 2 FK
      // khi join csv (tiền lệ relation strict dot-2659).
      if (typeof item === 'string') {
        if (item.includes(',')) return null;
        parts.push(item);
      }
      // dot-2688: mã số thập phân/mũ (1.5/1e21) là FK rác
      // như relation strict dot-2659; chỉ nguyên an toàn.
      // dot-2700: 0/âm cũng là FK không thể tồn tại.
      else if (
        typeof item === 'number' &&
        Number.isSafeInteger(item) &&
        item > 0
      ) {
        parts.push(String(item));
      } else return null;
    }
  } else {
    return null;
  }
  const out: string[] = [];
  const seenLower = new Set<string>();
  for (const raw of parts) {
    const code = raw.trim();
    // dot-2700 review128: mã whitespace nội bộ/zero-width/
    // control là FK không thể tồn tại (isBadKeyText dot-2659).
    if (code && isBadKeyText(code)) return null;
    // dot-2688: dedupe CI giữ đầu như core/relation dot-2675.
    if (code && !seenLower.has(code.toLowerCase())) {
      seenLower.add(code.toLowerCase());
      out.push(code);
    }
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

  // dot-2491: field mật khẩu lạc ở entity/cấp cao nhất (ngoài
  // logOnEntity hiệu lực khi tạo mới) — rỗng thì bỏ, có giá trị
  // thì chặn, không chuyển lên upstream/echo trong lỗi.
  for (const record of [entity, payload]) {
    for (const key of Object.keys(record)) {
      if (!PASSWORD_KEYS.has(key.toLowerCase())) continue;
      if (hasSecretValue(record[key])) {
        return isEdit ? EDIT_PASSWORD_ERROR : STRAY_PASSWORD_ERROR;
      }
      delete record[key];
    }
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
  // dot-2491: container không hiệu lực (alias trùng) có mật khẩu
  // -> chặn, rỗng -> bỏ hẳn; container hiệu lực chỉ giữ
  // UserPassword khi tạo mới (bỏ Locked/zt/LogOnCount/UserId/
  // secret client khai), sửa kèm mật khẩu -> chặn, sửa không
  // mật khẩu -> bỏ container (service sửa không đọc logOn).
  let effectiveLogOn: Record<string, unknown> | null = null;
  let effectiveKey: string | null = null;
  for (const name of ['logonentity', 'userlogonentity'] as const) {
    for (const key of matchingKeys(payload, name)) {
      const value = payload[key];
      if (!isPlainRecord(value)) {
        return 'Vui lòng nhập mật khẩu ban đầu';
      }
      for (const pwdKey of matchingKeys(value, 'userpassword')) {
        if (typeof value[pwdKey] !== 'string') {
          return 'Vui lòng nhập mật khẩu ban đầu';
        }
      }
      if (effectiveLogOn !== null) {
        const aliasHasPassword = Object.keys(value).some(
          (inner) =>
            PASSWORD_KEYS.has(inner.toLowerCase()) &&
            hasSecretValue(value[inner]),
        );
        if (aliasHasPassword) {
          return isEdit ? EDIT_PASSWORD_ERROR : STRAY_PASSWORD_ERROR;
        }
        delete payload[key];
        continue;
      }
      effectiveLogOn = value;
      effectiveKey = key;
    }
  }
  if (effectiveLogOn !== null && effectiveKey !== null) {
    const pwdKeys = matchingKeys(effectiveLogOn, 'userpassword');
    const hasPassword = pwdKeys.some((k) =>
      hasSecretValue(effectiveLogOn?.[k]),
    );
    if (isEdit && hasPassword) return EDIT_PASSWORD_ERROR;
    if (isEdit) {
      delete payload[effectiveKey];
      effectiveLogOn = null;
    } else {
      for (const inner of Object.keys(effectiveLogOn)) {
        if (inner.toLowerCase() !== 'userpassword') {
          delete effectiveLogOn[inner];
        }
      }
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
 * khóa userId như API P(r,"userId").
 * dot-2562 review88 X-27 (tiền lệ alias dot-2472): API đọc khóa/
 * list không phân biệt hoa-thường và ExtraToken lấy khóa đầu,
 * trong khi validator cũ lấy khóa cuối (keyValue+id lệch -> ghi
 * quan hệ cho người API đọc chứ không phải người đã kiểm), bỏ qua
 * UserId khác case và alias yfbmCodes của User_SubmitUserYfbm
 * (PList yfbmCode,yfbmCodes: yfbmCode='' + yfbmCodes có giá trị
 * lọt chuẩn hóa), list trùng khác case lệch tập vẫn chuyển cả hai
 * lên upstream. Nay mọi khóa/alias API đọc được phải khớp giá trị
 * đã chuẩn hóa, rồi gộp về đúng một khóa canonical như UI gửi
 * (keyValue/userId + roleList/staffIds/yfbmCode). */
export function validateUserRelationSubmit(
  payload: Record<string, unknown>,
  listField: 'roleList' | 'staffIds' | 'yfbmCode',
  label: string,
): string | null {
  const keyNames =
    listField === 'roleList' ? ['keyvalue', 'id'] : ['userid'];
  const canonicalKey = listField === 'roleList' ? 'keyValue' : 'userId';
  let userKey: string | null = null;
  for (const keyName of keyNames) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (typeof value !== 'string' || value.trim() === '') {
        return 'Vui lòng chọn người dùng';
      }
      if (userKey !== null && userKey !== value.trim()) {
        return 'Bản ghi người dùng không hợp lệ';
      }
      userKey = value.trim();
      if (key !== canonicalKey) delete payload[key];
    }
  }
  if (userKey === null) return 'Vui lòng chọn người dùng';
  payload[canonicalKey] = userKey;

  const listNames =
    listField === 'yfbmCode'
      ? ['yfbmcode', 'yfbmcodes']
      : [listField.toLowerCase()];
  let normalizedCsv: string | null = null;
  for (const listName of listNames) {
    for (const key of matchingKeys(payload, listName)) {
      const normalized = normalizeCodeList(payload[key]);
      if (normalized === null) return `Danh sách ${label} không hợp lệ`;
      if (normalizedCsv !== null && normalizedCsv !== normalized) {
        return `Danh sách ${label} không hợp lệ`;
      }
      normalizedCsv = normalized;
      if (key !== listField) delete payload[key];
    }
  }
  if (normalizedCsv === null) {
    return `Vui lòng chọn ${label}`;
  }
  payload[listField] = normalizedCsv;
  return null;
}
