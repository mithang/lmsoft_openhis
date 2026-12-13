import type { InpatientBaseInfo } from './cis-api';
import type { TreatmentInfo } from './cis-api';

/**
 * Logic thuần cho trang Hồ sơ bệnh nhân 360° (dot-108 #116) — tách riêng
 * để unit test không cần mạng / không cần render.
 *
 * 5 tab (mỗi tab = 1 nguồn đã verify, hiện đúng trạng thái của nó):
 * - (a) "Lượt khám" — E4 `PatientTreatmentInfoQuery` (dot-76), theo mzh.
 * - (b) "Nội trú" — E5 `InpatientBaseInfo` (dot-76), theo zyh + xm.
 * - (c) "Y lệnh" — y lệnh nội trú dài hạn #96 (dot-101), theo zyh, 4 tab con cq/ls/dr/zx.
 * - (d) "Nhóm DRG" — mã DRG #90 (dot-86), theo zyh; chỉ có mã, không có tên nhóm.
 * - (e) "Xét nghiệm" — CHỈ link sang trang tra cứu LIS/PACS đã có (dot-72);
 *   KHÔNG có báo cáo LIS theo BN (`PatientLisReport` x3 trả 40004, Lis_Report_MZ/ZY
 *   0 dòng) nên tab này không hiện bảng kết quả.
 *
 * Không có tab "Đơn thuốc" — #88 DỪNG (lỗi vendor `GetPrescriptionData`).
 * Không có PACS report — `PACSPatientReportV2` là stub trả `[]` (dot-72).
 * mzh và zyh là 2 mã khác nhau của 2 hệ (ngoại trú/nội trú) — trang nhận
 * 2 ô nhập riêng, không tự suy zyh từ mzh.
 */

export type Patient360TabId = 'treatment' | 'inpatient' | 'advice' | 'drg' | 'lab';

export const PATIENT_360_TABS: { id: Patient360TabId; label: string; needs: 'mzh' | 'zyh' | 'zyh-xm' | 'none' }[] = [
  { id: 'treatment', label: 'Lượt khám', needs: 'mzh' },
  { id: 'inpatient', label: 'Nội trú', needs: 'zyh-xm' },
  { id: 'advice', label: 'Y lệnh', needs: 'zyh' },
  { id: 'drg', label: 'Nhóm DRG', needs: 'zyh' },
  { id: 'lab', label: 'Xét nghiệm', needs: 'none' },
];

/** Banner BN lấy từ E4/E5 (tên + khoa + ngày) — không bịa thêm trường. */
export interface PatientBanner {
  name: string | null;
  dept: string | null;
  date: string | null;
  source: 'treatment' | 'inpatient' | 'both';
}

/**
 * Banner lấy từ E4/E5 (tên + khoa + ngày) — không bịa thêm trường.
 * Tuổi/cân nặng/dị ứng KHÔNG có endpoint — caller ghi rõ "chưa có dữ liệu",
 * không hiện banner giả. E4 có tuổi (nlshow) nhưng đó là tuổi lượt khám,
 * không gộp vào banner nội trú; mỗi nguồn giữ đúng số liệu của nó.
 */
export function buildPatientBanner(
  treatment: TreatmentInfo | null,
  inpatient: InpatientBaseInfo | null,
): PatientBanner | null {
  if (!treatment && !inpatient) return null;
  const name = inpatient?.xm ?? treatment?.xm ?? null;
  const dept = inpatient?.DeptCode ?? treatment?.ghksmc ?? null;
  const date = inpatient?.ryrq ?? treatment?.ghsj ?? null;
  return {
    name,
    dept,
    date,
    source: treatment && inpatient ? 'both' : treatment ? 'treatment' : 'inpatient',
  };
}

/** Ghi chú giới hạn dữ liệu thật hiển thị dưới các tab (1 nguồn duy nhất cho component + test). */
export const PATIENT_360_LIMITS: string[] = [
  'Trang chỉ đọc — không có nút sửa / kê đơn / xuất viện (chờ quyết #1).',
  'Không có báo cáo xét nghiệm theo bệnh nhân: PatientLisReport trả 40004 (Lis_Report_MZ/ZY 0 dòng demo) — tab Xét nghiệm chỉ dẫn sang trang tra cứu LIS/PACS đã có.',
  'Không có đơn thuốc: #88 dừng do lỗi vendor GetPrescriptionData.',
  'Không có báo cáo PACS theo bệnh nhân: PACSPatientReportV2 là stub trả danh sách rỗng.',
  'Nhóm DRG chỉ có mã (vd 0000), không có tên nhóm — hiện mã trung thực, trạng thái engine giữ nguyên văn.',
  'Tuổi / cân nặng / dị ứng chưa có dữ liệu (không có endpoint) — không hiện banner giả.',
  'Số giấy tờ / số thẻ không hiển thị (đã strip ở BFF như dot-76).',
  'Mã ngoại trú (mzh) và mã nội trú (zyh) là 2 mã khác nhau — không tự suy mã này từ mã kia.',
];
