/**
 * dot-2461 review vòng 55 slice 1/3 (SysWardBed A328 Form/A332
 * Index, Views/SysWardBed gốc): Form Tổ chức* (OrganizeId select
 * cây tổ chức), Mã khu bệnh* (bqCode select
 * SysWardBed/GetWardBindSelect theo tổ chức), Phòng bệnh*
 * (bfCode select SysWardRoom/GetWardRoomValidSelect theo khu),
 * Mã* (cwCode, focus tạo mới tự sinh qua
 * HOME/GetNewFieldUniqueValue — nhóm blocked, chưa mở nên nhập
 * tay như hiện tại), Tên* (cwmc), Loại giường bệnh* (cwlx
 * EnumWardBedType 1 Nam/2 Nữ/3 Hỗn hợp), Cấp giường bệnh*
 * (cwdj dict BedGrade), Hiệu lực zt checkbox mặc định tích;
 * khối jcbz Cờ thêm giường + 4 phí cwf/djyyjsf/bszlf/yymjkqjhf
 * nằm trong comment Razor @*...*@ của form gốc (không render,
 * không bắt buộc gốc; dot-2506 đã bỏ khỏi UI Next, validator chỉ
 * kiểm dạng khi có mặt, rỗng = vắng mặt để không chặn đường
 * gốc). Index tìm Mã/Tên, Tạo mới/Sửa (không Xóa), cột Mã/Tên/
 * Khu bệnh (bqmc)/Phòng bệnh (bfNo)/Loại giường bệnh/Hiệu lực/
 * audit. Controller gốc chỉ ép jcbz/zt "true"->"1" còn lại "0"
 * lặng lẽ, không kiểm required. HOSP.API SysWardBed_SubmitForm
 * (BaseController.Settlement.cs) KeyInt(cwId,keyValue) + Ent
 * overlay entity cũ khi sửa + ApplyFlag jcbz (mặc định "0")/zt
 * + ForceIdentity (OrganizeId từ envelope phiên; sanitize BFF
 * bỏ OrganizeId client khai nên select Tổ chức gốc được thay
 * bằng org phiên — residual đã ghi), KHÔNG Require trường nào;
 * SysWardBedRepo chỉ chặn trùng cwCode trong cùng OrganizeId
 * (null/rỗng không khớp equality nên lọt), tạo mới Insert
 * thẳng (bqCode/bfCode/cwCode/cwmc/cwlx/cwdj null lọt xt_cw,
 * giường mất khu/phòng/mã/tên/loại/cấp tra cứu), sửa Update
 * toàn entity (explicit rỗng xóa khu/phòng/mã/tên/loại/cấp cũ,
 * cwlx ngoài 1/2/3, phí/jcbz/px/zt/sfzy lệch dạng lọt
 * Ent/ApplyFlag thành "0"/null lặng lẽ, cwId<=0 rơi nhánh tạo
 * mới của repo nhưng ApplyFlag/ForceIdentity coi là sửa). UI
 * Next required đủ trường nhưng gọi thẳng bỏ qua UI được.
 * BFF ép đúng form gốc phía server (tiền lệ dot-2427..2460):
 * tạo mới Mã khu bệnh + Phòng bệnh + Mã + Tên + Loại giường
 * bệnh (1/2/3) + Cấp giường bệnh bắt buộc, sửa vắng mặt giữ
 * overlay cũ, explicit rỗng/lệch dạng 400; 4 phí nếu có phải
 * số hữu hạn (entity string nên chuẩn hóa chuỗi, rỗng = vắng
 * mặt); jcbz/zt nếu có 1/0/true/false/on/off/bool (rỗng =
 * vắng mặt); sfzy nếu có bool/1/0/true/false; px nếu có số
 * nguyên int32 (rỗng = vắng mặt). Khóa sửa cwId/keyValue
 * (KeyInt ưu tiên cwId, ExtraToken không phân biệt hoa/thường
 * nên quét cả khóa khác case; hai khóa lệch nhau = mơ hồ,
 * chặn), phải số nguyên dương int32 (chuỗi số hoặc số JSON như
 * PInt gốc), entity.cwId nếu có phải khớp khóa sửa và không
 * được có khi tạo mới (UI sửa gửi cwId = editingId qua entity
 * form). Khóa entity khác hoa/thường vẫn nhận như Ent/
 * Newtonsoft, chuỗi trim tại chỗ.
 * dot-2506 review vòng 69 slice 3 (A328): audit/identity client
 * khai còn lọt — sanitize chỉ cắt OrganizeId/CreatorCode/
 * LastModifierCode, CreateTime/LastModifyTime trong entity vẫn
 * lên upstream (tạo mới LastModifyTime giả lọt Insert vì
 * EntityBase.Create() chỉ đóng CreatorCode/CreateTime/zt="1",
 * sửa repo khôi phục CreatorCode/CreateTime + Modify() đóng
 * LastModifierCode/LastModifyTime nhưng không nên tin client);
 * field lạ (VO bqmc/bfNo, AllowEdit...) Ent bỏ qua lặng lẽ;
 * alias entity trùng khác hoa/thường lệch giá trị Ent overlay/
 * Newtonsoft last-wins mơ hồ, entity/Entity trùng cấp cao nhất
 * backend bind case-insensitive cũng mơ hồ; nhãn lỗi Mã/Tên
 * giường bệnh lệch Form gốc Mã/Tên. Nay cắt audit + OrganizeId
 * mọi hoa/thường, alias nhất quán gộp khóa chuẩn (lệch = 400),
 * field ngoài whitelist entity gốc = 400, nhãn lỗi đúng gốc.
 * Hàm sửa payload đã sanitize và trả lỗi tiếng Việt hoặc null
 * khi hợp lệ.
 */
import { isBadKeyText } from './alias-guard';

const REQUIRED_FIELDS = [
  { name: 'bqcode', canonical: 'bqCode', label: 'Mã khu bệnh', key: true }, // dot-2861 mã FK/duy nhất
  { name: 'bfcode', canonical: 'bfCode', label: 'Phòng bệnh', key: true }, // dot-2861 mã FK/duy nhất
  { name: 'cwcode', canonical: 'cwCode', label: 'Mã', key: true }, // dot-2861 mã FK/duy nhất
  { name: 'cwmc', canonical: 'cwmc', label: 'Tên', key: false },
  { name: 'cwdj', canonical: 'cwdj', label: 'Cấp giường bệnh', key: true }, // dot-2824 dict BedGrade
] as const;

const FEE_FIELDS = [
  { name: 'cwf', label: 'Phí giường bệnh' },
  { name: 'djyyjsf', label: 'Phụ thu bệnh viện theo hạng' },
  { name: 'bszlf', label: 'Phí điều trị phòng bệnh' },
  { name: 'yymjkqjhf', label: 'Phí lọc không khí tiệt khuẩn y tế' },
] as const;

const FLAG_FIELDS = [
  { name: 'jcbz', label: 'Cờ thêm giường' },
  { name: 'zt', label: 'Hiệu lực' },
] as const;

const FLAG_VALUES = new Set(['1', '0', 'true', 'false', 'on', 'off']);
const BED_TYPES = new Set(['1', '2', '3']);

const CUT_FIELDS = new Set([
  'organizeid',
  'toporganizeid',
  'creatorcode',
  'createtime',
  'lastmodifiercode',
  'lastmodifytime',
]);

const ALLOWED_FIELDS = new Set([
  'cwid',
  'cwcode',
  'cwmc',
  'bqcode',
  'bfcode',
  'cwlx',
  'cwdj',
  'jcbz',
  'cwf',
  'djyyjsf',
  'bszlf',
  'yymjkqjhf',
  'zt',
  'sfzy',
  'px',
]);

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function matchingKeys(
  record: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(record).filter((k) => k.toLowerCase() === lowerName);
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

/**
 * Gộp alias trùng khác hoa/thường của một field về khóa chuẩn:
 * giá trị đã chuẩn hóa phải nhất quán, lệch = mơ hồ (Ent/
 * Newtonsoft last-wins) trả false. absent = mọi alias vắng/
 * rỗng-chuỗi (phí/cờ/px) nên không đặt khóa chuẩn.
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

/**
 * dot-2683 review125 X-22: decimal .NET tối đa 29 chữ số ý
 * nghĩa (tiền lệ project-submit isDecimalText); chuỗi dài hơn
 * qua Number() mất chính xác/String() ra '1e+30', số JSON dạng
 * mũ (1e21/1e-7) cũng vậy — fail-closed như tier1.
 */
function isDecimalText29(text: string): boolean {
  if (/[eE]/.test(text)) return false;
  const digits = text
    .replace(/^[+-]/, '')
    .replace('.', '')
    .replace(/^0+/, '');
  return digits.length <= 29;
}

/** dot-2688 review126: dạng decimal chuẩn giữ nguyên chữ số
 * (bỏ +/0 đầu/0 cuối phần lẻ, -0 -> 0) — comparable/output
 * không qua Number() nên không làm tròn double/không dạng mũ. */
function canonicalDecimalText(text: string): string {
  const neg = text.startsWith('-');
  const body = text.replace(/^[+-]/, '');
  const dot = body.indexOf('.');
  const intPart = (dot === -1 ? body : body.slice(0, dot)).replace(/^0+/, '');
  const fracPart = (dot === -1 ? '' : body.slice(dot + 1)).replace(/0+$/, '');
  const int = intPart === '' ? '0' : intPart;
  if (int === '0' && fracPart === '') return '0';
  return `${neg ? '-' : ''}${int}${fracPart ? `.${fracPart}` : ''}`;
}

export function validateSysWardBedSubmit(
  payload: Record<string, unknown>,
): string | null {
  let editKey: number | null = null;
  for (const keyName of ['cwid', 'keyvalue'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') continue;
      const parsed = positiveInt(value);
      if (parsed === null) {
        return 'Bản ghi giường bệnh không hợp lệ';
      }
      if (typeof value === 'string') payload[key] = value.trim();
      if (editKey !== null && editKey !== parsed) {
        return 'Bản ghi giường bệnh không hợp lệ';
      }
      editKey = parsed;
    }
  }
  const isEdit = editKey !== null;

  // entity/Entity trùng cấp cao nhất: backend bind property
  // case-insensitive last-wins mơ hồ — chỉ nhận đúng một khóa,
  // chuẩn hóa về 'entity'.
  const entityKeys = matchingKeys(payload, 'entity');
  if (entityKeys.length > 1) {
    return 'Bản ghi giường bệnh không hợp lệ';
  }
  const entity =
    entityKeys.length === 1 ? payload[entityKeys[0]] : undefined;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Mã khu bệnh';
  }
  if (entityKeys[0] !== 'entity') {
    delete payload[entityKeys[0]];
    payload.entity = entity;
  }

  for (const key of Object.keys(entity)) {
    const lower = key.toLowerCase();
    if (CUT_FIELDS.has(lower)) {
      delete entity[key];
    } else if (!ALLOWED_FIELDS.has(lower)) {
      return 'Trường dữ liệu giường bệnh không hợp lệ';
    }
  }

  const cwIdKeys = matchingKeys(entity, 'cwid');
  if (
    !mergeAliases(entity, 'cwid', 'cwId', (value) => {
      const parsed = positiveInt(value);
      return parsed === null
        ? null
        : { comparable: String(parsed), output: parsed };
    })
  ) {
    return 'Bản ghi giường bệnh không hợp lệ';
  }
  if (cwIdKeys.length > 0 && (!isEdit || entity.cwId !== editKey)) {
    return 'Bản ghi giường bệnh không hợp lệ';
  }

  for (const field of REQUIRED_FIELDS) {
    const present = matchingKeys(entity, field.name).length > 0;
    if (!present) {
      if (!isEdit) return `Vui lòng nhập ${field.label}`;
      continue;
    }
    if (
      !mergeAliases(entity, field.name, field.canonical, (value) =>
        typeof value === 'string' &&
          value.trim() !== '' &&
          !(field.key && isBadKeyText(value.trim()))
          ? { comparable: value.trim(), output: value.trim() }
          : null,
      )
    ) {
      return `Vui lòng nhập ${field.label}`;
    }
  }

  const bedTypePresent = matchingKeys(entity, 'cwlx').length > 0;
  if (!bedTypePresent && !isEdit) {
    return 'Vui lòng chọn Loại giường bệnh';
  }
  if (
    !mergeAliases(entity, 'cwlx', 'cwlx', (value) =>
      typeof value === 'string' && BED_TYPES.has(value.trim())
        ? { comparable: value.trim(), output: value.trim() }
        : null,
    )
  ) {
    return 'Vui lòng chọn Loại giường bệnh';
  }

  for (const field of FEE_FIELDS) {
    if (
      !mergeAliases(entity, field.name, field.name, (value) => {
        if (typeof value === 'string' && value.trim() === '') {
          return 'absent';
        }
        const text =
          typeof value === 'number'
            ? String(value)
            : typeof value === 'string'
              ? value.trim()
              : '';
        const fee =
          typeof value === 'number'
            ? value
            : /^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(text)
              ? Number(text)
              : Number.NaN;
        // dot-2683 review125 X-22: tràn 29 chữ số decimal .NET /
        // số dạng mũ thành '1e+30' — fail-closed như strict.
        const canonical = canonicalDecimalText(text);
        return Number.isFinite(fee) && isDecimalText29(text)
          ? { comparable: canonical, output: canonical }
          : null;
      })
    ) {
      return `Trường ${field.label} phải là số`;
    }
  }

  for (const field of FLAG_FIELDS) {
    if (
      !mergeAliases(entity, field.name, field.name, (value) => {
        if (typeof value === 'string' && value.trim() === '') {
          return 'absent';
        }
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
      return `Trạng thái ${field.label} không hợp lệ`;
    }
  }

  if (
    !mergeAliases(entity, 'sfzy', 'sfzy', (value) => {
      if (typeof value === 'string' && value.trim() === '') {
        return 'absent';
      }
      const valid =
        typeof value === 'boolean' ||
        value === 1 ||
        value === 0 ||
        (typeof value === 'string' &&
          ['true', 'false', '1', '0'].includes(value.trim().toLowerCase()));
      if (!valid) return null;
      const on =
        value === true ||
        value === 1 ||
        (typeof value === 'string' &&
          ['true', '1'].includes(value.trim().toLowerCase()));
      return {
        comparable: on ? '1' : '0',
        output: typeof value === 'string' ? value.trim() : value,
      };
    })
  ) {
    return 'Trạng thái chiếm giường không hợp lệ';
  }

  if (
    !mergeAliases(entity, 'px', 'px', (value) => {
      if (typeof value === 'string' && value.trim() === '') {
        return 'absent';
      }
      const px =
        typeof value === 'number'
          ? value
          : typeof value === 'string' && /^-?\d+$/.test(value.trim())
            ? Number(value.trim())
            : Number.NaN;
      return Number.isInteger(px) && px >= -2147483648 && px <= 2147483647
        ? { comparable: String(px), output: px }
        : null;
    })
  ) {
    return 'Trường Thứ tự phải là số nguyên';
  }

  return null;
}
