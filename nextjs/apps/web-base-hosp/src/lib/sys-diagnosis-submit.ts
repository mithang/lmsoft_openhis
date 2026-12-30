/**
 * dot-2466 review vòng 56 slice 3 (SysDiagnosis Surgery A246 +
 * SurgeryFrom A247, cùng họ Index/Form A455/A456):
 * SurgeryFrom.cshtml gốc bắt buộc Mã bản quốc gia lâm sàng
 * (ssm) + Tên phẫu thuật bản quốc gia lâm sàng (ssmc) + Cấp
 * phẫu thuật (ssjb select 1/2/3) + Loại phẫu thuật (sslx
 * DropDownList EnumSSLX 0 Loại chẩn đoán/1 Loại điều trị/
 * 2 Loại thủ thuật/3 Phẫu thuật) + Mã đầu chữ (pym); Mã/Tên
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
 * dot-2509 (review vòng 70 slice 3, A246/A247): đọc Surgery
 * thêm validator riêng (sys-surgery-read.ts); submit Surgery
 * khóa keyValue/id mọi hoa/thường phải nguyên dương nhất quán
 * (<=0 lệch nhánh tạo/sửa, lệch alias KeyInt ưu tiên lặng lẽ),
 * entity.id phải khớp khóa sửa và không có khi tạo mới,
 * entity/Entity trùng cấp cao nhất + alias entity lệch giá trị
 * Ent/Newtonsoft last-wins mơ hồ đều chặn, alias nhất quán gộp
 * khóa chuẩn; audit/identity client khai (CreateTime/
 * LastModifyTime/OrganizeId/CreatorCode/LastModifierCode mọi
 * hoa/thường — SurgeryEntity không có prop audit, sanitize chỉ
 * cắt một phần) bị cắt, field ngoài form gốc (kể cả sslxmc
 * entity có nhưng form không post, AllowEdit...) = 400 thay vì
 * Ent bỏ qua lặng lẽ/ghi tên loại lệch sslx.
 */
// dot-2754 review137 X-22: zdCode/py/icd10/icd10fjm/
// zdCode_yb/wb + ssm/pym/ssm_yb mã rác fail-closed
// isBadKeyText (tier1 py/wb/pym khai 'text' nên lọt); tên
// khoảng trắng, optional rỗng/null xóa-chủ-đích và px/zt
// rỗng giữ nguyên.
// dot-2760 review138 X-22: residual zdlx — select từ điển
// DiagnosisType (WM/TCM) nhưng key:false/'text' cả hai lớp
// nên mã loại rác lọt; fail-closed như FK, rỗng/null
// xóa-chủ-đích giữ nguyên, không ép enum từ điển.
import { isBadKeyText } from './alias-guard';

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
  fields: readonly { name: string; label: string; key: boolean }[],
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
      if (field.key && isBadKeyText(value.trim())) {
        return `Trường ${field.label} không hợp lệ`;
      }
      entity[key] = value.trim();
    }
  }
  return null;
}

function optionalText(
  entity: Record<string, unknown>,
  fields: readonly { name: string; label: string; key: boolean }[],
): string | null {
  for (const field of fields) {
    for (const key of matchingKeys(entity, field.name)) {
      const value = entity[key];
      if (value === null || value === undefined) continue;
      if (typeof value !== 'string') {
        return `Trường ${field.label} không hợp lệ`;
      }
      if (
        field.key &&
        value.trim() !== '' &&
        isBadKeyText(value.trim())
      ) {
        return `Trường ${field.label} không hợp lệ`;
      }
      entity[key] = value.trim();
    }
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


/** Số nguyên dương int32 từ chuỗi số/số JSON như PInt gốc, else null. */
function positiveInt(value: unknown): number | null {
  const n =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && /^[+-]?\d+$/.test(value.trim())
        ? Number(value.trim())
        : Number.NaN;
  return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : null;
}

const SURGERY_CUT_FIELDS = new Set([
  'organizeid',
  'toporganizeid',
  'creatorcode',
  'createtime',
  'lastmodifiercode',
  'lastmodifytime',
]);

const SURGERY_ALLOWED_FIELDS = new Set([
  'id',
  'ssm',
  'ssmc',
  'ssm_yb',
  'ssmc_yb',
  'ssjb',
  'sslx',
  'pym',
  'zt',
]);

/**
 * Gộp alias trùng khác hoa/thường của một field về khóa chuẩn:
 * giá trị đã chuẩn hóa phải nhất quán, lệch = mơ hồ (Ent/
 * Newtonsoft last-wins) trả false. absent = mọi alias vắng/
 * rỗng-chuỗi (zt) nên không đặt khóa chuẩn.
 */
function mergeAliases(
  entity: Record<string, unknown>,
  lowerName: string,
  canonical: string,
  normalize: (
    value: unknown,
  ) => { comparable: string; output: unknown } | 'absent' | null,
): boolean {
  const keys = matchingKeys(entity, lowerName);
  if (keys.length === 0) return true;
  let merged: { comparable: string; output: unknown } | null = null;
  for (const key of keys) {
    const normalized = normalize(entity[key]);
    if (normalized === null) return false;
    if (normalized === 'absent') continue;
    if (merged !== null && merged.comparable !== normalized.comparable) {
      return false;
    }
    if (merged === null) merged = normalized;
  }
  for (const key of keys) delete entity[key];
  if (merged !== null) entity[canonical] = merged.output;
  return true;
}

export function validateSysSurgerySubmit(
  payload: Record<string, unknown>,
): string | null {
  let editKey: number | null = null;
  for (const keyName of ['keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') continue;
      const parsed = positiveInt(value);
      if (parsed === null) return 'Bản ghi phẫu thuật không hợp lệ';
      if (typeof value === 'string') payload[key] = value.trim();
      if (editKey !== null && editKey !== parsed) {
        return 'Bản ghi phẫu thuật không hợp lệ';
      }
      editKey = parsed;
    }
  }
  const isEdit = editKey !== null;

  const entityKeys = matchingKeys(payload, 'entity');
  if (entityKeys.length > 1) return 'Bản ghi phẫu thuật không hợp lệ';
  const entity =
    entityKeys.length === 1 ? payload[entityKeys[0]] : undefined;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Mã bản quốc gia lâm sàng';
  }
  if (entityKeys[0] !== 'entity') {
    delete payload[entityKeys[0]];
    payload.entity = entity;
  }

  for (const key of Object.keys(entity)) {
    const lower = key.toLowerCase();
    if (SURGERY_CUT_FIELDS.has(lower)) {
      delete entity[key];
    } else if (!SURGERY_ALLOWED_FIELDS.has(lower)) {
      return 'Trường dữ liệu phẫu thuật không hợp lệ';
    }
  }

  const idKeys = matchingKeys(entity, 'id');
  if (
    !mergeAliases(entity, 'id', 'id', (value) => {
      const parsed = positiveInt(value);
      return parsed === null
        ? null
        : { comparable: String(parsed), output: parsed };
    })
  ) {
    return 'Bản ghi phẫu thuật không hợp lệ';
  }
  if (idKeys.length > 0 && (!isEdit || entity.id !== editKey)) {
    return 'Bản ghi phẫu thuật không hợp lệ';
  }

  for (const field of [
    { name: 'ssm', label: 'Mã bản quốc gia lâm sàng', key: true },
    {
      name: 'ssmc',
      label: 'Tên phẫu thuật bản quốc gia lâm sàng',
      key: false,
    },
    { name: 'pym', label: 'Mã đầu chữ', key: true },
  ] as const) {
    const present = matchingKeys(entity, field.name).length > 0;
    if (!present) {
      if (!isEdit) return `Vui lòng nhập ${field.label}`;
      continue;
    }
    if (
      field.key &&
      matchingKeys(entity, field.name).some(
        (k) =>
          typeof entity[k] === 'string' &&
          (entity[k] as string).trim() !== '' &&
          isBadKeyText((entity[k] as string).trim()),
      )
    ) {
      return `Trường ${field.label} không hợp lệ`;
    }
    if (
      !mergeAliases(entity, field.name, field.name, (value) =>
        typeof value === 'string' && value.trim() !== ''
          ? { comparable: value.trim(), output: value.trim() }
          : null,
      )
    ) {
      return `Vui lòng nhập ${field.label}`;
    }
  }

  for (const field of [
    { name: 'ssjb', label: 'Cấp phẫu thuật', allowed: ['1', '2', '3'] },
    {
      name: 'sslx',
      label: 'Loại phẫu thuật',
      allowed: ['0', '1', '2', '3'],
    },
  ] as const) {
    const present = matchingKeys(entity, field.name).length > 0;
    if (!present) {
      if (!isEdit) return `Vui lòng chọn ${field.label}`;
      continue;
    }
    if (
      !mergeAliases(entity, field.name, field.name, (value) => {
        const code =
          typeof value === 'number'
            ? String(value)
            : typeof value === 'string'
              ? value.trim()
              : '';
        return (field.allowed as readonly string[]).includes(code)
          ? { comparable: code, output: code }
          : null;
      })
    ) {
      return `Vui lòng chọn ${field.label}`;
    }
  }

  for (const field of [
    { name: 'ssm_yb', label: 'Mã phẫu thuật BHYT', key: true },
    { name: 'ssmc_yb', label: 'Tên phẫu thuật BHYT', key: false },
  ] as const) {
    if (
      field.key &&
      matchingKeys(entity, field.name).some(
        (k) =>
          typeof entity[k] === 'string' &&
          (entity[k] as string).trim() !== '' &&
          isBadKeyText((entity[k] as string).trim()),
      )
    ) {
      return `Trường ${field.label} không hợp lệ`;
    }
    if (
      !mergeAliases(entity, field.name, field.name, (value) =>
        value === null
          ? { comparable: '\0null', output: null }
          : typeof value === 'string'
            ? { comparable: value.trim(), output: value.trim() }
            : null,
      )
    ) {
      return `Trường ${field.label} không hợp lệ`;
    }
  }

  if (
    !mergeAliases(entity, 'zt', 'zt', (value) => {
      if (typeof value === 'string' && value.trim() === '') return 'absent';
      const valid =
        typeof value === 'boolean' ||
        value === 1 ||
        value === 0 ||
        (typeof value === 'string' &&
          FLAG_VALUES.has(value.trim().toLowerCase()));
      if (!valid) return null;
      const on =
        value === true ||
        value === 1 ||
        (typeof value === 'string' &&
          ['1', 'true', 'on'].includes(value.trim().toLowerCase()));
      return {
        comparable: on ? '1' : '0',
        output: typeof value === 'string' ? value.trim() : value,
      };
    })
  ) {
    return 'Trạng thái Hiệu lực không hợp lệ';
  }

  return null;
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
        {
          name: 'zdmc',
          label: 'Tên chẩn đoán bản quốc gia lâm sàng',
          key: false,
        },
        {
          name: 'zdcode',
          label: 'Mã chẩn đoán bản quốc gia lâm sàng',
          key: true,
        },
        { name: 'py', label: 'Mã đầu chữ', key: true },
      ],
      isEdit,
    ) ??
    optionalText(entity, [
      { name: 'zdlx', label: 'Loại chẩn đoán', key: true },
      { name: 'icd10', label: 'ICD10', key: true },
      { name: 'icd10fjm', label: 'ICD10 Mã bổ sung', key: true },
      { name: 'zdmc_yb', label: 'Chẩn đoán bản BHYT', key: false },
      { name: 'zdcode_yb', label: 'Mã bản BHYT', key: true },
      { name: 'wb', label: 'Mã Wubi', key: true },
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
