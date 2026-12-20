import type { InpatientBaseInfo } from './cis-api';
import type { TreatmentInfo } from './cis-api';
import { firstNonBlank } from './text-normalize';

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
  // dot-1578: field nội trú chỉ-khoảng-trắng không chặn fallback lượt
  // khám (trước đây `??` giữ chuỗi trắng -> banner trắng dù E4 có
  // tên/khoa/ngày thật); giá trị đệm hiện đã trim.
  const name = firstNonBlank(inpatient?.xm, treatment?.xm) || null;
  const dept = firstNonBlank(inpatient?.DeptCode, treatment?.ghksmc) || null;
  const date = firstNonBlank(inpatient?.ryrq, treatment?.ghsj) || null;
  return {
    name,
    dept,
    date,
    source: treatment && inpatient ? 'both' : treatment ? 'treatment' : 'inpatient',
  };
}

/** Ghi chú giới hạn dữ liệu thật hiển thị dưới các tab (1 nguồn duy nhất cho component + test). */
/**
 * Link chi tiết lượt khám (dot-1578): mzh dòng trắng/đệm lùi mã đã
 * tra cứu đã trim — trước đây `row.mzh ?? searchedMzh` mang param
 * trắng/đệm sang trang đích nên tra cứu lại trượt.
 */
export function treatmentDetailUrl(
  row: Pick<TreatmentInfo, 'mzh'>,
  searchedMzh: string,
): string {
  const mzh = firstNonBlank(row.mzh, searchedMzh);
  return `/tra-cuu-ngoai-tru/dieu-tri?mzh=${encodeURIComponent(mzh)}`;
}

/** Link chi tiết nội trú: zyh/xm dòng trắng/đệm lùi mã đã tra cứu. */
export function inpatientDetailUrl(
  row: Pick<InpatientBaseInfo, 'zyh' | 'xm'>,
  searchedZyh: string,
  searchedXm: string,
): string {
  const zyh = firstNonBlank(row.zyh, searchedZyh);
  const xm = firstNonBlank(row.xm, searchedXm);
  return `/danh-sach-noi-tru/thong-tin-co-ban?zyh=${encodeURIComponent(zyh)}&xm=${encodeURIComponent(xm)}`;
}

/** Khóa dòng lượt khám: jzId/mzh trắng lùi chỉ số, đệm trim. */
export function treatmentRowKey(
  row: Pick<TreatmentInfo, 'jzId' | 'mzh'>,
  index: number,
): string {
  return firstNonBlank(row.jzId, row.mzh) || String(index);
}

export const PATIENT_360_LIMITS: string[] = [
  'Trang chỉ đọc — không có nút sửa / kê đơn / xuất viện (chờ quyết).',
  'Chưa có báo cáo xét nghiệm theo bệnh nhân trong dữ liệu mẫu — mục Xét nghiệm chỉ dẫn sang trang tra cứu xét nghiệm/chẩn đoán hình ảnh đã có.',
  'Không có đơn thuốc: dừng do lỗi nhà cung cấp gốc.',
  'Không có báo cáo PACS theo bệnh nhân: PACSPatientReportV2 là bản tạm trả danh sách rỗng.',
  'Nhóm DRG chỉ có mã (vd 0000), không có tên nhóm — hiện mã trung thực, trạng thái bộ xử lý giữ nguyên văn.',
  'Tuổi / cân nặng / dị ứng chưa có dữ liệu (không có điểm cuối API) — không hiện thông báo giả.',
  'Số giấy tờ / số thẻ không hiển thị (đã loại bỏ ở máy chủ).',
  'Mã ngoại trú và mã nội trú là 2 mã khác nhau — không tự suy mã này từ mã kia.',
];
