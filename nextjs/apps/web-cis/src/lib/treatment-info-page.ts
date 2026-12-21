/**
 * dot-2199 partial-fix152 (verify192): kiểm payload BFF phía client
 * cho cụm treatment-info (TreatmentInfoSearch + tab lượt khám của
 * PatientRecord360Search), fail-closed.
 *
 * Spec chứng minh trực tiếp:
 * - Cả 2 component gọi GET /api/cis/treatment-info?mzh=... Route
 *   `src/app/api/cis/treatment-info/route.ts` trả đúng 2 dạng thành
 *   công: rỗng thật `{ ok: true, found: false, data: [], total: 0,
 *   count: 0 }` hoặc `{ ok: true, found: true, data, total:
 *   data.length, count: data.length }` với data dài > 0 (lỗi:
 *   `{ ok: false, error }`). Không phân trang — nên total === count
 *   === data.length và found === (data.length > 0), số nguyên an
 *   toàn >= 0.
 * - Dòng qua getTreatmentInfo -> typedRows(TreatmentInfoSchema
 *   object .passthrough()) rồi publicTreatmentInfo/stripCisSensitive
 *   giữ dạng object — mỗi dòng BFF trả là object, không phải
 *   null/vô hướng/mảng lồng. Upstream .NET CIS.API
 *   PatientTreatmentInfoController.PatientTreatmentInfoQuery
 *   (route api/PatientSeekingInfo) gán resp.data =
 *   ITreatmentDmnService.SelectTreatmentEntities(mzh, OrganizeId):
 *   List<TreatmentVo> từ FindList trên xt_jz join chẩn đoán — danh
 *   sách object, rỗng khi không khớp mzh.
 *
 * Trước đây cả 2 component lọc lặng dòng không phải object bằng
 * objectRows rồi xét found theo số dòng còn lại, bỏ qua total/count
 * — payload lệch spec thành dòng mất im lặng (data=[dòng thật, null]
 * + found:true hiện thiếu lượt khám), rỗng giả (data=[null] +
 * found:false báo không tìm thấy), tổng lệch không ai kiểm. Nay lệch
 * bất kỳ invariant nào -> null để component báo lỗi tường minh qua
 * error state sẵn có, không sửa số. Field trong dòng giữ nguyên
 * chuẩn hoá hiển thị cũ (displayText/cell/normalizeYplxCode); field
 * nullable của TreatmentVo (csny/zjlx/...) không bị ép ở đây.
 */
export interface TreatmentInfoPage<T> {
  data: T[];
  total: number;
  count: number;
  found: boolean;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function isCount(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
}

export function treatmentInfoPageState<T>(
  json: unknown,
): TreatmentInfoPage<T> | null {
  if (!isRecord(json) || json.ok !== true) return null;
  const { data, total, count, found } = json;
  if (!Array.isArray(data)) return null;
  if (!isCount(total) || !isCount(count)) return null;
  // Route không phân trang: total = count = data.length.
  if (total !== data.length || count !== data.length) return null;
  // found phải boolean thật và khớp data (dot-1811/1816): rỗng thật
  // found:false + []/0/0 hợp lệ, found:true bắt buộc có dòng.
  if (found !== (data.length > 0)) return null;
  for (const row of data) {
    if (!isRecord(row)) return null;
  }
  return { data: data as T[], total, count, found };
}
