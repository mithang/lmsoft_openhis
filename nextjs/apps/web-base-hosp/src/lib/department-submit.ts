/**
 * dot-2442 review vòng 41 (Department batch 81 view thật, A380–A382
 * Index/Form/Details kế thừa có view thật + A055–A061 PASS tĩnh):
 * Views/Department/Form.cshtml gốc bắt buộc Tổ chức* (Next ép org
 * session qua ForceIdentity, UI không gửi) + Tên* Name + Mã* Code +
 * Cờ ngoại trú/nội trú* mzzybz (select 0 Chung/1 Ngoại trú/2 Nội
 * trú) + Mã đầu chữ* py; ParentId/ybksbm/px tùy chọn, checkbox
 * yjbz (kỹ thuật y tế)/zxks (khoa thực hiện)/zlks (khoa chẩn
 * trị)/zt (Hiệu lực). Details.cshtml cùng form sửa qua
 * GetFormJson/SubmitForm. HOSP.API Department_SubmitForm
 * (BaseController.Sys.cs) khóa Key(r) (keyValue/id top-level), Ent
 * overlay entity cũ khi sửa, ApplyFlag yjbz/zt/zxks/zlks, chặn
 * ParentId=keyValue khi sửa, ForceIdentity — KHÔNG Require trường
 * nào; mzzybz byte không nullable nên thiếu = 0 "Chung" lặng lẽ,
 * Name/Code/py thiếu = null vào Sys_Department (mất tra cứu khoa,
 * mã null lọt chặn trùng Code của repo), sửa explicit rỗng xóa
 * Name/Code/py cũ, mzzybz ngoài select gốc (3+) lưu nguyên, cờ lạ
 * thành "0" lặng lẽ (tắt Hiệu lực/khoa thực hiện/chẩn trị mà
 * người gọi không biết). UI Next (to-chuc/khoa-phong
 * BaseCrudClient required Name/Code/py/mzzybz) luôn gửi đủ nhưng
 * gọi thẳng /api/base bỏ qua UI được. BFF ép phía server (tiền lệ
 * dot-2427..2441): tạo mới ép required, sửa vắng mặt giữ overlay
 * cũ, explicit rỗng/lệch dạng/enum ngoài select 400; ParentId/
 * ybksbm tùy chọn phải chuỗi (rỗng = xóa chủ đích như form gốc),
 * ParentId trùng khóa sửa bị chặn như API; px nếu có số nguyên
 * int32 (rỗng = vắng mặt); cờ nếu có 1/0/true/false/on/off/bool
 * (rỗng = vắng mặt). Khóa sửa keyValue/id phải chuỗi không trắng
 * (entity.Id không phải khóa API), khóa entity khác hoa/thường
 * vẫn nhận như Ent/Newtonsoft, chuỗi trim tại chỗ, mzzybz chuẩn
 * hóa chuỗi như UI select gửi. Hàm sửa payload đã sanitize và trả
 * lỗi tiếng Việt hoặc null khi hợp lệ.
 */
import { isBadKeyText } from './alias-guard';

// dot-2800 review144 X-22: py mã đầu chữ tra cứu key-check
// isBadKeyText như các họ dot-2728..2754 (trước text thường +
// strict 'text' nên py rác qua cả hai lớp); tên có khoảng
// trắng giữ nguyên, required rỗng giữ thông điệp cũ.
const TEXT_REQUIRED = [
  { name: 'name', label: 'Tên khoa/phòng', key: false },
  { name: 'code', label: 'Mã khoa', key: true }, // dot-2847
  { name: 'py', label: 'Mã đầu chữ', key: true },
] as const;

// dot-2806 review145 X-22/X-23: ParentId FK cây key-check như
// strict 'fk' (trước chỉ chặn tự-làm-cha); rỗng = xóa chủ đích.
const TEXT_OPTIONAL = [
  { name: 'parentid', label: 'Khoa cha', key: true },
  { name: 'ybksbm', label: 'Mã khoa quốc gia', key: true }, // dot-2847
] as const;

const FLAG_FIELDS = [
  { name: 'zt', label: 'Trạng thái Hiệu lực' },
  { name: 'yjbz', label: 'Cờ kỹ thuật y tế' },
  { name: 'zxks', label: 'Khoa thực hiện' },
  { name: 'zlks', label: 'Khoa chẩn trị' },
] as const;

const FLAG_VALUES = new Set(['1', '0', 'true', 'false', 'on', 'off']);
const MZZYBZ_VALUES = new Set(['0', '1', '2']);

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function matchingKeys(
  entity: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(entity).filter((k) => k.toLowerCase() === lowerName);
}

export function validateDepartmentSubmit(
  payload: Record<string, unknown>,
): string | null {
  let editKey: string | null = null;
  for (const keyName of ['keyValue', 'id'] as const) {
    const value = payload[keyName];
    if (value === undefined) continue;
    if (typeof value === 'string' && value.trim() === '') continue;
    if (typeof value !== 'string') {
      return 'Bản ghi khoa/phòng không hợp lệ';
    }
    payload[keyName] = value.trim();
    editKey = value.trim();
  }
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên khoa/phòng';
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

  const mzzybzKeys = matchingKeys(entity, 'mzzybz');
  if (mzzybzKeys.length === 0) {
    if (!isEdit) return 'Vui lòng chọn Cờ ngoại trú/nội trú';
  }
  for (const key of mzzybzKeys) {
    const value = entity[key];
    const text =
      typeof value === 'string'
        ? value.trim()
        : typeof value === 'number' && Number.isInteger(value)
          ? String(value)
          : '';
    if (!MZZYBZ_VALUES.has(text)) {
      return 'Vui lòng chọn Cờ ngoại trú/nội trú';
    }
    entity[key] = text;
  }

  for (const field of TEXT_OPTIONAL) {
    for (const key of matchingKeys(entity, field.name)) {
      const value = entity[key];
      if (typeof value !== 'string') {
        return `Trường ${field.label} không hợp lệ`;
      }
      entity[key] = value.trim();
      if (field.key && entity[key] !== '' && isBadKeyText(entity[key] as string)) {
        return `Trường ${field.label} không hợp lệ`;
      }
      if (field.name === 'parentid' && editKey !== null && entity[key] === editKey) {
        return 'Chọn khoa cấp trên sai';
      }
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
      return 'Trường Thứ tự phải là số nguyên';
    }
    entity[key] = px;
  }

  for (const field of FLAG_FIELDS) {
    for (const key of matchingKeys(entity, field.name)) {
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
      if (!valid) return `${field.label} không hợp lệ`;
      if (typeof value === 'string') entity[key] = value.trim();
    }
  }

  return null;
}

/**
 * dot-2478 review vòng 60 (A060/A062 Department/WardInfo):
 * WardInfo.cshtml gốc luôn submit UpdateDeptWard?keyValue=Id với
 * wardList=String(getCheckedNodes()) (csv bqCode, '' = xóa hết liên
 * kết) nhưng HOSP.API Department_UpdateDeptWard lấy
 * PList(r,"wardList") — vắng mặt thành danh sách rỗng rồi
 * UpdateDepartmentWard xóa TOÀN BỘ Sys_DepartmentWardRelation của
 * khoa và trả Success; wardList object/bool/số/mảng rác bị
 * P/PList ToString thành bqCode rác chèn quan hệ ma. UI Next luôn
 * gửi đủ nhưng gọi thẳng /api/base bỏ qua UI được (Staff ward đã ép
 * dot-2444, Department ward chưa). BFF ép tường minh: keyValue/id
 * chuỗi không trắng (hai khóa lệch nhau = mơ hồ, chặn), wardList
 * bắt buộc có mặt ('' tường minh vẫn là xóa hết chủ đích như gốc),
 * csv/mảng chuỗi chuẩn hóa trim/bỏ rỗng/trùng như service gốc lọc
 * Distinct; phần tử mảng chứa dấu phẩy chặn vì chuẩn hóa csv sẽ vỡ
 * thành 2 mã lạ; khóa wardList trùng khác hoa/thường mà giá trị
 * lệch nhau cũng chặn mơ hồ. Hàm sửa payload tại chỗ, trả lỗi
 * tiếng Việt hoặc null khi hợp lệ.
 */
function normalizeWardList(value: unknown): string | null {
  const parts: string[] = [];
  if (typeof value === 'string') {
    parts.push(...value.split(','));
  } else if (Array.isArray(value)) {
    for (const item of value) {
      if (typeof item !== 'string' || item.includes(',')) return null;
      parts.push(item);
    }
  } else {
    return null;
  }
  const out: string[] = [];
  const seenLower = new Set<string>();
  for (const raw of parts) {
    const code = raw.trim();
    // dot-2700 review128: mã rác chặn ở tier1 như relation
    // strict phía trước (isBadKeyText dot-2659).
    if (code && isBadKeyText(code)) return null;
    // dot-2688: dedupe CI giữ đầu như relation dot-2675.
    if (code && !seenLower.has(code.toLowerCase())) {
      seenLower.add(code.toLowerCase());
      out.push(code);
    }
  }
  return out.join(',');
}

/**
 * dot-2511 review71 slice2 (A060/A062): khóa alias + cắt audit.
 * API Key/P/ExtraToken không phân biệt hoa thường và lấy khóa đầu
 * tiên khớp nên KeyValue/id trắng/null cạnh keyValue thật, hay
 * WardList trùng khác hoa/thường, đều mơ hồ theo thứ tự JSON;
 * field lạ/audit (OrganizeId/CreatorCode/entity/zt/keyword) trước
 * đây lên thẳng upstream dù gốc chỉ gửi keyValue + wardList.
 * Nay mọi alias khóa có mặt phải chuỗi không trắng và nhất quán,
 * wardList đúng 1 khóa, payload chỉ còn {keyValue, wardList}
 * chuẩn hóa. Đọc GetWardInfo (A058) cùng luật: gốc treeview gửi
 * departmentId=keyValue, API Key(departmentId,keyValue) thiếu
 * khoa trả [] giả như tổ chức chưa có khu — ép khoa tường minh,
 * alias nhất quán, chỉ giữ {departmentId}.
 */
function wardAliasKey(
  payload: Record<string, unknown>,
  aliases: readonly string[],
): string | null | undefined {
  let found: string | null = null;
  for (const alias of aliases) {
    for (const key of matchingKeys(payload, alias)) {
      const value = payload[key];
      if (typeof value !== 'string' || value.trim() === '') return undefined;
      const trimmed = value.trim();
      if (found !== null && found !== trimmed) return undefined;
      found = trimmed;
    }
  }
  return found;
}

function keepWardOnly(
  payload: Record<string, unknown>,
  kept: Record<string, unknown>,
): void {
  for (const key of Object.keys(payload)) delete payload[key];
  Object.assign(payload, kept);
}

export function validateDepartmentWardSubmit(
  payload: Record<string, unknown>,
): string | null {
  const editKey = wardAliasKey(payload, ['keyvalue', 'id']);
  if (editKey === null) return 'Vui lòng chọn một bản ghi';
  if (editKey === undefined) return 'Bản ghi khoa/phòng không hợp lệ';

  const keys = matchingKeys(payload, 'wardlist');
  if (keys.length === 0) return 'Vui lòng chọn khu bệnh';
  if (keys.length > 1) return 'Danh sách khu bệnh không hợp lệ';
  const wardList = normalizeWardList(payload[keys[0]]);
  if (wardList === null) return 'Danh sách khu bệnh không hợp lệ';
  keepWardOnly(payload, { keyValue: editKey, wardList });
  return null;
}

export function validateDepartmentWardRead(
  payload: Record<string, unknown>,
): string | null {
  const departmentId = wardAliasKey(payload, [
    'departmentid',
    'keyvalue',
    'id',
  ]);
  if (departmentId === null) return 'Vui lòng chọn một bản ghi';
  if (departmentId === undefined) return 'Bản ghi khoa/phòng không hợp lệ';
  keepWardOnly(payload, { departmentId });
  return null;
}
