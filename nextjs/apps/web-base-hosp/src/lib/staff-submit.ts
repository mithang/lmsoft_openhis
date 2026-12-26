/**
 * dot-2444 review vòng 43 (Staff batch 81, A205–A222/A440–A442):
 * Views/Staff/Form.cshtml gốc bắt buộc Tổ chức OrganizeId (HOSP.API
 * ép org phiên qua ForceIdentity, UI Next không gửi field này) +
 * Họ tên* Name + Mã nhân viên* gh + Loại giấy tờ* zjlx (wizard gốc
 * chặn zjlx != 1, EnumZjlx chỉ Sfz=1 CMND/CCCD) + Mã đầu chữ* py;
 * Gender select required true/false (Nam/Nữ); tùy chọn
 * DepartmentCode/zc/kflb/zjh/HeadIcon/MobilePhone/Birthday/WeChat/
 * Email/gjybdm/MsEmail/yszydm/Description, mbqx EnumTcfw 1–4
 * (Cá nhân/Khoa/Khu bệnh/Toàn viện), px, checkbox zt Hiệu lực +
 * asLoginUser (chỉ tạo mới, sửa ẩn), bước 2 dutyList csv vị trí.
 * Details.cshtml cùng form + audit (không submit riêng).
 * HOSP.API Staff_SubmitForm chỉ kiểm Name + OrganizeId (ép phiên),
 * ApplyFlag zt, PBool asLoginUser, PListOrClear dutyList — gọi
 * thẳng /api/base tạo nhân viên thiếu gh/py/zjlx/Gender (null vào
 * Sys_Staff, gh rỗng còn chặn tạo login user lặng lẽ), zjlx/mbqx/
 * Gender lạ lưu nguyên, sửa explicit rỗng xóa gh/py/zjlx cũ, cờ
 * zt lạ thành "0" (tắt Hiệu lực), asLoginUser lệch dạng thành
 * false, dutyList object/mảng rác thành mã vị trí rác. UI Next
 * required đủ nhưng gọi thẳng bỏ qua UI được. BFF ép server (tiền
 * lệ dot-2427..2443): tạo mới ép required, sửa vắng mặt giữ
 * overlay (dutyList vắng mặt giữ gán cũ như UI chưa tải cây vị
 * trí), explicit rỗng/lệch dạng 400; tùy chọn chuỗi (rỗng = xóa
 * chủ đích), Birthday rỗng bỏ như vắng mặt, px int32, zt/asLoginUser
 * 1/0/true/false/on/off/bool. Email/MsEmail gốc không validate
 * (checkEamil bị comment trong Form) nên không ép định dạng ở BFF.
 * Quan hệ A218–A220 (Duties/WardInfo/ConsultInfo): modal gốc luôn
 * gửi keyValue + dutyList/wardList/zsCode csv ('' = xóa hết liên
 * kết) nhưng API vắng mặt dutyList = no-op thành công giả,
 * wardList/zsCode vắng mặt = xóa hết lặng lẽ — ép tường minh cả
 * hai, csv chuẩn hóa trim/bỏ rỗng/trùng như service gốc lọc
 * Distinct. Khóa sửa chuỗi không trắng (entity.Id phải khớp khóa
 * sửa như UI gửi), khóa entity khác hoa/thường như Ent, trim tại
 * chỗ. Upload ảnh/chữ ký FileUpLoad mở dot-2794 (validator
 * validateStaffPictureUpload cuối file).
 */
import { isBadKeyText } from './alias-guard';
import { validateStaffPictureFile } from './staff-picture-upload';

// dot-2800 review144 X-22: py mã đầu chữ tra cứu key-check
// isBadKeyText như các họ dot-2728..2754 (trước text thường +
// strict 'text' nên py rác qua cả hai lớp); họ tên có khoảng
// trắng giữ nguyên, required rỗng giữ thông điệp cũ.
const TEXT_REQUIRED = [
  { name: 'gh', label: 'Mã nhân viên', key: true }, // dot-2847
  { name: 'name', label: 'Họ tên', key: false },
  { name: 'py', label: 'Mã đầu chữ', key: true },
] as const;

// dot-2806 review145 X-22/X-23: zjh/yszydm mã định danh/chứng
// chỉ key-check isBadKeyText như strict 'fk' (trước text thường
// cả hai lớp); rỗng = xóa chủ đích, họ tên khoảng trắng giữ.
const TEXT_OPTIONAL = [
  { name: 'departmentcode', label: 'Khoa', key: true }, // dot-2847
  { name: 'zc', label: 'Chức danh', key: true }, // dot-2824 dict-code
  { name: 'kflb', label: 'Loại phục hồi chức năng', key: true }, // dot-2824 dict-code
  { name: 'zjh', label: 'Số giấy tờ', key: true },
  { name: 'headicon', label: 'Ảnh đại diện', key: false },
  { name: 'mobilephone', label: 'Điện thoại', key: false },
  { name: 'wechat', label: 'WeChat', key: false },
  { name: 'email', label: 'Email', key: false },
  { name: 'gjybdm', label: 'Mã bác sĩ quốc gia', key: true }, // dot-2847
  { name: 'msemail', label: 'BIEmail', key: false },
  { name: 'yszydm', label: 'Mã chứng chỉ hành nghề bác sĩ', key: true },
  { name: 'description', label: 'Ghi chú', key: false },
] as const;

const FLAG_VALUES = new Set(['1', '0', 'true', 'false', 'on', 'off']);
const MBQX_VALUES = new Set(['1', '2', '3', '4']);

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
      return { error: 'Bản ghi nhân viên không hợp lệ' };
    }
    payload[keyName] = value.trim();
    editKey = value.trim();
  }
  return { key: editKey };
}

export function validateStaffSubmit(
  payload: Record<string, unknown>,
): string | null {
  const keyResult = editKeyOf(payload);
  if ('error' in keyResult) return keyResult.error;
  const editKey = keyResult.key;
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Họ tên';
  }

  for (const key of matchingKeys(entity, 'id')) {
    const value = entity[key];
    if (typeof value !== 'string' || value.trim() === '') {
      return 'Bản ghi nhân viên không hợp lệ';
    }
    entity[key] = value.trim();
    if (editKey !== null && entity[key] !== editKey) {
      return 'Bản ghi nhân viên không hợp lệ';
    }
  }

  for (const field of TEXT_REQUIRED) {
    const keys = matchingKeys(entity, field.name);
    if (keys.length === 0) {
      if (!isEdit) return `Vui lòng nhập ${field.label}`;
      continue;
    }
    for (const key of keys) {
      const value = entity[key];
      if (typeof value !== 'string' || value.trim() === '') {
        return `Vui lòng nhập ${field.label}`;
      }
      if (field.key && isBadKeyText(value.trim())) {
        return `Trường ${field.label} không hợp lệ`;
      }
      entity[key] = value.trim();
    }
  }

  const zjlxKeys = matchingKeys(entity, 'zjlx');
  if (zjlxKeys.length === 0 && !isEdit) {
    return 'Vui lòng chọn loại giấy tờ';
  }
  for (const key of zjlxKeys) {
    const value = entity[key];
    const valid =
      value === 1 || (typeof value === 'string' && value.trim() === '1');
    if (!valid) return 'Vui lòng chọn loại giấy tờ';
    if (typeof value === 'string') entity[key] = '1';
  }

  const genderKeys = matchingKeys(entity, 'gender');
  if (genderKeys.length === 0 && !isEdit) {
    return 'Vui lòng chọn Giới tính';
  }
  for (const key of genderKeys) {
    const value = entity[key];
    const valid =
      typeof value === 'boolean' ||
      (typeof value === 'string' &&
        ['true', 'false'].includes(value.trim().toLowerCase()));
    if (!valid) return 'Vui lòng chọn Giới tính';
    if (typeof value === 'string') entity[key] = value.trim().toLowerCase();
  }

  for (const field of TEXT_OPTIONAL) {
    for (const key of matchingKeys(entity, field.name)) {
      const value = entity[key];
      if (typeof value !== 'string') {
        return `Trường ${field.label} không hợp lệ`;
      }
      if (field.key && value.trim() !== '' && isBadKeyText(value.trim())) {
        return `Trường ${field.label} không hợp lệ`;
      }
      entity[key] = value.trim();
    }
  }

  for (const key of matchingKeys(entity, 'mbqx')) {
    const value = entity[key];
    if (typeof value === 'string' && value.trim() === '') {
      entity[key] = '';
      continue;
    }
    const normalized =
      typeof value === 'number' && Number.isInteger(value)
        ? String(value)
        : typeof value === 'string'
          ? value.trim()
          : '';
    if (!MBQX_VALUES.has(normalized)) return 'Quyền mẫu không hợp lệ';
    entity[key] = normalized;
  }

  for (const key of matchingKeys(entity, 'birthday')) {
    const value = entity[key];
    if (typeof value === 'string' && value.trim() === '') {
      delete entity[key];
      continue;
    }
    const match =
      typeof value === 'string'
        ? /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:Z|([+-])(\d{2}):?(\d{2}))?)?$/.exec(
            value.trim(),
          )
        : null;
    if (!match) return 'Trường Ngày sinh không hợp lệ';
    const [, y, m, d, hh, mm, ss, , oh, om] = match;
    // dot-2683 review125 X-22: giờ/phút/giây/offset không thật
    // (99:99, +99:99) trước đây qua regex, Ent DateTime bind
    // lỗi 500/ép lặng — fail-closed như ngày không thật.
    // Offset .NET tối đa ±14:00.
    if (
      (hh !== undefined && Number(hh) > 23) ||
      (mm !== undefined && Number(mm) > 59) ||
      (ss !== undefined && Number(ss) > 59) ||
      (oh !== undefined &&
        (Number(oh) > 14 ||
          Number(om) > 59 ||
          (Number(oh) === 14 && Number(om) !== 0)))
    ) {
      return 'Trường Ngày sinh không hợp lệ';
    }
    const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    if (
      date.getUTCFullYear() !== Number(y) ||
      date.getUTCMonth() !== Number(m) - 1 ||
      date.getUTCDate() !== Number(d)
    ) {
      return 'Trường Ngày sinh không hợp lệ';
    }
    entity[key] = (value as string).trim();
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

  for (const key of matchingKeys(payload, 'asloginuser')) {
    const value = payload[key];
    if (!isFlagValue(value)) {
      return 'Tùy chọn Làm người dùng đăng nhập không hợp lệ';
    }
    if (typeof value === 'string') payload[key] = value.trim();
  }

  for (const key of matchingKeys(payload, 'dutylist')) {
    const normalized = normalizeCodeList(payload[key]);
    if (normalized === null) return 'Danh sách vị trí nhân viên không hợp lệ';
    payload[key] = normalized;
  }

  return null;
}

/** A218–A220: keyValue + list csv tường minh ('' = xóa hết). */
export function validateStaffRelationSubmit(
  payload: Record<string, unknown>,
  listField: 'dutyList' | 'wardList' | 'zsCode',
  label: string,
): string | null {
  const keyResult = editKeyOf(payload);
  if ('error' in keyResult || keyResult.key === null) {
    return 'Vui lòng chọn nhân viên';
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

/**
 * dot-2490 (review 64 slice 2, A211 GetFormPicture + A222
 * checkEamil): Form.cshtml gốc sửa nhân viên gọi
 * GetFormPicture(keyValue, orgId=data.OrganizeId) hiện ảnh
 * "Xem trước chữ ký:"; checkEamil(MsEmail) đoạn gọi client đã
 * comment, regex chạy trên giá trị nguyên văn, rỗng/null -> 0.
 * HOSP.API Staff_GetFormPicture dùng Key(r) (keyValue hoặc id) +
 * Org(r) envelope phiên, bỏ qua orgId client khai: thiếu
 * keyValue -> {image:null} như không có chữ ký giả, orgId cơ sở
 * khác lặng lẽ đọc cơ sở phiên. Staff_CheckEamil
 * P(r,"MsEmail","email") trim + fallback email: MsEmail rỗng kèm
 * email hợp lệ, hay MsEmail đệm trắng, đều thành valid 1 lệch
 * gốc 0. Ép fail-closed phía BFF, chỉ giữ tham số gốc, lỗi
 * không echo khóa/email: A211 bắt keyValue không trắng (id/
 * trùng case mâu thuẫn chặn), orgId nếu khai phải khớp cơ sở
 * phiên rồi bỏ khỏi payload (envelope là nguồn org duy nhất);
 * A222 chỉ MsEmail nguyên văn (alias email/đệm trắng/trùng case
 * mâu thuẫn chặn), vắng mặt/rỗng giữ hợp đồng valid 0. Upload
 * ảnh/chữ ký A208 vẫn BLOCKED, không mở tại đây.
 * dot-2521 (review74 A211 wiring UI): orgId gốc là
 * data.OrganizeId của nhân viên, có thể là cơ sở con của cơ sở
 * phiên (lưới gốc lọc đúng OrganizeId DDL đã chọn) — chặn cứng
 * orgId khác phiên khiến ảnh nhân viên cơ sở con không đọc
 * được. Nay orgId cơ sở khác chỉ qua khi kèm marker
 * scopeOrganizeId khớp đúng orgId: marker giữ lại cho dispatch
 * validate thuộc cây con của cơ sở phiên rồi mới đổi envelope
 * (ORG_SCOPE_READ_ACTIONS, tiền lệ Staff_GetGridJson dot-2412),
 * orgId vẫn bỏ khỏi upstream. Scope thiếu/lệch orgId, orgId
 * rỗng, trùng case mâu thuẫn đều chặn — không scope lặng,
 * không đọc lặng cơ sở phiên.
 */
function agreeingStringParam(
  payload: Record<string, unknown>,
  lowerName: string,
): { value: string | null } | { error: true } {
  let value: string | null = null;
  for (const key of matchingKeys(payload, lowerName)) {
    const raw = payload[key];
    if (typeof raw !== 'string') return { error: true };
    if (value !== null && value !== raw) return { error: true };
    value = raw;
  }
  return { value };
}

export function validateStaffCheckRead(
  action: 'Staff_GetFormPicture' | 'Staff_CheckEamil',
  payload: Record<string, unknown>,
  sessionOrganizeId: string,
): string | null {
  if (action === 'Staff_GetFormPicture') {
    if (matchingKeys(payload, 'id').length > 0) {
      return 'Vui lòng chọn nhân viên';
    }
    const keyValue = agreeingStringParam(payload, 'keyvalue');
    // dot-2599 (review100 A211): khóa/cơ sở là định danh khớp
    // nguyên văn ở API (StaffId/OrganizeId equality) — khoảng
    // trắng/điều khiển bên trong không bao giờ khớp mà trước
    // đây qua thành image:null giả như chưa có chữ ký; trần
    // 200 như khóa quan hệ ủy quyền dot-2518.
    // eslint-disable-next-line no-control-regex
    const badId = (v: string) => v.length > 200 || /[\s\u0000-\u001f\u007f]/.test(v);
    if (
      'error' in keyValue ||
      !keyValue.value?.trim() ||
      badId(keyValue.value.trim())
    ) {
      return 'Vui lòng chọn nhân viên';
    }
    const orgId = agreeingStringParam(payload, 'orgid');
    const scope = agreeingStringParam(payload, 'scopeorganizeid');
    if ('error' in orgId || 'error' in scope) {
      return 'Ảnh chữ ký chỉ đọc được trong cơ sở của phiên đăng nhập';
    }
    const org = orgId.value?.trim() ?? null;
    const scopeOrg = scope.value?.trim() ?? null;
    if (
      (orgId.value !== null && !org) ||
      (scope.value !== null && !scopeOrg) ||
      (org !== null && badId(org)) ||
      (scopeOrg !== null && badId(scopeOrg)) ||
      // Marker scope phải khớp orgId gốc: scope thiếu orgId hay
      // lệch orgId là đổi cơ sở lặng, chặn.
      (scopeOrg !== null && scopeOrg !== org) ||
      // orgId cơ sở khác phiên chỉ qua kèm scope khớp để
      // dispatch kiểm cây con; thiếu scope chặn như dot-2490.
      (org !== null && org !== sessionOrganizeId && scopeOrg !== org)
    ) {
      return 'Ảnh chữ ký chỉ đọc được trong cơ sở của phiên đăng nhập';
    }
    for (const key of Object.keys(payload)) delete payload[key];
    payload.keyValue = keyValue.value.trim();
    if (scopeOrg !== null && scopeOrg !== sessionOrganizeId) {
      payload.scopeOrganizeId = scopeOrg;
    }
    return null;
  }

  if (matchingKeys(payload, 'email').length > 0) {
    return 'BIEmail không hợp lệ';
  }
  const msEmail = agreeingStringParam(payload, 'msemail');
  if ('error' in msEmail) return 'BIEmail không hợp lệ';
  if (
    msEmail.value !== null &&
    msEmail.value.trim() !== '' &&
    msEmail.value !== msEmail.value.trim()
  ) {
    return 'BIEmail không hợp lệ';
  }
  for (const key of Object.keys(payload)) delete payload[key];
  if (msEmail.value !== null && msEmail.value.trim() !== '') {
    payload.MsEmail = msEmail.value;
  }
  return null;
}

/**
 * dot-2794 (review143 A211/A208): validator strict upload ảnh
 * chữ ký Staff_FileUpLoad — gốc POST multipart (staffId, orgId)
 * + file, server chỉ kiểm đuôi .jpg/.png + <=10kb rồi tin
 * ContentType và ghi wwwroot/PictureUploadFile (path traversal
 * qua tên file). Next/BFF nhận base64 có trần thay multipart:
 * đúng tập khóa {staffId, orgId?, scopeOrganizeId?, fileName,
 * contentType, contentBase64} (trùng case phải khớp, field lạ/
 * entity/audit chặn), staffId/orgId định danh sạch như
 * GetFormPicture, orgId cơ sở khác phiên chỉ qua scope khớp để
 * dispatch kiểm cây con (ORG_SCOPE_WRITE_ACTIONS), fileName
 * basename thuần không đường dẫn (<=100 ký tự), base64
 * canonical không đệm trắng và byte giải mã qua đúng
 * validateStaffPictureFile dot-2779/2786 (đuôi/MIME khớp,
 * 1..10240 byte, cấu trúc PNG/JPEG thật). Payload viết lại
 * chuẩn {staffId,fileName,contentType,contentBase64} +
 * scopeOrganizeId khi cơ sở con; backend validate lại toàn bộ
 * (không tin BFF) trước SubmitFor.
 */
const STAFF_PICTURE_UPLOAD_KEYS = new Set([
  'staffid',
  'orgid',
  'scopeorganizeid',
  'filename',
  'contenttype',
  'contentbase64',
]);
const STAFF_PICTURE_BASE64_RE =
  /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=|[A-Za-z0-9+/]{4})$/;

export function validateStaffPictureUpload(
  payload: Record<string, unknown>,
  sessionOrganizeId: string,
): string | null {
  for (const key of Object.keys(payload)) {
    if (!STAFF_PICTURE_UPLOAD_KEYS.has(key.toLowerCase())) {
      return 'Tham số tải ảnh chữ ký không hợp lệ';
    }
  }
  // eslint-disable-next-line no-control-regex
  const badId = (v: string) => v.length > 200 || /[\s\u0000-\u001f\u007f]/.test(v);
  const staffId = agreeingStringParam(payload, 'staffid');
  if ('error' in staffId || !staffId.value?.trim() || badId(staffId.value.trim())) {
    return 'Vui lòng chọn nhân viên';
  }
  const orgId = agreeingStringParam(payload, 'orgid');
  const scope = agreeingStringParam(payload, 'scopeorganizeid');
  if ('error' in orgId || 'error' in scope) {
    return 'Ảnh chữ ký chỉ lưu được trong cơ sở của phiên đăng nhập';
  }
  const org = orgId.value?.trim() ?? null;
  const scopeOrg = scope.value?.trim() ?? null;
  if (
    (orgId.value !== null && !org) ||
    (scope.value !== null && !scopeOrg) ||
    (org !== null && badId(org)) ||
    (scopeOrg !== null && badId(scopeOrg)) ||
    (scopeOrg !== null && scopeOrg !== org) ||
    (org !== null && org !== sessionOrganizeId && scopeOrg !== org)
  ) {
    return 'Ảnh chữ ký chỉ lưu được trong cơ sở của phiên đăng nhập';
  }
  const fileName = agreeingStringParam(payload, 'filename');
  const contentType = agreeingStringParam(payload, 'contenttype');
  const contentBase64 = agreeingStringParam(payload, 'contentbase64');
  if ('error' in fileName || 'error' in contentType || 'error' in contentBase64) {
    return 'Tham số tải ảnh chữ ký không hợp lệ';
  }
  const name = fileName.value ?? '';
  if (
    !name ||
    name !== name.trim() ||
    name.length > 100 ||
    /[/\\]/.test(name) ||
    // eslint-disable-next-line no-control-regex
    /[\u0000-\u001f\u007f]/.test(name)
  ) {
    return 'Tên tệp ảnh chữ ký không hợp lệ';
  }
  const base64 = contentBase64.value ?? '';
  if (!base64 || !STAFF_PICTURE_BASE64_RE.test(base64)) {
    return 'Dữ liệu ảnh chữ ký không hợp lệ, vui lòng chọn lại';
  }
  const bytes = new Uint8Array(Buffer.from(base64, 'base64'));
  // Base64 canonical nhưng đệm bit thừa vẫn giải mã được: mã
  // hóa lại phải khớp nguyên văn mới là output Convert gốc.
  if (Buffer.from(bytes).toString('base64') !== base64) {
    return 'Dữ liệu ảnh chữ ký không hợp lệ, vui lòng chọn lại';
  }
  const checked = validateStaffPictureFile({
    name,
    type: (contentType.value ?? '').trim().toLowerCase(),
    size: bytes.length,
    bytes,
  });
  if (!checked.ok) return checked.error;
  for (const key of Object.keys(payload)) delete payload[key];
  payload.staffId = staffId.value.trim();
  payload.fileName = name;
  payload.contentType = checked.mime;
  payload.contentBase64 = base64;
  if (scopeOrg !== null && scopeOrg !== sessionOrganizeId) {
    payload.scopeOrganizeId = scopeOrg;
  }
  return null;
}
