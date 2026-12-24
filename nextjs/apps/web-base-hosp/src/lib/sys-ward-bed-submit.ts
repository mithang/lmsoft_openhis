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
 * không bắt buộc gốc; UI Next dot-2420 đang hiện + required —
 * residual riêng, validator chỉ kiểm dạng khi có mặt, rỗng =
 * vắng mặt để không chặn đường gốc). Index tìm Mã/Tên, Tạo
 * mới/Sửa (không Xóa), cột Mã/Tên/Khu bệnh (bqmc)/Phòng bệnh
 * (bfNo)/Loại giường bệnh/Hiệu lực/audit. Controller gốc chỉ
 * ép jcbz/zt "true"->"1" còn lại "0" lặng lẽ, không kiểm
 * required. HOSP.API SysWardBed_SubmitForm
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
 * Newtonsoft, chuỗi trim tại chỗ. Hàm sửa payload đã sanitize
 * và trả lỗi tiếng Việt hoặc null khi hợp lệ.
 */
const REQUIRED_FIELDS = [
  { name: 'bqcode', label: 'Mã khu bệnh' },
  { name: 'bfcode', label: 'Phòng bệnh' },
  { name: 'cwcode', label: 'Mã giường bệnh' },
  { name: 'cwmc', label: 'Tên giường bệnh' },
  { name: 'cwdj', label: 'Cấp giường bệnh' },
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

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng nhập Mã khu bệnh';
  }

  for (const key of matchingKeys(entity, 'cwid')) {
    const parsed = positiveInt(entity[key]);
    if (parsed === null || !isEdit || parsed !== editKey) {
      return 'Bản ghi giường bệnh không hợp lệ';
    }
    entity[key] = parsed;
  }

  for (const field of REQUIRED_FIELDS) {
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

  const bedTypeKeys = matchingKeys(entity, 'cwlx');
  if (bedTypeKeys.length === 0) {
    if (!isEdit) return 'Vui lòng chọn Loại giường bệnh';
  }
  for (const key of bedTypeKeys) {
    const value = entity[key];
    if (typeof value !== 'string' || !BED_TYPES.has(value.trim())) {
      return 'Vui lòng chọn Loại giường bệnh';
    }
    entity[key] = value.trim();
  }

  for (const field of FEE_FIELDS) {
    for (const key of matchingKeys(entity, field.name)) {
      const value = entity[key];
      if (typeof value === 'string' && value.trim() === '') {
        delete entity[key];
        continue;
      }
      const fee =
        typeof value === 'number'
          ? value
          : typeof value === 'string' &&
              /^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(value.trim())
            ? Number(value.trim())
            : Number.NaN;
      if (!Number.isFinite(fee)) {
        return `Trường ${field.label} phải là số`;
      }
      entity[key] = String(fee);
    }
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
      if (!valid) return `Trạng thái ${field.label} không hợp lệ`;
      if (typeof value === 'string') entity[key] = value.trim();
    }
  }

  for (const key of matchingKeys(entity, 'sfzy')) {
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
        ['true', 'false', '1', '0'].includes(value.trim().toLowerCase()));
    if (!valid) return 'Trạng thái chiếm giường không hợp lệ';
    if (typeof value === 'string') entity[key] = value.trim();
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

  return null;
}
