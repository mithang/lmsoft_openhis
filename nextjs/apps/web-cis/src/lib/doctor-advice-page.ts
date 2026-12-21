/**
 * dot-2189 partial-fix142 (verify182): kiểm payload BFF phía client
 * cho DoctorAdviceSearch, fail-closed. dot-2201 partial-fix154
 * (verify194): tab y lệnh PatientRecord360Search dùng chung helper
 * — cùng endpoint/request pageSize=100 không page.
 *
 * Spec chứng minh trực tiếp trong web-cis:
 * - Component gọi GET /api/cis/y-lenh-noi-tru?zyh=&yzlx=<tab>&
 *   pageSize=100 và không gửi page; QuerySchema của route bắt
 *   yzlx thuộc cq|ls|dr|zx, page nguyên >=1 mặc định 1, pageSize
 *   nguyên 1..100.
 * - Route trả `{ ok: true, yzlx: <yzlx đã parse>,
 *   ...paginateRows(filtered, page, pageSize) }` (lỗi:
 *   `{ ok: false, error }`); paginateRows (lib/manage-api.ts):
 *   `total = filtered.length`, `data = stripCisSensitive(
 *   rows.slice(0, 100))` ở trang 1, `count = data.length` — nên
 *   data.length bị xác định duy nhất: min(total, 100). Rỗng thật
 *   data=[]/total=0/count=0 hợp lệ; total>100 trả đúng 100 dòng
 *   đầu (component hiện "100 / total", không phải lỗi). Component
 *   không có trang >1 nên không có ca trang vượt cuối ở đây.
 * - Dòng qua getDoctorAdvice -> typedRows(DoctorAdviceSchema
 *   object .passthrough()) rồi stripCisSensitive giữ nguyên dạng
 *   object — mỗi dòng BFF trả là object, không phải null/vô
 *   hướng/mảng lồng. Upstream .NET WebAPI.Manage
 *   MedicalDoctorsAdviceController.GetDoctorAdviceRecoreAsync trả
 *   BusResult<List<MedicalDoctorsAdviceVo>>.
 *
 * Trước đây component lọc lặng dòng không phải object bằng
 * objectRows rồi safeCount(total, rows.length) lùi/nâng total
 * hỏng hoặc nhỏ hơn số dòng — payload lệch spec thành tổng giả,
 * dòng mất im lặng, rỗng giả khi total>0 mà data=[]. Nay lệch bất
 * kỳ invariant nào (kể cả yzlx echo khác tab đã yêu cầu) -> null
 * để component báo lỗi tường minh, không sửa số. Field trong dòng
 * giữ nguyên cơ chế chuẩn hoá hiển thị cũ (cell/yzztLabel/
 * adviceTime/normalizeYplxCode).
 */
export interface DoctorAdvicePage<T> {
  data: T[];
  total: number;
  count: number;
}

const DOCTOR_ADVICE_YZLX = ['cq', 'ls', 'dr', 'zx'] as const;
/** pageSize component gửi cố định; route trần 100, page mặc định 1. */
const DOCTOR_ADVICE_PAGE_SIZE = 100;

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function isCount(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
}

export function doctorAdvicePageState<T>(
  json: unknown,
  requestedYzlx: string,
): DoctorAdvicePage<T> | null {
  if (!(DOCTOR_ADVICE_YZLX as readonly string[]).includes(requestedYzlx)) {
    return null;
  }
  if (!isRecord(json) || json.ok !== true) return null;
  // Route echo yzlx đã parse; khác tab yêu cầu là payload của
  // truy vấn khác, không hiện dưới nhãn tab đang xem.
  if (json.yzlx !== requestedYzlx) return null;
  const { data, total, count } = json;
  if (!Array.isArray(data)) return null;
  if (!isCount(total) || !isCount(count)) return null;
  // paginateRows trang 1/pageSize 100: count = data.length và
  // data.length = min(total, 100), không lùi/nâng/trunc.
  if (count !== data.length) return null;
  if (data.length !== Math.min(total, DOCTOR_ADVICE_PAGE_SIZE)) return null;
  for (const row of data) {
    if (!isRecord(row)) return null;
  }
  return { data: data as T[], total, count };
}
