/**
 * dot-2579 review94 slice1 (A490/A491): pagination lồng là param
 * Page() backend đọc thật (page/rows dự phòng) — trước đây keepOnly
 * bỏ lặng lẽ đổi trang/cỡ trang, nay chặn tường minh như Pharmacy
 * dot-2503.
 * dot-2502 review vòng 68 slice 2 (SysTCMSyndrome A490 Index/
 * A491 Form): Index gốc keyword "Tên/Mã/Mã đầu chữ" + phân
 * trang jqGrid, Form sửa nạp GetFormJson?keyValue. HOSP.API
 * BaseController.Catalog.cs: GetGridJson Page(r,"CreateTime
 * desc") + Keyword(r) (keyword/keyWord/key ưu tiên lặng lẽ,
 * P() ép mảng/bool/số thành chuỗi, page/rows rác ép thầm,
 * rows>500 cắt 500), repo GetPagintionList lọc OrganizeId='*'
 * hoặc org phiên, tìm zhCode/zhmc/py; GetFormJson
 * FindEntity(KeyInt(r)) (keyValue/id; thiếu khóa -> row null
 * giả như không có bản ghi, khóa lệch nhau PInt ưu tiên lặng
 * lẽ). Field lạ (sidx/zt/organizeId) lên upstream dù gốc
 * không nhận. DB demo xt_zyzh 0 dòng là thật: lưới rỗng hợp
 * lệ qua nguyên trạng, không fake dữ liệu. Validator BFF
 * fail-closed (tiền lệ dot-2499): keyword alias nhất quán
 * chuỗi <=200 trim, khóa nguyên dương nhất quán, page nguyên
 * >=1 / rows 1..500, chỉ giữ tham số gốc (+ orgScope BFF tự
 * cấp). SubmitForm giữ validator dot-2451 + cắt audit/alias
 * dot-2502. Hàm sửa payload đã sanitize, lỗi tiếng Việt
 * không echo giá trị client, hoặc null khi hợp lệ.
 */

function matchingKeys(
  record: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(record).filter((k) => k.toLowerCase() === lowerName);
}

/** Khóa nguyên dương nhất quán qua các alias; null=vắng, undefined=lệch. */
function positiveKey(
  payload: Record<string, unknown>,
  aliases: readonly string[],
): number | null | undefined {
  let found: number | null = null;
  for (const alias of aliases) {
    for (const key of matchingKeys(payload, alias)) {
      const value = payload[key];
      if (value === undefined || value === null) continue;
      if (typeof value === 'string' && value.trim() === '') continue;
      const parsed =
        typeof value === 'number'
          ? value
          : typeof value === 'string' && /^\+?\d+$/.test(value.trim())
            ? Number(value.trim())
            : Number.NaN;
      if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 2147483647) {
        return undefined;
      }
      if (found !== null && found !== parsed) return undefined;
      found = parsed;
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

function keyword(
  payload: Record<string, unknown>,
  kept: Record<string, unknown>,
): string | null {
  const keywords = new Set<string>();
  for (const alias of ['keyword', 'key'] as const) {
    for (const key of matchingKeys(payload, alias)) {
      const value = payload[key];
      if (value === undefined || value === null) continue;
      if (typeof value !== 'string' || value.trim().length > 200) {
        return 'Từ khóa tìm kiếm không hợp lệ';
      }
      if (value.trim() !== '') keywords.add(value.trim());
    }
  }
  if (keywords.size > 1) return 'Từ khóa tìm kiếm không hợp lệ';
  if (keywords.size === 1) kept.keyword = [...keywords][0];
  return null;
}

function pageRows(
  payload: Record<string, unknown>,
  kept: Record<string, unknown>,
): string | null {
  for (const [name, min, max] of [
    ['page', 1, 2147483647],
    ['rows', 1, 500],
  ] as const) {
    let found: number | null = null;
    for (const key of matchingKeys(payload, name)) {
      const value = payload[key];
      if (value === undefined || value === null) continue;
      if (typeof value === 'string' && value.trim() === '') continue;
      const parsed =
        typeof value === 'number'
          ? value
          : typeof value === 'string' && /^\+?\d+$/.test(value.trim())
            ? Number(value.trim())
            : Number.NaN;
      if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
        return 'Tham số phân trang không hợp lệ';
      }
      if (found !== null && found !== parsed) {
        return 'Tham số phân trang không hợp lệ';
      }
      found = parsed;
    }
    if (found !== null) kept[name] = found;
  }
  return null;
}

export function validateSysTCMSyndromeRead(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  if (action === 'SysTCMSyndrome_GetGridJson') {
    if (matchingKeys(payload, 'pagination').length > 0) {
      return 'Tham số phân trang không hợp lệ';
    }
    const kept: Record<string, unknown> = {};
    const invalid = keyword(payload, kept) ?? pageRows(payload, kept);
    if (invalid) return invalid;
    keepOnly(payload, kept);
    return null;
  }

  if (action === 'SysTCMSyndrome_GetFormJson') {
    const key = positiveKey(payload, ['keyvalue', 'id']);
    if (key === null || key === undefined) {
      return 'Bản ghi chứng hậu Đông y không hợp lệ';
    }
    keepOnly(payload, { keyValue: key });
    return null;
  }

  return null;
}
