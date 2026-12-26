/**
 * dot-2433 review vòng 32 (RehabChargeClassification phân loại phí
 * phục hồi, A169 Form PARTIAL + A172 SubmitForm):
 * RehabChargeClassification/Form.cshtml gốc bắt buộc Tổ chức
 * (OrganizeId select cây con) + Tên (Name) + Mã (Code) + Mã đầu
 * chữ (py); px Thứ tự text, zt checkbox Hiệu lực mặc định tích.
 * Controller gốc SubmitForm chỉ ép zt "true"->1 còn lại 0 lặng lẽ;
 * HOSP.API RehabChargeClassification_SubmitForm lấy khóa
 * Key(r,"sfflId","keyValue"), Ent overlay entity cũ khi sửa,
 * ApplyFlag zt, ForceIdentity(entity, Org(r)) — OrganizeId do
 * envelope phiên ép nên client không khai được (sanitize bỏ),
 * nhưng không Require Name/Code/py, repo chỉ chặn trùng Code
 * (mã null/rỗng không khớp equality). UI Next required đủ 3
 * trường nhưng gọi thẳng /api/base bỏ qua UI tạo được kf_sffl
 * mồ côi (tên/mã/py null), sửa explicit rỗng xóa tên/mã cũ, zt
 * lạ thành 0 lặng lẽ (tắt hiệu lực mà người gọi không biết).
 * BFF ép đúng form gốc phía server (tiền lệ dot-2427/28/29):
 * tạo mới 3 trường bắt buộc, sửa vắng mặt giữ overlay cũ,
 * explicit rỗng/lệch dạng bị chặn; px nếu có số nguyên int32;
 * zt nếu có 1/0/true/false/on/off/bool (rỗng = vắng mặt).
 * Khóa sửa nhận cả sfflId lẫn keyValue như Key gốc (UI gửi
 * keyValue + entity.sfflId), lệch dạng bị chặn. Khóa entity
 * khác hoa/thường vẫn nhận như Ent/Newtonsoft, chuỗi trim tại
 * chỗ. Hàm sửa payload đã sanitize và trả lỗi tiếng Việt hoặc
 * null khi hợp lệ.
 *
 * dot-2486 review vòng 63 slice 1 (A169/A170/A171/A172): khóa
 * quét cả khóa khác hoa/thường như ExtraToken của Key/P gốc
 * (SFFLID trước đây BFF tưởng tạo mới, API lại sửa overlay),
 * hai khóa sfflId/keyValue lệch nhau = mơ hồ chặn (API ưu tiên
 * sfflId lặng lẽ đè bản ghi khác), khóa number/bool/mảng chặn
 * (P biến thành chuỗi sửa bản ghi không tồn tại), entity.sfflId
 * nếu có phải khớp khóa sửa và cấm khi tạo mới (tiền lệ
 * dot-2481/2485; repo sửa ghi đè sfflId = khóa, tạo mới
 * Create(true, Guid) cấp PK mới). CreateTime/LastModifyTime là
 * audit server-owned bị cắt khỏi entity: Modify() chỉ đóng dấu
 * LastModifyTime, CreateTime tường minh khi sửa viết lại được
 * thời gian tạo (FIX-2B chỉ giữ cũ khi default), lệch dạng còn
 * làm Ent binding fail. GetFormJson thiếu/lệch khóa chặn 400
 * thay vì null giả; GetList keyword/keyWord/key (Keyword gốc)
 * nếu có phải chuỗi, lệch dạng thành chuỗi tìm kiếm rác.
 *
 * dot-2579 review94 slice1 (A428 Index): list validator cũ chỉ
 * kiểm keyword là chuỗi — alias keyword/key lệch nhau Keyword(r)
 * backend ưu tiên lặng lẽ, keyword >200, page/rows rác (UI gửi
 * page/rows, normalizePageParams ép thầm), pagination lồng và
 * field lạ lên upstream; GetFormJson giữ nguyên field lạ. Nay
 * fail-closed như Pharmacy dot-2503/TCM dot-2502: keyword alias
 * nhất quán chuỗi <=200, page nguyên 1..1.000.000/rows 1..500,
 * pagination lồng chặn, chỉ giữ tham số gốc (+ orgScope BFF cấp),
 * khóa form chuẩn hóa sfflId+keyValue. Submit: alias trùng khác
 * hoa/thường lệch giá trị (Name/name, px/PX, zt/ZT) Ent overlay
 * last-wins mơ hồ — chặn như TCM dot-2502.
 */
// dot-2748 review136 X-22: Code/py mã rác fail-closed
// isBadKeyText (tier1 py khai 'text' nên lọt); tên khoảng
// trắng và px/zt rỗng giữ nguyên.
import { isBadKeyText } from './alias-guard';

const TEXT_FIELDS = [
  { name: 'name', label: 'Tên', key: false },
  { name: 'code', label: 'Mã', key: true },
  { name: 'py', label: 'Mã đầu chữ', key: true },
] as const;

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

/** Khóa sfflId/keyValue mọi case: null = vắng (tạo mới), undefined = lệch. */
function editKeyOf(
  payload: Record<string, unknown>,
): string | null | undefined {
  let found: string | null = null;
  for (const keyName of ['sfflid', 'keyvalue'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (value === undefined) continue;
      if (typeof value === 'string' && value.trim() === '') continue;
      if (typeof value !== 'string') return undefined;
      const trimmed = value.trim();
      payload[key] = trimmed;
      if (found !== null && found !== trimmed) return undefined;
      found = trimmed;
    }
  }
  return found;
}

/** Chỉ giữ tham số gốc (+ orgScope do BFF cấp), bỏ field lạ. */
function keepOnly(
  payload: Record<string, unknown>,
  kept: Record<string, unknown>,
): void {
  for (const key of Object.keys(payload)) {
    if (key !== 'orgScope') delete payload[key];
  }
  Object.assign(payload, kept);
}

export function validateRehabChargeClassificationRead(
  payload: Record<string, unknown>,
): string | null {
  const key = editKeyOf(payload);
  if (key === null || key === undefined) {
    return 'Bản ghi phân loại phí phục hồi không hợp lệ';
  }
  keepOnly(payload, { sfflId: key, keyValue: key });
  return null;
}

export function validateRehabChargeClassificationList(
  payload: Record<string, unknown>,
): string | null {
  if (matchingKeys(payload, 'pagination').length > 0) {
    return 'Tham số phân trang không hợp lệ';
  }
  const kept: Record<string, unknown> = {};
  let keyword: string | null = null;
  for (const keyName of ['keyword', 'key'] as const) {
    for (const key of matchingKeys(payload, keyName)) {
      const value = payload[key];
      if (value === undefined || value === null) continue;
      if (typeof value !== 'string' || value.trim().length > 200) {
        return 'Từ khóa tìm kiếm không hợp lệ';
      }
      const text = value.trim();
      if (!text) continue;
      if (keyword !== null && keyword !== text) {
        return 'Từ khóa tìm kiếm không hợp lệ';
      }
      keyword = text;
    }
  }
  if (keyword) kept.keyword = keyword;
  for (const [name, max] of [
    ['page', 1_000_000],
    ['rows', 500],
  ] as const) {
    let parsed: number | null = null;
    for (const key of matchingKeys(payload, name)) {
      const value = payload[key];
      if (value === undefined || value === null) continue;
      if (typeof value === 'string' && value.trim() === '') continue;
      const n =
        typeof value === 'number'
          ? value
          : typeof value === 'string' && /^\d+$/.test(value.trim())
            ? Number(value.trim())
            : Number.NaN;
      if (
        !Number.isInteger(n) ||
        n < 1 ||
        n > max ||
        (parsed !== null && parsed !== n)
      ) {
        return 'Tham số phân trang không hợp lệ';
      }
      parsed = n;
    }
    if (parsed !== null) kept[name] = parsed;
  }
  keepOnly(payload, kept);
  return null;
}

export function validateRehabChargeClassificationSubmit(
  payload: Record<string, unknown>,
): string | null {
  const editKey = editKeyOf(payload);
  if (editKey === undefined) {
    return 'Bản ghi phân loại phí phục hồi không hợp lệ';
  }
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Tên';
  }

  for (const key of matchingKeys(entity, 'sfflid')) {
    const value = entity[key];
    if (
      typeof value !== 'string' ||
      value.trim() === '' ||
      !isEdit ||
      value.trim() !== editKey
    ) {
      return 'Bản ghi phân loại phí phục hồi không hợp lệ';
    }
    entity[key] = value.trim();
  }

  // Audit date do server đóng dấu (Create/Modify), client không khai.
  for (const field of ['createtime', 'lastmodifytime'] as const) {
    for (const key of matchingKeys(entity, field)) {
      delete entity[key];
    }
  }

  for (const field of TEXT_FIELDS) {
    const keys = matchingKeys(entity, field.name);
    if (keys.length === 0) {
      if (!isEdit) return `Vui lòng nhập ${field.label}`;
      continue;
    }
    let seen: string | null = null;
    for (const key of keys) {
      const value = entity[key];
      if (typeof value !== 'string' || value.trim() === '') {
        return `Vui lòng nhập ${field.label}`;
      }
      if (field.key && isBadKeyText(value.trim())) {
        return `Trường ${field.label} không hợp lệ`;
      }
      if (seen !== null && seen !== value.trim()) {
        return `Trường ${field.label} không hợp lệ`;
      }
      seen = value.trim();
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
      return 'Trường Thứ tự phải là số nguyên';
    }
    if (seenPx !== null && seenPx !== px) {
      return 'Trường Thứ tự phải là số nguyên';
    }
    seenPx = px;
    entity[key] = px;
  }

  let seenZt: string | null = null;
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
    const normalized =
      value === true ||
      value === 1 ||
      (typeof value === 'string' &&
        ['1', 'true', 'on'].includes(value.trim().toLowerCase()))
        ? '1'
        : '0';
    if (seenZt !== null && seenZt !== normalized) {
      return 'Trạng thái Hiệu lực không hợp lệ';
    }
    seenZt = normalized;
    if (typeof value === 'string') entity[key] = value.trim();
  }

  return null;
}
