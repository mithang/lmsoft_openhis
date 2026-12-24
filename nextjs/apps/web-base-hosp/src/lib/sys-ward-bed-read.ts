/**
 * dot-2506 review vòng 69 slice 3 (SysWardBed A328 Form/A332
 * Index): Index gốc tìm Mã/Tên + phân trang jqGrid, Form sửa nạp
 * GetFormJson?cwId&orgId, select Mã khu bệnh nạp
 * GetWardBindSelect?orgId. HOSP.API BaseController.Settlement.cs:
 * GetGridJson Page(r,"CreateTime desc") + IsMedicalOrganize(Org(r))
 * + GetPagintionList(Org(r), pagination, Keyword(r)) (SQL lọc
 * OrganizeId phiên, tìm bqmc/bqCode/cwmc/cwCode); GetFormJson
 * GetWardBedList(KeyInt(r,"cwId","keyValue"), Org(r))
 * .FirstOrDefault() (thiếu/<=0 khóa trả giường đầu tiên của org
 * như bản ghi thật, khóa lệch nhau PInt ưu tiên cwId lặng lẽ);
 * GetWardBindSelect SelectWardList(Org(r)) bỏ qua orgId client.
 * Keyword(r) ưu tiên lặng lẽ keyword/keyWord/key, P() ép mảng/
 * bool/số thành chuỗi tìm rác (lưới rỗng giả), Page(r) page/rows
 * rác ép thầm 1/15/clamp 500, pagination lồng đổi trang lặng lẽ,
 * field lạ (sidx/zt/orgId) lên upstream dù gốc không nhận.
 * Validator BFF fail-closed (tiền lệ dot-2502/2503): keyword
 * alias nhất quán chuỗi <=200 trim, page nguyên 1..1.000.000/
 * rows 1..500, khóa form bắt buộc nguyên dương int32 mọi alias
 * khớp nhau, select khu không nhận tham số client (org phiên),
 * chỉ giữ tham số gốc lên upstream. Lưới rỗng 0 dòng thật (org
 * không phải cơ sở y tế / không khớp keyword) qua nguyên trạng.
 * Hàm sửa payload đã sanitize, lỗi tiếng Việt không echo giá
 * trị client, hoặc null khi hợp lệ.
 */

const MAX_KEYWORD_LENGTH = 200;
const MAX_PAGE = 1_000_000;
const MAX_ROWS = 500;
const INT32_MAX = 2147483647;

function matchingKeys(
  record: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(record).filter((k) => k.toLowerCase() === lowerName);
}

/** Nguyên dương int32 từ số nguyên hoặc chuỗi chữ số; còn lại null. */
function positiveInt32(value: unknown): number | null {
  const n =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && /^\d+$/.test(value.trim())
        ? Number(value.trim())
        : Number.NaN;
  return Number.isSafeInteger(n) && n >= 1 && n <= INT32_MAX ? n : null;
}

export function validateSysWardBedRead(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  const out: Record<string, unknown> = {};
  if (action === 'SysWardBed_GetGridJson') {
    // pagination lồng là param backend Page() đọc thật: bỏ lặng lẽ
    // sẽ đổi trang/cỡ trang, chặn tường minh thay vì strip.
    if (matchingKeys(payload, 'pagination').length > 0) {
      return 'Tham số phân trang không hợp lệ';
    }
    let keyword: string | null = null;
    // 'keyword' khớp cả keyWord (không phân biệt hoa/thường như
    // Keyword(r) đọc req.keyword/keyWord + P("key")).
    for (const name of ['keyword', 'key'] as const) {
      for (const key of matchingKeys(payload, name)) {
        const raw = payload[key];
        if (typeof raw !== 'string') {
          return 'Tham số Mã/Tên không hợp lệ';
        }
        const text = raw.trim();
        if (!text) continue;
        if (text.length > MAX_KEYWORD_LENGTH) {
          return 'Tham số Mã/Tên không hợp lệ';
        }
        if (keyword !== null && keyword !== text) {
          return 'Tham số Mã/Tên không hợp lệ';
        }
        keyword = text;
      }
    }
    if (keyword) out.keyword = keyword;
    for (const [name, label, max] of [
      ['page', 'Số trang', MAX_PAGE],
      ['rows', 'Số dòng mỗi trang', MAX_ROWS],
    ] as const) {
      let parsed: number | null = null;
      for (const key of matchingKeys(payload, name)) {
        const raw = payload[key];
        if (typeof raw === 'string' && raw.trim() === '') continue;
        const n =
          typeof raw === 'number' || typeof raw === 'string'
            ? positiveInt32(raw)
            : null;
        if (n === null || n > max || (parsed !== null && parsed !== n)) {
          return `Tham số ${label} không hợp lệ`;
        }
        parsed = n;
      }
      if (parsed !== null) out[name] = parsed;
    }
  } else if (action === 'SysWardBed_GetFormJson') {
    let editKey: number | null = null;
    for (const name of ['cwid', 'keyvalue'] as const) {
      for (const key of matchingKeys(payload, name)) {
        const raw = payload[key];
        if (typeof raw === 'string' && raw.trim() === '') continue;
        const parsed = positiveInt32(raw);
        if (parsed === null || (editKey !== null && editKey !== parsed)) {
          return 'Bản ghi giường bệnh không hợp lệ';
        }
        editKey = parsed;
      }
    }
    if (editKey === null) {
      return 'Bản ghi giường bệnh không hợp lệ';
    }
    out.cwId = editKey;
  } else if (action === 'SysWardBed_GetWardBindSelect') {
    // Org(r) từ envelope phiên; orgId client khai không lên
    // upstream (gốc web truyền orgId của DDL tổ chức — Next khóa
    // org phiên, residual đã ghi).
  } else {
    return 'Thao tác không hợp lệ';
  }
  for (const key of Object.keys(payload)) delete payload[key];
  Object.assign(payload, out);
  return null;
}
