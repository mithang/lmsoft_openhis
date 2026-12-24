/**
 * dot-2456 review vòng 53 (GzybBaseInfo A073 Index/A074
 * MedicalInsuranceCatalogue + submit tìm kiếm liên quan; KHÔNG
 * đụng BHYT external/SyncYbyp/upload/SaveCodeConstrast — ghi đối
 * chiếu mã vẫn chặn ở allowlist + HOSP.API Blocked).
 * Đối chiếu Views/GzybBaseInfo gốc (select #XZNR đúng 13 mã tải
 * xuống 1301..1315, thiếu 1304/1312/1316-1319 là tab tra cứu qua
 * dịch vụ BHYT cục bộ; #BBH Số phiên bản, #mlmc Thuốc/Tên hạng
 * mục, lưới rowNum 15) + GzybBaseInfoController (GetVer switch
 * mã->bảng rồi Header ?? "0", CatalogueData(pagination,tbname,key)
 * sidx VER desc, GetGzybItemCode_MaxLsh không tham số) +
 * HOSP.API BaseController.Settlement (cùng switch; CatalogueData
 * P(r,"tbname"), P(r,"key","keyword"), Page rows clamp 500) +
 * GzybBaseInfoDmnService (Header whitelist bảng, ngoài whitelist
 * null -> bbh "0" giả; Get_G_yb_mluCommon_Info switch mã, mã lạ
 * sqlstr='' -> catch -> null -> Paged rows[]/records 0 giả).
 * Trước đây BFF không validate đọc Gzyb: gọi thẳng /api/base với
 * tbname thiếu/'0'/1304/tên bảng thô nhận bbh "0"/lưới rỗng như
 * thật, key dài tùy ý (sanitize chỉ chặn 200k) và page/rows rác
 * bị dispatch ép thầm về 1/20. Validator ép fail-closed phía
 * server: tbname bắt buộc đúng 13 mã gốc (trim + khóa khác
 * hoa/thường như P/ExtraToken gốc, hai khóa lệch nhau = mơ hồ
 * chặn), key/keyword nếu có phải chuỗi <=200 ký tự (ô #mlmc gốc
 * tìm mã/tên, trim như P gốc; key rỗng giữ nguyên = xem tất cả
 * như gốc), page nguyên >=1, rows nguyên 1..500 (clamp Page gốc,
 * UI gửi 15); chỉ giữ đúng tham số gốc lên upstream, field lạ
 * bỏ (tiền lệ User_SubmitPersonalPassword dot-2396). MaxLsh gốc
 * không tham số nên bỏ mọi field client khai. Hàm sửa payload
 * đã sanitize, trả lỗi tiếng Việt hoặc null khi hợp lệ; lỗi
 * không echo giá trị client gửi.
 */
export const GZYB_CATALOGUE_CODES = [
  '1301',
  '1302',
  '1303',
  '1305',
  '1306',
  '1307',
  '1308',
  '1309',
  '1310',
  '1311',
  '1313',
  '1314',
  '1315',
] as const;

const CODE_SET = new Set<string>(GZYB_CATALOGUE_CODES);
const MAX_KEY_LENGTH = 200;
const MAX_PAGE = 1_000_000;
const MAX_ROWS = 500; // Page() HOSP.API clamp rows tối đa 500

function matchingKeys(
  record: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(record).filter((k) => k.toLowerCase() === lowerName);
}

/** Giá trị duy nhất theo tên không phân biệt hoa/thường; lệch = mơ hồ. */
function uniqueValue(
  payload: Record<string, unknown>,
  lowerNames: string[],
): { present: boolean; value: unknown; conflict: boolean } {
  let present = false;
  let value: unknown;
  let conflict = false;
  for (const lowerName of lowerNames) {
    for (const key of matchingKeys(payload, lowerName)) {
      if (!present) {
        present = true;
        value = payload[key];
      } else if (payload[key] !== value) {
        conflict = true;
      }
    }
  }
  return { present, value, conflict };
}

function parsePositiveInt(
  value: unknown,
  max: number,
): number | null {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) && value >= 1 && value <= max
      ? value
      : null;
  }
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    const n = Number(value.trim());
    return Number.isSafeInteger(n) && n >= 1 && n <= max ? n : null;
  }
  return null;
}

export function validateGzybBaseInfoRead(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  if (action === 'GzybBaseInfo_GetGzybItemCode_MaxLsh') {
    for (const k of Object.keys(payload)) delete payload[k];
    return null;
  }
  if (
    action !== 'GzybBaseInfo_GetVer' &&
    action !== 'GzybBaseInfo_CatalogueData'
  ) {
    return null;
  }

  const tb = uniqueValue(payload, ['tbname']);
  if (
    !tb.present ||
    tb.conflict ||
    typeof tb.value !== 'string' ||
    !CODE_SET.has(tb.value.trim())
  ) {
    return 'Vui lòng chọn danh mục';
  }
  const tbname = (tb.value as string).trim();

  if (action === 'GzybBaseInfo_GetVer') {
    for (const k of Object.keys(payload)) delete payload[k];
    payload.tbname = tbname;
    return null;
  }

  const keyRaw = uniqueValue(payload, ['key', 'keyword']);
  let key = '';
  if (keyRaw.present) {
    if (
      keyRaw.conflict ||
      typeof keyRaw.value !== 'string' ||
      keyRaw.value.trim().length > MAX_KEY_LENGTH
    ) {
      return 'Thuốc/Tên hạng mục không hợp lệ';
    }
    key = keyRaw.value.trim();
  }

  let page: number | undefined;
  const pageRaw = uniqueValue(payload, ['page']);
  if (pageRaw.present) {
    const parsed = pageRaw.conflict
      ? null
      : parsePositiveInt(pageRaw.value, MAX_PAGE);
    if (parsed === null) return 'Số trang không hợp lệ';
    page = parsed;
  }

  let rows: number | undefined;
  const rowsRaw = uniqueValue(payload, ['rows']);
  if (rowsRaw.present) {
    const parsed = rowsRaw.conflict
      ? null
      : parsePositiveInt(rowsRaw.value, MAX_ROWS);
    if (parsed === null) return 'Số dòng mỗi trang không hợp lệ';
    rows = parsed;
  }

  for (const k of Object.keys(payload)) delete payload[k];
  payload.tbname = tbname;
  if (keyRaw.present) payload.key = key;
  if (page !== undefined) payload.page = page;
  if (rows !== undefined) payload.rows = rows;
  return null;
}
