/**
 * dot-1505: selector tra cứu cho form hồ sơ bảo hiểm Sett, đúng key gốc
 * .NET (không đổi payload submit patId/bxCode):
 * - Bệnh nhân: gốc MedicalInsurance/Form.cshtml tra theo blh
 *   (PatOnlyBlhSearchView -> getPatInfoAjax: blh/patId/xm/nlshow) và
 *   CommercialInsuranceFiling/Form.cshtml (SysPatEntitiesblhView ->
 *   GetQueryFphAjax: blh/patid/xm/nlshow); patId readonly tự điền.
 *   Backend Parity PatSearch (OutpatientReg_PatSearchInfo) trả dòng
 *   xt_brjbxx với khóa patid (thường) + blh/xm/zjh/csny — giá trị ghi
 *   vào field patId phải lấy từ patid, KHÔNG lấy blh (blh chỉ hiển thị
 *   để nhận diện; FilingSubmit parse patId là int, blh số có thể lọt
 *   thành patId của bệnh nhân khác).
 * - Công ty bảo hiểm thương mại: gốc CommercialInsuranceFiling/
 *   Form.cshtml selector bxName hiện bxCode 'Mã'/Name 'Tên'/
 *   EnglishName 'Tiếng Anh', chọn xong input hiện Name còn bxCode ẩn
 *   ở data-label và submit params["bxCode"] = data-label. Giá trị ghi
 *   vào field bxCode phải là bxCode, KHÔNG phải Name/bxName (gõ tên
 *   công ty vào bxCode tạo hồ sơ mồ côi: FilingList join
 *   sb.bxCode = f.bxCode nên bxName hiện trống).
 */

export type SelectorRow = Record<string, unknown>;

/** Giá trị khóa ghi vào field đích; null/rỗng -> null (không chọn). */
export function selectorPickValue(row: SelectorRow, valueKey: string): string | null {
  // dot-1611: row null/mảng runtime không crash, không chọn khóa giả.
  if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
  const v = row[valueKey];
  // dot-1575: String(v) ép object/array/bool/Infinity thành
  // "[object Object]"/"1,2"/"true"/"Infinity" rồi ghi vào field đích
  // patId/bxCode. Chỉ khóa thật (chuỗi có nội dung/số hữu hạn) mới chọn.
  if (typeof v === 'string') return v.trim() === '' ? null : v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return null;
}

/** Nhãn nhận diện sau khi chọn, ghép các key hiển thị có giá trị. */
export function selectorPickedLabel(row: SelectorRow, pickedKeys: string[]): string {
  // dot-1664: pickedKeys runtime không-mảng crash; key trùng lặp nhãn trùng.
  const keys = [...new Set((Array.isArray(pickedKeys) ? pickedKeys : []).filter((k) => typeof k === 'string'))];
  return keys
    .map((k) => selectorPickValue(row, k))
    .filter((v): v is string => v !== null)
    .join(' — ');
}

/**
 * Lọc danh mục công ty bảo hiểm đã tải (CommercialInsurance_GetListJson,
 * top 100 zt='1'). Gốc lọc keyword chứa trong bxCode; ở đây mở rộng
 * chứa trong bxCode/Name/EnglishName (không phân biệt hoa thường) để
 * gõ tên công ty cũng tìm được — khóa chọn vẫn là bxCode như gốc.
 * Keyword rỗng trả toàn bộ danh sách đã tải.
 */
export function filterCommercialInsurance(rows: SelectorRow[], keyword: string): SelectorRow[] {
  const kw = (typeof keyword === 'string' ? keyword : '').trim().toLowerCase();
  const list = (Array.isArray(rows) ? rows : []).filter(
    (r) => r !== null && typeof r === 'object' && !Array.isArray(r),
  );
  if (kw === '') return [...list];
  return list.filter((r) =>
    ['bxCode', 'Name', 'EnglishName'].some((k) => {
      const v = r[k];
      // dot-1575: object/array không thành "[object Object]" để khớp keyword.
      const s =
        typeof v === 'string' ? v : typeof v === 'number' && Number.isFinite(v) ? String(v) : '';
      return s.toLowerCase().includes(kw);
    }),
  );
}
