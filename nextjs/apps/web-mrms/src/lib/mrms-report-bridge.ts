/**
 * dot-141 #151 — cầu nối báo cáo MRMS (research-18), mẫu dot-140/dot-136.
 *
 * 6/15 stub báo cáo (report server ngoài chưa cấu hình, BLOCKED-NO-API,
 * giữ nguyên BlockedPanel) được thêm banner cầu nối tới trang dữ liệu
 * THẬT cùng portal để hết ngõ cụt.
 *
 * KHÔNG cầu nối tới /bao-cao/benh-tat hay /bao-cao/tu-vong (đích brief
 * research-18): hai trang đó tự chúng là stub BlockedPanel+BlockedActionForm
 * (kiểm chứng dot-141), link tới đó chỉ đổi ngõ cụt này sang ngõ cụt khác.
 * 9 stub còn lại không có trong map vì không có đích thật liên quan hợp lý
 * (trang đầu/in trang đầu, bệnh tật, tử vong, lịch sử bệnh nhân, tóm tắt
 * bệnh án, sắp xếp, chuyển viện khu vực) — giữ nguyên, chờ report server
 * hoặc endpoint MRMS.API, không bịa cầu nối (tiền lệ phi dot-140).
 */

export interface BridgeTarget {
  href: string;
  label: string;
  source: string;
}

export interface MrmsReportBridge {
  note: string;
  targets: BridgeTarget[];
}

const DANH_MUC_KHOA: BridgeTarget = {
  href: '/danh-muc/khoa',
  label: 'Mở danh mục khoa',
  source: 'BFF /api/danh-muc/khoa ← GetsysDepartList (BaseAPI 7001, chỉ đọc, dot-118)',
};
const DANH_MUC_PHI: BridgeTarget = {
  href: '/danh-muc/phi',
  label: 'Mở danh mục phí / giá dịch vụ',
  source: 'BFF /api/danh-muc/phi ← GetChargeItemPage (WebAPI.Manage 8016, chỉ đọc, dot-118)',
};

export const MRMS_REPORT_BRIDGES: Record<string, MrmsReportBridge> = {
  '/bao-cao/khoa': {
    note: 'Báo cáo khoa chưa kết nối được. Trong lúc chờ, đối chiếu mã và tên khoa ở danh mục khoa thật — chưa phải báo cáo khoa (WardReport).',
    targets: [DANH_MUC_KHOA],
  },
  '/bao-cao/noi-tru': {
    note: 'Báo cáo nội trú chưa kết nối được. Trong lúc chờ, đối chiếu danh mục khoa thật theo chiều khoa của báo cáo — chưa phải báo cáo nội trú (InHospitalReport).',
    targets: [DANH_MUC_KHOA],
  },
  '/bao-cao/noi-tru/chuyen-vien-khoa': {
    note: 'Báo cáo chuyển viện theo khoa chưa kết nối được. Trong lúc chờ, đối chiếu mã và tên khoa ở danh mục khoa thật — chưa phải báo cáo chuyển viện.',
    targets: [DANH_MUC_KHOA],
  },
  '/bao-cao/noi-tru/thong-ke-nam-vien': {
    note: 'Thống kê nằm viện chưa kết nối được. Trong lúc chờ, đối chiếu danh mục khoa thật — chưa phải số liệu nằm viện.',
    targets: [DANH_MUC_KHOA],
  },
  '/bao-cao/phau-thuat': {
    note: 'Báo cáo phẫu thuật chưa kết nối được. Trong lúc chờ, tra cứu mã phí và giá phẫu thuật ở danh mục phí thật — chưa phải báo cáo phẫu thuật (OperationReport).',
    targets: [DANH_MUC_PHI],
  },
  '/bao-cao/dang-ky-phau-thuat': {
    note: 'Sổ đăng ký phẫu thuật chưa kết nối được. Trong lúc chờ, tra cứu mã phí và giá phẫu thuật ở danh mục phí thật — chưa phải sổ đăng ký ca mổ.',
    targets: [DANH_MUC_PHI],
  },
};

export function findMrmsReportBridge(route: string): MrmsReportBridge | undefined {
  return MRMS_REPORT_BRIDGES[route];
}
