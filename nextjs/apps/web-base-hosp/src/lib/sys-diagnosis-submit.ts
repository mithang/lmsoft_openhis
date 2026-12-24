/**
 * dot-2466 review vòng 56 slice 3 (SysDiagnosis Surgery A246 +
 * SurgeryFrom A247, cùng họ Index/Form A455/A456):
 * SurgeryFrom.cshtml gốc bắt buộc Mã bản quốc gia lâm sàng
 * (ssm) + Tên phẫu thuật bản quốc gia lâm sàng (ssmc) + Cấp
 * phẫu thuật (ssjb select 1/2/3) + Loại phẫu thuật (sslx
 * DropDownList EnumSSLX 0 Loại chẩn đoán/1 Loại điều trị/
 * 2 Loại thủ thuật/3 Phẫu thuật) + Mã Pinyin (pym); Mã/Tên
 * phẫu thuật BHYT (ssm_yb/ssmc_yb) tùy chọn, zt checkbox
 * Hiệu lực mặc định tích, submitForm gốc chặn ssm/ssjb/sslx
 * rỗng. Form.cshtml chẩn đoán gốc bắt buộc Tên/Mã chẩn đoán
 * bản quốc gia lâm sàng (zdmc/zdCode) + Mã đầu chữ (py) qua
 * formValid .required; zdlx/icd10/icd10fjm/zdmc_yb/zdCode_yb/
 * wb/px tùy chọn, zt/mxb checkbox Hiệu lực/Bệnh mạn tính.
 * Controller gốc SurSubmitForm/SubmitForm không Require (chẩn
 * đoán chỉ ép OrganizeId/cơ sở y tế + zt/mxb "true"->1 còn
 * lại 0); HOSP.API SysDiagnosis_SurSubmitForm/
 * SysDiagnosis_SubmitForm KeyInt(keyValue/id), Ent overlay cũ,
 * ApplyFlag zt(/mxb), ForceIdentity — nhưng không Require
 * trường nào, repo chỉ chặn trùng ssm/zdCode (null/rỗng lọt
 * equality). UI Next required đủ nhưng gọi thẳng /api/base bỏ
 * qua UI tạo được xt_ssm/xt_zd mồ côi, sửa explicit rỗng xóa
 * tên/mã cũ, ssjb/sslx lạ ghi thẳng, zt/mxb lạ thành 0 lặng
 * lẽ. BFF ép đúng form gốc phía server (tiền lệ dot-2463
 * RehabChargeItem): tạo mới trường bắt buộc + ssjb 1..3 +
 * sslx 0..3, sửa vắng mặt giữ overlay cũ, explicit rỗng/lệch
 * dạng bị chặn; px nếu có số nguyên int32; zt/mxb nếu có
 * 1/0/true/false/on/off/bool (rỗng = vắng mặt). Trường text
 * tùy chọn nếu có phải chuỗi/null (rỗng giữ nguyên để xóa
 * BHYT/ICD như form gốc post rỗng). Khóa sửa keyValue/id
 * nguyên >0, lệch dạng bị chặn. Khóa entity khác hoa/thường
 * vẫn nhận như Ent/Newtonsoft, chuỗi trim tại chỗ, ssjb/sslx
 * số ép chuỗi như select gốc. Hàm sửa payload đã sanitize và
 * trả lỗi tiếng Việt hoặc null khi hợp lệ.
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

/** Khóa sửa nguyên >0 (KeyInt gốc); null = lỗi khóa, false = tạo mới. */
function editState(
  payload: Record<string, unknown>,
): boolean | null {
  let isEdit = false;
  for (const keyName of ['keyValue', 'id'] as const) {
    const value = payload[keyName];
    if (value === undefined) continue;
    if (typeof value === 'string' && value.trim() === '') continue;
    const n =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && /^-?\d+$/.test(value.trim())
          ? Number(value.trim())
          : Number.NaN;
    if (!Number.isInteger(n) || n < -2147483648 || n > 2147483647) {
      return null;
    }
    if (n > 0) isEdit = true;
  }
  return isEdit;
}

function requiredText(
  entity: Record<string, unknown>,
  fields: readonly { name: string; label: string }[],
  isEdit: boolean,
): string | null {
  for (const field of fields) {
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
      entity[key] = value.trim();
    }
  }
  return null;
}

function optionalText(
  entity: Record<string, unknown>,
  fields: readonly { name: string; label: string }[],
): string | null {
  for (const field of fields) {
    for (const key of matchingKeys(entity, field.name)) {
      const value = entity[key];
      if (value === null || value === undefined) continue;
      if (typeof value !== 'string') {
        return `Trường ${field.label} không hợp lệ`;
      }
      entity[key] = value.trim();
    }
  }
  return null;
}

function enumField(
  entity: Record<string, unknown>,
  name: string,
  label: string,
  allowed: readonly string[],
  isEdit: boolean,
): string | null {
  const keys = matchingKeys(entity, name);
  if (keys.length === 0) {
    return isEdit ? null : `Vui lòng chọn ${label}`;
  }
  for (const key of keys) {
    const value = entity[key];
    const code =
      typeof value === 'number'
        ? String(value)
        : typeof value === 'string'
          ? value.trim()
          : '';
    if (!allowed.includes(code)) return `Vui lòng chọn ${label}`;
    entity[key] = code;
  }
  return null;
}

function flagFields(
  entity: Record<string, unknown>,
  names: readonly string[],
): string | null {
  for (const name of names) {
    for (const key of matchingKeys(entity, name)) {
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
  }
  return null;
}

export function validateSysSurgerySubmit(
  payload: Record<string, unknown>,
): string | null {
  const isEdit = editState(payload);
  if (isEdit === null) return 'Bản ghi phẫu thuật không hợp lệ';
  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Mã bản quốc gia lâm sàng';
  }
  return (
    requiredText(
      entity,
      [
        { name: 'ssm', label: 'Mã bản quốc gia lâm sàng' },
        { name: 'ssmc', label: 'Tên phẫu thuật bản quốc gia lâm sàng' },
        { name: 'pym', label: 'Mã Pinyin' },
      ],
      isEdit,
    ) ??
    enumField(entity, 'ssjb', 'Cấp phẫu thuật', ['1', '2', '3'], isEdit) ??
    enumField(
      entity,
      'sslx',
      'Loại phẫu thuật',
      ['0', '1', '2', '3'],
      isEdit,
    ) ??
    optionalText(entity, [
      { name: 'ssm_yb', label: 'Mã phẫu thuật BHYT' },
      { name: 'ssmc_yb', label: 'Tên phẫu thuật BHYT' },
      { name: 'sslxmc', label: 'Tên loại phẫu thuật' },
    ]) ??
    flagFields(entity, ['zt'])
  );
}

export function validateSysDiagnosisSubmit(
  payload: Record<string, unknown>,
): string | null {
  const isEdit = editState(payload);
  if (isEdit === null) return 'Bản ghi chẩn đoán không hợp lệ';
  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên chẩn đoán bản quốc gia lâm sàng';
  }
  const invalid =
    requiredText(
      entity,
      [
        { name: 'zdmc', label: 'Tên chẩn đoán bản quốc gia lâm sàng' },
        { name: 'zdcode', label: 'Mã chẩn đoán bản quốc gia lâm sàng' },
        { name: 'py', label: 'Mã đầu chữ' },
      ],
      isEdit,
    ) ??
    optionalText(entity, [
      { name: 'zdlx', label: 'Loại chẩn đoán' },
      { name: 'icd10', label: 'ICD10' },
      { name: 'icd10fjm', label: 'ICD10 Mã bổ sung' },
      { name: 'zdmc_yb', label: 'Chẩn đoán bản BHYT' },
      { name: 'zdcode_yb', label: 'Mã bản BHYT' },
      { name: 'wb', label: 'Mã Wubi' },
    ]) ??
    flagFields(entity, ['zt', 'mxb']);
  if (invalid) return invalid;

  for (const key of matchingKeys(entity, 'px')) {
    const value = entity[key];
    if (typeof value === 'string' && value.trim() === '') {
      delete entity[key];
      continue;
    }
    if (value === null || value === undefined) continue;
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
  return null;
}
