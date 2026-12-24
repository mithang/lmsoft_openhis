/**
 * dot-2496 review vòng 66 slice 2 (ChargeCategory A365 Index/
 * A366 Form, Views/ChargeCategory/{Index,Form}.cshtml gốc thật;
 * A367 Details kế thừa chờ user ký, không đụng): Index gốc cây
 * GetTreeGridJson {keyword "Tên", organizeId, zt select Tất cả/
 * Vô hiệu 0/Hiệu lực 1 mặc định 1}, toggle Hiệu lực UpdateZt
 * {dlId, zt 0/1}; Form gốc sửa nạp GetFormJson?keyValue, select
 * Nhóm lớn cấp trên GetTreeSelectJson?treeidFieldName=dlId, 3
 * select báo cáo/quyết toán GetTreeSelectJson mặc định Code.
 * HOSP.API BaseController.Settlement.cs: GetTreeGridJson
 * Keyword(r) (keyword/keyWord/key ưu tiên lặng lẽ) + P(r,"zt")
 * lọc repo (zt lạ -> lưới rỗng giả), GetFormJson KeyInt(r)
 * (keyValue/id; thiếu khóa -> null row giả), GetTreeSelectJson
 * treeidFieldName khác "Code" đều coi là nhánh dlId (gõ 'code'
 * thường -> select báo cáo lưu dlId thay dlCode), UpdateZt
 * PInt(dlId,keyValue) + P(zt) ghi thẳng zt bất kỳ vào entity.
 * P/Keyword biến mảng/bool/số thành chuỗi, khóa trùng khác
 * hoa/thường API ưu tiên lặng lẽ, page/rows rác dispatch ép
 * thầm, field lạ lên upstream. Validator BFF fail-closed (tiền
 * lệ dot-2486/2488/2493): keyword alias nhất quán chuỗi <=200
 * trim, zt lưới ''/0/1, khóa nguyên dương nhất quán, zt toggle
 * đúng 0/1, treeidFieldName chỉ Code/dlId, page nguyên >=1
 * rows 1..500, chỉ giữ tham số gốc (+ orgScope BFF tự cấp cho
 * thư viện chung). SubmitForm giữ validator dot-2457/2476.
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

export function validateChargeCategoryRead(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  if (action === 'ChargeCategory_GetTreeGridJson') {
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

    const zts = new Set<string>();
    for (const key of matchingKeys(payload, 'zt')) {
      const value = payload[key];
      if (value === undefined || value === null) continue;
      const normalized =
        value === 0 || value === 1
          ? String(value)
          : typeof value === 'string'
            ? value.trim()
            : null;
      if (normalized === null || !['', '0', '1'].includes(normalized)) {
        return 'Trạng thái hiệu lực không hợp lệ';
      }
      if (normalized !== '') zts.add(normalized);
    }
    if (zts.size > 1) return 'Trạng thái hiệu lực không hợp lệ';
    if (zts.size === 1) kept.zt = [...zts][0];

    const invalid = pageRows(payload, kept);
    if (invalid) return invalid;
    keepOnly(payload, kept);
    return null;
  }

  if (action === 'ChargeCategory_GetFormJson') {
    const key = positiveKey(payload, ['keyvalue', 'id']);
    if (key === null || key === undefined) {
      return 'Bản ghi nhóm thu phí lớn không hợp lệ';
    }
    keepOnly(payload, { keyValue: key });
    return null;
  }

  if (action === 'ChargeCategory_GetTreeSelectJson') {
    const kept: Record<string, unknown> = {};
    const modes = new Set<string>();
    for (const key of matchingKeys(payload, 'treeidfieldname')) {
      const value = payload[key];
      if (value === undefined || value === null) continue;
      if (typeof value !== 'string') {
        return 'Tham số cây nhóm thu phí lớn không hợp lệ';
      }
      const trimmed = value.trim();
      if (trimmed === '') continue;
      if (trimmed !== 'Code' && trimmed !== 'dlId') {
        return 'Tham số cây nhóm thu phí lớn không hợp lệ';
      }
      modes.add(trimmed);
    }
    if (modes.size > 1) return 'Tham số cây nhóm thu phí lớn không hợp lệ';
    if (modes.size === 1) kept.treeidFieldName = [...modes][0];
    keepOnly(payload, kept);
    return null;
  }

  if (action === 'ChargeCategory_UpdateZt') {
    const dlId = positiveKey(payload, ['dlid', 'keyvalue']);
    if (dlId === null || dlId === undefined) {
      return 'Bản ghi nhóm thu phí lớn không hợp lệ';
    }
    const zts = new Set<string>();
    for (const key of matchingKeys(payload, 'zt')) {
      const value = payload[key];
      if (value === undefined || value === null) continue;
      const normalized =
        value === 0 || value === 1
          ? String(value)
          : typeof value === 'string'
            ? value.trim()
            : null;
      if (normalized !== '0' && normalized !== '1') {
        return 'Trạng thái hiệu lực không hợp lệ';
      }
      zts.add(normalized);
    }
    if (zts.size !== 1) return 'Trạng thái hiệu lực không hợp lệ';
    keepOnly(payload, { dlId, zt: [...zts][0] });
    return null;
  }

  return null;
}
