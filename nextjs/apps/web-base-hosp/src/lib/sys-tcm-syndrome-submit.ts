/**
 * dot-2451 review vòng 51 (SysTCMSyndrome A490 Index/A491 Form
 * view thật root Views/SysTCMSyndrome + Areas/Settlement):
 * Form gốc Tổ chức* (OrganizeId select cây tổ chức), Tên*
 * (zhmc), Mã* (zhCode), Mã đầu chữ* (py, tự suy từ Tên), Mã
 * Wubi (wb), Thứ tự (px text), Trạng thái zt checkbox Hiệu lực
 * mặc định tích; Index tìm Tên/Mã/Mã đầu chữ, Tạo mới/Sửa
 * (không Xóa), sửa chặn khi AllowEdit toggle-off (OrganizeId
 * '*'/rỗng). Controller gốc chỉ ép OrganizeId là cơ sở y tế +
 * zt "true"->"1" còn lại "0" lặng lẽ, không kiểm required.
 * HOSP.API SysTCMSyndrome_SubmitForm (BaseController.Catalog.cs)
 * KeyInt(keyValue/id) + Ent overlay entity cũ khi sửa +
 * ApplyFlag zt + ForceIdentity (OrganizeId từ envelope phiên;
 * sanitize BFF bỏ OrganizeId client khai nên select Tổ chức gốc
 * được thay bằng org phiên — residual đã ghi) + IsMedical
 * Organize, KHÔNG Require trường nào; SysTCMSyndromeRepo chỉ
 * chặn trùng zhCode (null/rỗng không khớp equality nên lọt),
 * tạo mới Insert thẳng (zhmc/zhCode/py null lọt xt_zyzh, mất
 * tra cứu chứng hậu), sửa Update toàn entity (explicit rỗng
 * xóa Tên/Mã/Mã đầu chữ cũ, wb/px/zt lệch dạng lọt Ent/
 * ApplyFlag thành "0" lặng lẽ, keyValue<=0 rơi nhánh tạo mới
 * của repo nhưng ApplyFlag/ForceIdentity coi là sửa). UI Next
 * required Tên/Mã/Mã đầu chữ nhưng gọi thẳng bỏ qua UI được.
 * BFF ép đúng form gốc phía server (tiền lệ dot-2427..2450):
 * tạo mới Tên + Mã + Mã đầu chữ bắt buộc, sửa vắng mặt giữ
 * overlay cũ, explicit rỗng/lệch dạng 400; wb nếu có phải
 * chuỗi (rỗng = xóa chủ đích như form gốc); px nếu có số
 * nguyên int32 (rỗng = vắng mặt); zt nếu có
 * 1/0/true/false/on/off/bool (rỗng = vắng mặt). Khóa sửa
 * keyValue/id (KeyInt ưu tiên keyValue, ExtraToken không phân
 * biệt hoa/thường nên quét cả khóa khác case; hai khóa lệch
 * nhau = mơ hồ, chặn), phải số nguyên dương int32 (chuỗi số
 * hoặc số JSON như PInt gốc), entity.zhId nếu có phải khớp
 * khóa sửa và không được có khi tạo mới (UI sửa gửi zhId =
 * editingId). Khóa entity khác hoa/thường vẫn nhận như Ent/
 * Newtonsoft, chuỗi trim tại chỗ. Hàm sửa payload đã sanitize
 * và trả lỗi tiếng Việt hoặc null khi hợp lệ.
 * dot-2502 (review 68 slice 2): audit client khai còn lọt —
 * sanitize chỉ cắt CreatorCode/LastModifierCode/OrganizeId,
 * CreateTime/LastModifyTime trong entity vẫn lên upstream
 * (tạo mới LastModifyTime giả lọt Insert vì EntityBase.
 * Create() chỉ đóng CreateTime/zt, sửa Modify() đóng
 * LastModifyTime nhưng không nên tin client); alias entity
 * trùng khác hoa/thường lệch giá trị Ent overlay/Newtonsoft
 * last-wins mơ hồ, entity/Entity trùng cấp cao nhất backend
 * bind case-insensitive cũng mơ hồ; field lạ (AllowEdit...)
 * Ent bỏ qua lặng lẽ như đã ghi. Nay cắt audit + OrganizeId
 * mọi hoa/thường, alias nhất quán gộp khóa chuẩn (lệch =
 * 400), field ngoài whitelist entity gốc = 400.
 */
// dot-2748 review136 X-22: zhCode/py/wb mã rác fail-closed
// isBadKeyText (tier1 py/wb khai 'text' nên lọt); tên khoảng
// trắng, wb rỗng xóa-chủ-đích và px/zt rỗng giữ nguyên.
import { isBadKeyText } from './alias-guard';

const REQUIRED_FIELDS = [
  { name: 'zhmc', label: 'Tên', key: false },
  { name: 'zhcode', label: 'Mã', key: true },
  { name: 'py', label: 'Mã đầu chữ', key: true },
] as const;

const FLAG_VALUES = new Set(['1', '0', 'true', 'false', 'on', 'off']);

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

const CUT_FIELDS = new Set([
  'organizeid',
  'creatorcode',
  'createtime',
  'lastmodifiercode',
  'lastmodifytime',
]);

const ALLOWED_FIELDS = new Set([
  'zhid',
  'zhmc',
  'zhcode',
  'py',
  'wb',
  'px',
  'zt',
]);

/**
 * Gộp alias trùng khác hoa/thường của một field về khóa chuẩn:
 * giá trị đã chuẩn hóa phải nhất quán, lệch = mơ hồ (Ent/
 * Newtonsoft last-wins) trả false. absent = mọi alias vắng/
 * rỗng-chuỗi (px/zt) nên không đặt khóa chuẩn.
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

export function validateSysTCMSyndromeSubmit(
  payload: Record<string, unknown>,
): string | null {
  let editKey: number | null = null;
  for (const keyName of ['keyvalue', 'id'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim() === '') continue;
      const parsed = positiveInt(value);
      if (parsed === null) {
        return 'Bản ghi chứng hậu Đông y không hợp lệ';
      }
      if (typeof value === 'string') payload[key] = value.trim();
      if (editKey !== null && editKey !== parsed) {
        return 'Bản ghi chứng hậu Đông y không hợp lệ';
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
    return 'Bản ghi chứng hậu Đông y không hợp lệ';
  }
  const entity =
    entityKeys.length === 1 ? payload[entityKeys[0]] : undefined;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên';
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
      return 'Trường dữ liệu chứng hậu Đông y không hợp lệ';
    }
  }

  const zhIdKeys = matchingKeys(entity, 'zhid');
  if (
    !mergeAliases(entity, 'zhid', 'zhId', (value) => {
      const parsed = positiveInt(value);
      return parsed === null
        ? null
        : { comparable: String(parsed), output: parsed };
    })
  ) {
    return 'Bản ghi chứng hậu Đông y không hợp lệ';
  }
  if (zhIdKeys.length > 0 && (!isEdit || entity.zhId !== editKey)) {
    return 'Bản ghi chứng hậu Đông y không hợp lệ';
  }

  for (const field of REQUIRED_FIELDS) {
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
    const canonical = field.name === 'zhcode' ? 'zhCode' : field.name;
    if (
      !mergeAliases(entity, field.name, canonical, (value) =>
        typeof value === 'string' && value.trim() !== ''
          ? { comparable: value.trim(), output: value.trim() }
          : null,
      )
    ) {
      return `Vui lòng nhập ${field.label}`;
    }
  }

  if (
    !mergeAliases(entity, 'wb', 'wb', (value) =>
      typeof value === 'string' &&
      !(value.trim() !== '' && isBadKeyText(value.trim()))
        ? { comparable: value.trim(), output: value.trim() }
        : null,
    )
  ) {
    return 'Trường Mã Wubi không hợp lệ';
  }

  if (
    !mergeAliases(entity, 'px', 'px', (value) => {
      if (typeof value === 'string' && value.trim() === '') return 'absent';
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
