/**
 * dot-2195 partial-fix148 (verify188): kiểm payload BFF phía client
 * cho WardBedClient, fail-closed.
 *
 * Spec chứng minh trực tiếp trong web-cis:
 * - Component gọi GET /api/quan-ly-giuong (không tham số, không
 *   phân trang). Route `src/app/api/quan-ly-giuong/route.ts` trả
 *   đúng `{ ok: true, data: stripCisSensitive({ areas: ownAreas,
 *   relations }), total: { areas: ownAreas.length, relations:
 *   relations.length }, found: ownAreas.length > 0 ||
 *   relations.length > 0, source: {...} }` (lỗi: `{ ok: false,
 *   error }`) — nên total.areas === data.areas.length,
 *   total.relations === data.relations.length và found suy duy
 *   nhất từ hai độ dài đó. Rỗng thật areas=[]/relations=[]/
 *   total 0/0/found=false hợp lệ; có một phía rỗng phía kia có
 *   dòng vẫn found=true hợp lệ. Không có trang nên không có ca
 *   trang vượt cuối ở đây.
 * - Dòng qua fetchCatalog -> baseApiTypedRows(PatiAreaSchema /
 *   WardDeptRelationSchema object .passthrough()), filterByOrg
 *   giữ nguyên dòng, stripCisSensitive giữ dạng object — mỗi
 *   dòng BFF trả là object, không phải null/vô hướng/mảng lồng.
 *   Upstream .NET HIS.BaseAPI OrgServiceController:
 *   GetsysPatiAreaList trả BusResult<List<SysWardVEntity>>,
 *   GetsysWardDeptRelation trả
 *   BusResult<List<SysDepartmentWardRelationVO>>.
 *
 * Trước đây component lọc lặng dòng không phải object bằng
 * objectRows (kể cả lần hai trong load()) và bỏ qua total —
 * payload lệch spec thành khu/quan hệ mất im lặng, đếm thiếu,
 * rỗng giả khi dòng rác bị lọc hết mà found vẫn khớp phần còn
 * lại. Nay lệch bất kỳ invariant nào -> null để component báo
 * lỗi tường minh qua loadError sẵn có, không sửa số. Field trong
 * dòng giữ nguyên chuẩn hoá hiển thị cũ (displayText/
 * normalizeYplxCode/areaCodeValue).
 */
export interface WardBedPage<A, R> {
  areas: A[];
  relations: R[];
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function isCount(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
}

export function wardBedPageState<A, R>(json: unknown): WardBedPage<A, R> | null {
  if (!isRecord(json) || json.ok !== true) return null;
  const { data, total, found } = json;
  if (!isRecord(data) || !isRecord(total)) return null;
  const { areas, relations } = data;
  if (!Array.isArray(areas) || !Array.isArray(relations)) return null;
  if (!isCount(total.areas) || !isCount(total.relations)) return null;
  // Route không phân trang: total từng phía = độ dài mảng phía đó,
  // không lùi/nâng/trunc.
  if (total.areas !== areas.length) return null;
  if (total.relations !== relations.length) return null;
  // found route suy duy nhất từ hai độ dài; sai kiểu/mâu thuẫn là
  // payload lệch spec, kể cả found=false kèm dòng rác [null].
  if (found !== (areas.length > 0 || relations.length > 0)) return null;
  for (const row of areas) {
    if (!isRecord(row)) return null;
  }
  for (const row of relations) {
    if (!isRecord(row)) return null;
  }
  return { areas: areas as A[], relations: relations as R[] };
}
