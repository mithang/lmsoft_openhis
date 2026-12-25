/**
 * dot-2530 review vòng 77 slice 3 (X-31 residual ma trận mirror
 * dot-2527, SysDiagnosis_GetGridJson/GetFormJson): hai bản gốc
 * lệch thân — Areas (pagination, keyword) đọc danh mục dùng
 * chung GetCommonPagintionList; Controllers (pagination,
 * keyword, organizeId) lọc GetPagintionList(organizeId,...),
 * organizeId không phải cơ sở y tế thì lưới rỗng.
 * HOSP.API SysDiagnosis_GetGridJson đã gộp đúng hai nhánh theo
 * ScopeOrg/Org của phiên (orgScope="*" = dùng chung, còn lại
 * tổ chức phiên + IsMedicalOrganize), client không được chọn
 * tổ chức; GetFormJson FindEntity(KeyInt(r)). Nhưng BFF chưa
 * có validator đọc cho hai action này (Surgery dot-2509,
 * SysTCMSyndrome dot-2502 đã có): gọi thẳng /api/base gửi
 * organizeId/field lạ lên upstream, Keyword(r)
 * (keyword/keyWord/key) ưu tiên lặng lẽ khi alias lệch nhau,
 * P() ép mảng/bool/số thành chuỗi, Page(r) ép page/rows rác
 * thầm và cắt rows>500, GetFormJson thiếu/lệch khóa trả row
 * null giả như không có bản ghi. Validator fail-closed (tiền
 * lệ dot-2502/2509): keyword alias nhất quán chuỗi <=200 trim,
 * page nguyên >=1 / rows 1..500, khóa form nguyên dương nhất
 * quán, chỉ giữ tham số gốc (+ orgScope do BFF cấp, sanitize
 * đã bỏ orgscope của client). Hàm sửa payload đã sanitize,
 * lỗi tiếng Việt không echo giá trị client, hoặc null hợp lệ.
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
  // Keyword(r) gốc: keyword, keyWord (cùng khóa thường
  // 'keyword'), rồi P(r, "key").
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

export function validateSysDiagnosisRead(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  if (action === 'SysDiagnosis_GetGridJson') {
    const kept: Record<string, unknown> = {};
    const invalid = keyword(payload, kept) ?? pageRows(payload, kept);
    if (invalid) return invalid;
    keepOnly(payload, kept);
    return null;
  }

  if (action === 'SysDiagnosis_GetFormJson') {
    const key = positiveKey(payload, ['keyvalue', 'id']);
    if (key === null || key === undefined) {
      return 'Bản ghi chẩn đoán không hợp lệ';
    }
    keepOnly(payload, { keyValue: key });
    return null;
  }

  return null;
}
