/**
 * dot-2191 partial-fix144 (verify184): kiểm payload BFF phía client
 * cho OutpRegSearch, fail-closed.
 *
 * Spec chứng minh trực tiếp trong web-cis:
 * - Component gọi GET /api/cis/dang-ky-kham?kh=&mzh= (ít nhất một
 *   mã, validateOutpRegInput hai phía).
 * - Route `src/app/api/cis/dang-ky-kham/route.ts` trả đúng
 *   `{ ok: true, data, total: data.length, count: data.length }`
 *   (lỗi `{ ok: false, error }`), không phân trang — nên
 *   total === count === data.length, số nguyên an toàn >= 0.
 *   Rỗng thật data=[]/total=0/count=0 hợp lệ.
 * - Dòng qua getOutpReg -> callManage(z.array(OutpRegSchema
 *   object .passthrough())) rồi sortOutpReg + stripCisSensitive
 *   giữ dạng object — mỗi dòng là object, không phải
 *   null/vô hướng/mảng lồng. Upstream .NET WebAPI.Manage
 *   OutpatientServiceController.OutpRegRecordsAsync
 *   ([Route("OutpRegQuery")]) bắt kh/mzh không trống tất cả.
 *
 * Trước đây component lọc lặng dòng không phải object bằng
 * objectRows và bỏ qua total/count — payload lệch spec thành
 * dòng mất im lặng/rỗng giả ("Không tìm thấy...") khi mọi dòng
 * đều rác. Nay lệch bất kỳ invariant nào -> null để component
 * báo lỗi tường minh qua error state sẵn có, không sửa số.
 * Field trong dòng giữ nguyên chuẩn hoá hiển thị cũ
 * (displayText/normalizeYplxCode/formatFee/ghztLabel).
 */
export interface OutpRegPage<T> {
  data: T[];
  total: number;
  count: number;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function isCount(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
}

export function outpRegPageState<T>(json: unknown): OutpRegPage<T> | null {
  if (!isRecord(json) || json.ok !== true) return null;
  const { data, total, count } = json;
  if (!Array.isArray(data)) return null;
  if (!isCount(total) || !isCount(count)) return null;
  // Route không phân trang: total = count = data.length.
  if (total !== data.length || count !== data.length) return null;
  for (const row of data) {
    if (!isRecord(row)) return null;
  }
  return { data: data as T[], total, count };
}
