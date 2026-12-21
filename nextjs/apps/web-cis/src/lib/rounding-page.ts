import type { RoundingRow } from './rounding-list';

/**
 * dot-2193 partial-fix146 (verify186): kiểm payload BFF phía client
 * cho RoundingList, fail-closed.
 *
 * Spec chứng minh trực tiếp:
 * - BFF GET /api/cis/danh-sach-noi-tru (route.ts:47,50) chỉ trả
 *   thành công `{ ok: true, data: rows }`, riêng Sett.API 40004
 *   (không bản ghi khớp) trả `{ ok: true, data: [], note }` —
 *   rỗng thật hợp lệ; lỗi là `{ ok: false, error }` (route.ts:28,53).
 * - Mỗi dòng do `toRoundingRow(row, cqCount)` (lib/rounding-list.ts:50)
 *   tạo: object spread từ dòng census (đã qua
 *   `z.array(InHosPatientRowSchema)` ở lib/settapi.ts:168; upstream
 *   .NET Sett.API PatientAnonService.InHosPatientQuery trả
 *   ResponseBaseOld.Ok(rows) với rows từ SettDb.Read) nên dòng
 *   không bao giờ là null/vô hướng/mảng lồng.
 * - `cqCount` luôn có mặt và chỉ nhận đúng 2 dạng (route.ts:38,41,43):
 *   `advice.length` (số nguyên an toàn >= 0, đếm từ
 *   getDoctorAdvice 'cq' — upstream .NET
 *   MedicalDoctorsAdviceController.GetDoctorAdviceRecoreAsync trả
 *   BusResult<List<MedicalDoctorsAdviceVo>>) hoặc `null` khi zyh
 *   trắng / đếm y lệnh lỗi (UI hiện "—", không phải 0).
 *
 * Trước đây component lọc lặng dòng không phải object bằng
 * objectRows (dòng bệnh nhân mất im lặng, tổng đếm từ entries.length
 * thành tổng giả, [null] thành rỗng giả "chưa có bệnh nhân") và
 * safeCount(row.cqCount) biến cqCount âm/thập phân/chuỗi/thiếu thành
 * 0 giả ("0 y lệnh dài hạn" thay vì lỗi/chưa đếm). Nay lệch bất kỳ
 * invariant nào -> null để component báo lỗi tường minh, không sửa
 * số. Field trong dòng giữ nguyên cơ chế chuẩn hoá hiển thị cũ
 * (normalizeYplxCode/formatRoundingDate/roundingStatusText).
 */
function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

export function roundingListState(json: unknown): RoundingRow[] | null {
  if (!isRecord(json) || json.ok !== true) return null;
  const { data } = json;
  if (!Array.isArray(data)) return null;
  for (const row of data) {
    if (!isRecord(row)) return null;
    // cqCount luôn được toRoundingRow gán: null (chưa đếm được)
    // hoặc advice.length nguyên an toàn >= 0. Thiếu hẳn/undefined,
    // âm, thập phân, chuỗi số, boolean đều lệch spec.
    const cq = row.cqCount;
    if (
      cq !== null &&
      !(typeof cq === 'number' && Number.isSafeInteger(cq) && cq >= 0)
    ) {
      return null;
    }
  }
  return data as RoundingRow[];
}
