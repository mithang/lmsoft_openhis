/**
 * dot-2589 review vòng 97 slice 2 (A449 SysChargeClassification/
 * Index, Views/SysChargeClassification/Index.cshtml gốc thật;
 * A451 Details kế thừa thuộc 56 route chết r45, không đụng):
 * Index gốc tree-grid GetTreeGridJson {keyword "Tên phân loại/
 * Mã phân loại", organizeId select tổ chức}, cột Mã phân loại/
 * Tên phân loại/Thứ tự/Hiệu lực/Người tạo/Thời gian tạo
 * (nhãn gốc CreatorCode 'Sửa người dùng' sai nghĩa, label-s1 sửa
 * thành 'Người tạo' đồng bộ toàn portal, không đổi field),
 * nút Tạo phân loại mới/Sửa phân loại; Form gốc sửa nạp
 * GetFormJson?keyValue, select Phân loại cấp trên
 * GetTreeSelectJson?treeidFieldName=Id theo tổ chức (mặc định
 * controller Code). HOSP.API BaseController.Settlement.cs:
 * GetTreeGridJson Keyword(r) (keyword/keyWord/key ưu tiên lặng
 * lẽ) + Org(r) phiên, repo GetList bỏ qua keyword như gốc;
 * GetFormJson KeyInt(r) (keyValue/id; thiếu khóa -> null row
 * giả); GetTreeSelectJson treeidFieldName khác "Code" đều coi
 * là nhánh Id (gõ 'code' thường -> select lưu flId thay
 * flCode). P/Keyword biến mảng/bool/số thành chuỗi, khóa trùng
 * khác hoa/thường API ưu tiên lặng lẽ, page/rows rác dispatch
 * ép thầm, field lạ/organizeId client lên upstream. Validator
 * BFF fail-closed (tiền lệ ChargeCategory dot-2496): keyword
 * alias nhất quán chuỗi <=200 trim, khóa nguyên dương nhất
 * quán, treeidFieldName chỉ Code/Id, page nguyên >=1 rows
 * 1..500, chỉ giữ tham số gốc (organizeId = org phiên).
 * SubmitForm giữ validator dot-2462. Lưới 502 live từ r94 là
 * xt_sffl vắng demo DB (vendor DDL), không phải defect Next.
 * Hàm sửa payload đã sanitize, lỗi tiếng Việt không echo giá
 * trị client, hoặc null khi hợp lệ.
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

/** Chỉ giữ tham số gốc, bỏ field lạ/organizeId client. */
function keepOnly(
  payload: Record<string, unknown>,
  kept: Record<string, unknown>,
): void {
  for (const key of Object.keys(payload)) delete payload[key];
  Object.assign(payload, kept);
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

export function validateSysChargeClassificationRead(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  if (action === 'SysChargeClassification_GetTreeGridJson') {
    const kept: Record<string, unknown> = {};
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

    const invalid = pageRows(payload, kept);
    if (invalid) return invalid;
    keepOnly(payload, kept);
    return null;
  }

  if (action === 'SysChargeClassification_GetFormJson') {
    const key = positiveKey(payload, ['keyvalue', 'id']);
    if (key === null || key === undefined) {
      return 'Bản ghi phân loại phí không hợp lệ';
    }
    keepOnly(payload, { keyValue: key });
    return null;
  }

  if (action === 'SysChargeClassification_GetTreeSelectJson') {
    const kept: Record<string, unknown> = {};
    const modes = new Set<string>();
    for (const key of matchingKeys(payload, 'treeidfieldname')) {
      const value = payload[key];
      if (value === undefined || value === null) continue;
      if (typeof value !== 'string') {
        return 'Tham số cây phân loại phí không hợp lệ';
      }
      const trimmed = value.trim();
      if (trimmed === '') continue;
      if (trimmed !== 'Code' && trimmed !== 'Id') {
        return 'Tham số cây phân loại phí không hợp lệ';
      }
      modes.add(trimmed);
    }
    if (modes.size > 1) return 'Tham số cây phân loại phí không hợp lệ';
    if (modes.size === 1) kept.treeidFieldName = [...modes][0];
    keepOnly(payload, kept);
    return null;
  }

  return null;
}
