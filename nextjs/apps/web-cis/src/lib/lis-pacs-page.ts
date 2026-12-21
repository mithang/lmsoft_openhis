/**
 * dot-2187 partial-fix140 (verify180): kiểm payload BFF phía client
 * cho DictionaryLookup + LisPacsBrowser, fail-closed.
 *
 * Spec chứng minh trực tiếp trong web-cis:
 * - Cả 11 route GET /api/lis-pacs/* (his-dept/his-doctor/
 *   his-diagnose/his-operation/his-patient-info/his-user-dept/
 *   lis-dept/lis-doctor/lis-fee-item/pacs-dept/pacs-doc) đều trả
 *   `{ ok: true, ...paginateRows(filtered, page, pageSize) }`
 *   (lỗi: `{ ok: false, error }`); QuerySchema bắt page nguyên >=1,
 *   pageSize nguyên 1..100.
 * - paginateRows (lib/manage-api.ts): `total = rows.length`,
 *   `data = stripCisSensitive(rows.slice(start, start+pageSize))`
 *   với start=(page-1)*pageSize, `count = data.length`. KHÔNG kẹp
 *   trang vượt cuối (khác paginate của drug-usage-dict dot-2185):
 *   trang vượt cuối trả data=[]/count=0 với total>0 là hợp lệ, và
 *   rỗng thật total=0/count=0/data=[] cũng hợp lệ — nên
 *   data.length bị xác định duy nhất bởi (total, page, pageSize).
 * - Dòng qua typedRows(<Entity>Schema object .passthrough()) ở BFF
 *   rồi stripCisSensitive giữ nguyên dạng object — mỗi dòng BFF trả
 *   là object, không phải null/vô hướng/mảng lồng. Upstream .NET
 *   WebAPI.Manage LISController: HisDiagnoseQuery trả
 *   BusResult<List<HisDiagnoseEntity>>, HisOperationQuery
 *   BusResult<List<HisOperationEntity>>, LisFeeItemQuery
 *   BusResult<List<LisFeeItemEntity>> (cùng mẫu List<Entity> cho
 *   các action còn lại).
 *
 * Trước đây hai component lọc lặng dòng không phải object bằng
 * objectRows rồi safeCount(total/count, rows.length) lùi/nâng số
 * hỏng hoặc nhỏ hơn số dòng — payload lệch spec thành tổng giả,
 * dòng mất im lặng, rỗng giả khi total>0 mà data=[]. Nay lệch bất
 * kỳ invariant nào -> null để component báo lỗi tường minh, không
 * sửa số. Field trong dòng giữ nguyên cơ chế chuẩn hoá hiển thị cũ
 * (cellValue/displayText/identityText).
 */
export interface LisPacsPage {
  data: Record<string, unknown>[];
  total: number;
  count: number;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function isCount(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
}

export function lisPacsPageState(
  json: unknown,
  requestedPage: number,
  pageSize: number,
): LisPacsPage | null {
  if (!isCount(requestedPage) || requestedPage < 1) return null;
  if (!isCount(pageSize) || pageSize < 1 || pageSize > 100) return null;
  if (!isRecord(json) || json.ok !== true) return null;
  const { data, total, count } = json;
  if (!Array.isArray(data)) return null;
  if (!isCount(total) || !isCount(count)) return null;
  // paginateRows: count = data.length, không lùi/nâng.
  if (count !== data.length) return null;
  // data.length duy nhất theo slice không kẹp: trang vượt cuối
  // (kể cả rỗng thật total=0) phải rỗng, trang giữa đủ pageSize,
  // trang cuối đúng phần dư.
  const totalPages = Math.ceil(total / pageSize);
  const expected =
    total === 0 || requestedPage > totalPages
      ? 0
      : requestedPage < totalPages
        ? pageSize
        : total - (totalPages - 1) * pageSize;
  if (data.length !== expected) return null;
  for (const row of data) {
    if (!isRecord(row)) return null;
  }
  return { data: data as Record<string, unknown>[], total, count };
}
