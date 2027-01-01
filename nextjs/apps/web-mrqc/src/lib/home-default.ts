/**
 * Chỉ số kiểm soát chất lượng trên trang tổng quan (mục 43
 * Home/Default, vòng 18 S6).
 *
 * Default.cshtml gốc là trang trình diễn tĩnh: 5 thẻ chỉ số cứng
 * (8/12/2/6/268), biểu đồ đường + biểu đồ vành khuyên vẽ từ
 * Math.random(), danh sách cập nhật/thông báo/văn hóa doanh nghiệp
 * cứng năm 2016 với liên kết chết "#". HomeController.Default chỉ
 * return View(), không có dữ liệu máy chủ. Phía Next.js không chép
 * bất kỳ số trình diễn nào; thay bằng chỉ số QC dữ liệu thật:
 * đơn xin bệnh án chưa/đã phê duyệt (GetBlApplyList), thông báo
 * chưa đọc (NoticeUnReadProc), cấu hình hệ thống (SysConfigList).
 * Đối chiếu từng khối và quyết định loại trừ: xem
 * docs/doi-chieu-muc-30-43-vong-18.md.
 *
 * Giá trị null nghĩa là nguồn lỗi/không tải được ở lần tải này —
 * hiển thị lỗi tường minh, không bao giờ thành 0. Số 0 thật giữ 0.
 * Độ rộng thanh tỉ lệ theo giá trị lớn nhất trong các nguồn tải
 * được; mọi nguồn đều 0 thì thanh rỗng (0%), nguồn lỗi không có
 * thanh (null).
 */
export interface QcIndicatorInput {
  pendingApplies: number | null;
  approvedApplies: number | null;
  unreadNotices: number | null;
  sysConfigs: number | null;
}

export interface QcIndicatorBar {
  key: keyof QcIndicatorInput;
  label: string;
  href: string;
  value: number | null;
  widthPercent: number | null;
}

const INDICATORS: { key: keyof QcIndicatorInput; label: string; href: string }[] = [
  { key: 'pendingApplies', label: 'Đơn xin chưa phê duyệt', href: '/don-xin' },
  { key: 'approvedApplies', label: 'Đơn xin đã phê duyệt', href: '/don-xin' },
  { key: 'unreadNotices', label: 'Thông báo chưa đọc', href: '/thong-bao-chua-doc' },
  { key: 'sysConfigs', label: 'Cấu hình hệ thống', href: '/cai-dat' },
];

export function qcIndicatorBars(input: QcIndicatorInput): QcIndicatorBar[] {
  const values = INDICATORS.map((i) => input[i.key]).filter(
    (v): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0,
  );
  const max = values.length > 0 ? Math.max(...values) : 0;
  return INDICATORS.map((i) => {
    const raw = input[i.key];
    const value =
      typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 ? raw : null;
    return {
      ...i,
      value,
      widthPercent: value === null ? null : max > 0 ? (value / max) * 100 : 0,
    };
  });
}
