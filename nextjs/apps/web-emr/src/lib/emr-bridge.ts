/**
 * dot-140 #150 — cầu nối trang con EMR (research-18), mẫu dot-136 #149.
 *
 * 16 stub thuần (Shell+BlockedPanel) dưới /benh-an/*, /dieu-duong/*,
 * /ghi-chep/* được thêm banner cầu nối tới trang dữ liệu THẬT cùng portal
 * để hết ngõ cụt; phần gốc vẫn BLOCKED-NO-API, giữ nguyên BlockedPanel.
 *
 * KHÔNG cầu nối tới /benh-an, /benh-an-ngoai-tru, /quan-ly-benh-an,
 * /dieu-duong, /ghi-chep/soan-thao: các trang đó tự chúng là stub
 * BlockedPanel+BlockedActionForm (kiểm chứng dot-140), link tới đó chỉ đổi
 * ngõ cụt này sang ngõ cụt khác (tiền lệ dot-136 loại OR /bao-cao).
 * /benh-an/phi + /benh-an/phi-bao-hiem KHÔNG có trong map: web-emr chưa có
 * trang phí/BHYT dữ liệu thật — không bịa cầu nối (tiền lệ Herp dot-136).
 * /ghi-chep/y-lenh đã cầu nối ở dot-134, không lặp lại ở đây.
 */

export interface BridgeTarget {
  href: string;
  label: string;
  source: string;
}

export interface EmrBridge {
  note: string;
  targets: BridgeTarget[];
}

const LOAI_BENH_AN: BridgeTarget = {
  href: '/danh-muc/loai-benh-an',
  label: 'Mở cây loại bệnh án',
  source: 'BFF /api/danh-muc ← MedicalbllxTreeRecord (chỉ đọc, dot-120)',
};
const DANH_MUC: BridgeTarget = {
  href: '/danh-muc',
  label: 'Mở danh mục dùng chung',
  source: 'BFF /api/danh-muc ← BaseAPI + WebAPI.Manage (chỉ đọc, dot-120)',
};
const BAC_SI: BridgeTarget = {
  href: '/danh-muc/bac-si',
  label: 'Mở danh mục bác sĩ',
  source: 'BFF /api/danh-muc ← HisDoctorQuery (chỉ đọc, dot-120)',
};
const XEM_Y_LENH: BridgeTarget = {
  href: '/xem-y-lenh',
  label: 'Mở xem y lệnh theo số nhập viện',
  source: 'BFF /api/xem-y-lenh ← GetDoctorAdviceRecore (WebAPI.Manage 8016, chỉ đọc, dot-134)',
};
const CACH_DUNG_THUOC: BridgeTarget = {
  href: '/tra-cuu-cach-dung-thuoc',
  label: 'Mở tra cứu cách dùng thuốc',
  source: 'BaseAPI GetMediUsageList — 43 cách dùng thật (chỉ đọc)',
};

export const EMR_BRIDGES: Record<string, EmrBridge> = {
  '/benh-an/cau-truc': {
    note: 'Cấu trúc bệnh án (yếu tố/bảng cấu trúc) chưa kết nối được. Trong lúc chờ, xem cây loại văn bản bệnh án thật ở danh mục loại bệnh án — chưa phải bảng cấu trúc Bljgh.',
    targets: [LOAI_BENH_AN],
  },
  '/benh-an/cay-benh-an': {
    note: 'Cây bệnh án của bệnh nhân chưa kết nối được. Trong lúc chờ, xem cây loại văn bản bệnh án thật ở danh mục loại bệnh án — chưa phải cây bệnh án của một bệnh nhân cụ thể.',
    targets: [LOAI_BENH_AN],
  },
  '/benh-an/xem-truoc': {
    note: 'Xem trước trang bìa bệnh án chưa kết nối được. Trong lúc chờ, xem cây loại văn bản bệnh án thật ở danh mục loại bệnh án — chưa phải bản xem trước trang bìa.',
    targets: [LOAI_BENH_AN],
  },
  '/benh-an/phau-thuat': {
    note: 'Danh sách phẫu thuật của bệnh án chưa kết nối được. Trong lúc chờ, tra cứu danh mục phẫu thuật/chẩn đoán thật ở danh mục dùng chung — chưa phải danh sách ca mổ của bệnh nhân.',
    targets: [DANH_MUC],
  },
  '/benh-an/danh-sach': {
    note: 'Danh sách bệnh án của bệnh nhân chưa kết nối được. Trong lúc chờ, xem y lệnh thật của bệnh nhân theo số nhập viện (zyh) — chưa phải danh sách bệnh án.',
    targets: [XEM_Y_LENH],
  },
  '/benh-an/lich-su': {
    note: 'Bệnh án lịch sử chưa kết nối được. Trong lúc chờ, xem y lệnh thật của bệnh nhân theo số nhập viện (zyh) — chưa phải các lượt điều trị trước.',
    targets: [XEM_Y_LENH],
  },
  '/benh-an/noi-tru': {
    note: 'Thông tin nội trú (khoa, giường, ngày vào/ra viện) chưa kết nối được. Trong lúc chờ, xem y lệnh thật của bệnh nhân theo số nhập viện (zyh) — chưa phải thông tin nội trú.',
    targets: [XEM_Y_LENH],
  },
  '/benh-an/thong-tin': {
    note: 'Thông tin bệnh nhân trên trang bìa chưa kết nối được. Trong lúc chờ, xem y lệnh thật của bệnh nhân theo số nhập viện (zyh) — chưa phải thông tin trang bìa.',
    targets: [XEM_Y_LENH],
  },
  '/dieu-duong/vao': {
    note: 'Phiếu điều dưỡng vào viện chưa kết nối được. Trong lúc chờ, tra cứu cách dùng thuốc thật khi ghi phiếu và xem y lệnh của bệnh nhân — chưa phải phiếu vào viện.',
    targets: [CACH_DUNG_THUOC, XEM_Y_LENH],
  },
  '/dieu-duong/ra': {
    note: 'Phiếu điều dưỡng ra viện chưa kết nối được. Trong lúc chờ, tra cứu cách dùng thuốc thật khi ghi phiếu và xem y lệnh của bệnh nhân — chưa phải phiếu ra viện.',
    targets: [CACH_DUNG_THUOC, XEM_Y_LENH],
  },
  '/dieu-duong/theo-doi': {
    note: 'Phiếu theo dõi điều dưỡng chưa kết nối được. Trong lúc chờ, tra cứu cách dùng thuốc thật khi ghi phiếu và xem y lệnh của bệnh nhân — chưa phải phiếu theo dõi sinh hiệu.',
    targets: [CACH_DUNG_THUOC, XEM_Y_LENH],
  },
  '/dieu-duong/sau-mo': {
    note: 'Phiếu điều dưỡng sau mổ chưa kết nối được. Trong lúc chờ, tra cứu cách dùng thuốc thật khi ghi phiếu và xem y lệnh của bệnh nhân — chưa phải phiếu theo dõi sau mổ.',
    targets: [CACH_DUNG_THUOC, XEM_Y_LENH],
  },
  '/ghi-chep/bac-si': {
    note: 'Danh sách bác sĩ ghi chép của bệnh án chưa kết nối được. Trong lúc chờ, tra cứu danh mục bác sĩ thật theo chức vụ — chưa phải bác sĩ phụ trách của một bệnh án cụ thể.',
    targets: [BAC_SI],
  },
  '/ghi-chep/gop': {
    note: 'Gộp bệnh án chưa kết nối được. Trong lúc chờ, xem y lệnh thật của bệnh nhân theo số nhập viện (zyh) — chưa phải bản bệnh án đã gộp.',
    targets: [XEM_Y_LENH],
  },
  '/ghi-chep/in': {
    note: 'In bệnh án chưa kết nối được. Trong lúc chờ, xem y lệnh thật của bệnh nhân theo số nhập viện (zyh) — chưa phải bản in ghi chép đã ký duyệt.',
    targets: [XEM_Y_LENH],
  },
  '/ghi-chep/xem-truoc': {
    note: 'Xem trước ghi chép lâm sàng chưa kết nối được. Trong lúc chờ, xem y lệnh thật của bệnh nhân theo số nhập viện (zyh) — chưa phải bản xem trước ghi chép.',
    targets: [XEM_Y_LENH],
  },
};

export function findEmrBridge(route: string): EmrBridge | undefined {
  return EMR_BRIDGES[route];
}
