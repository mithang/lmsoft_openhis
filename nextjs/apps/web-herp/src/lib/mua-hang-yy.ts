import type { ChungTuColumn } from '@/lib/chung-tu';
import { herpVietnamFirstOfMonth, herpVietnamToday } from '@/lib/herp-date';
import { identityText } from './identity-text';

/**
 * Tra cứu YY động (dot-1467) — thay lưới tự suy tối đa 8 cột + ô qybm
 * phẳng cũ (backend YyQueryRequest {yy, main} bỏ qybm phẳng, main rỗng;
 * mở trang không yy còn lỗi "không được hỗ trợ").
 *
 * Nguồn gốc: 9 view QueryYY151/152/154/157/159/160/161/162/164
 * (PurchaseManage/Purchase) — ô tìm + getPostData + colModel +
 * formatter + guard; YY155/YY158 KHÔNG có view riêng, là lưới chi
 * tiết khi chọn dòng YY154 (PSDBH) / YY157 (FPBH). Backend:
 * HerpController.YyQuery switch đúng 11 mã, main deserialize vào
 * PurchaseMainYY*, trả List<OutputStructYY*> (cột dưới đây khớp
 * đúng struct + colModel, không cột trống/bịa).
 *
 * Ngày: gốc QSRQ/JZRQ = kssj/jssj bỏ '-' (mặc định đầu tháng -> hôm
 * nay, guard >30 ngày). Ô date Next yyyy-mm-dd bỏ '-' thành yyyyMMdd
 * cả hai đầu — không sao chép lỗi gốc jssj dd/MM/yyyy còn dấu '/'.
 * QYBM của YY151/152/154/157 gốc là py nhà cung cấp chọn từ
 * floating selector (ô #qy hiện tên, hidden #qybm = py; nguồn
 * /Storage/GetSupplierList?key=, cột Mã=py + Nhà cung cấp=name) —
 * dot-1483 wire selector qua BFF StorageSupplierList (backend
 * HerpController.Storage cùng predicate zt/py|name/supplierType,
 * thêm OrganizeId), chọn xong vẫn gửi QYBM=py như dot-1467.
 * YY164 gốc là ô text mã doanh nghiệp thường, giữ nguyên text.
 * Cursor *CXTJ gốc gửi '' và backend YyLoop tự phân trang SFWJ nên
 * không khai ô/cursor; DDBH YY151 gốc gửi '' cố định cũng không khai.
 * Gốc không tự tải lưới khi mở trang (//gridList()) — chỉ khi bấm
 * Tra cứu, tránh gọi hệ thống mua sắm tập trung ngoài khi chưa hỏi.
 */

export interface YySearchField {
  name: string;
  label: string;
  type?: 'text' | 'date' | 'select';
  options?: { value: string; label: string }[];
  placeholder?: string;
  required?: boolean;
  /**
   * dot-1483: floating selector nhà cung cấp gốc (#qy + hidden
   * #qybm) — ô hiện tên, giá trị gửi đi QYBM = py của dòng chọn.
   */
  supplierSelector?: boolean;
}

export interface YyVariant {
  code: string;
  title: string;
  searchFields: YySearchField[];
  columns: ChungTuColumn[];
  /** Guard gốc: khoảng ngày tra cứu không quá 30 ngày. */
  dateRange30?: boolean;
  /** Guard gốc: trường bắt buộc + đúng câu thông báo. */
  required?: { field: string; message: string }[];
  /** YY164 gốc: cả hai ô trống thì hỏi xác nhận lấy toàn bộ. */
  confirmWhenAllEmpty?: { fields: string[]; message: string };
  /** Lưới chi tiết gốc khi chọn dòng (154->155 PSDBH, 157->158 FPBH). */
  detail?: { code: string; param: string };
}

/** EnumDB.cs [Description] — formatter/select gốc $.enum.getDescByValue. */
export const YY_CGDLX_LABELS: Record<string, string> = {
  '1': 'Phiếu mua sắm tự túc của bệnh viện',
  '2': 'Phiếu mua sắm kho thuốc ủy thác',
};
export const YY_CGLX_LABELS: Record<string, string> = {
  '1': 'Mua sắm đấu thầu', '2': 'Mua sắm theo số lượng',
  '3': 'Mua sắm qua mạng', '9': 'Khác',
};
export const YY_PSYQ_LABELS: Record<string, string> = {
  '1': 'Giao theo phiếu', '2': 'Giao theo nhu cầu',
};
export const YY_THLX_LABELS: Record<string, string> = {
  '1': 'Trả hàng bình thường', '2': 'Trả hàng bù chênh lệch',
};
export const YY_DJTXF_LABELS: Record<string, string> = {
  '1': 'Bên mua điền', '2': 'Bên bán điền hộ',
};
export const YY_PSDZT_LABELS: Record<string, string> = {
  '0': 'Chờ xác nhận', '1': 'Hủy', '10': 'Đã xác nhận, chưa nghiệm thu',
};
export const YY_CGMXZT_LABELS: Record<string, string> = {
  '0': 'Chờ gửi', '1': 'Đã hủy', '10': 'Chờ duyệt', '11': 'Không duyệt',
  '20': 'Chờ doanh nghiệp xác nhận tiếp nhận',
  '21': 'Doanh nghiệp đã xác nhận giao hàng',
  '22': 'Doanh nghiệp đã xác nhận không giao hàng',
  '23': 'Doanh nghiệp đã giao xong',
};
export const YY_QYKC_LABELS: Record<string, string> = {
  '1': 'Đầy đủ', '2': 'Có hàng, giới hạn', '3': 'Có hàng, số lượng ít',
  '4': 'Tạm hết hàng', '5': 'Không công bố',
};
export const YY_FPZT_LABELS: Record<string, string> = {
  '0': 'Chờ xác nhận', '1': 'Đã hủy', '10': 'Chưa nghiệm thu',
  '20': 'Đã nghiệm thu', '21': 'Đã từ chối nhận', '30': 'Đã thanh toán',
};
export const YY_PSMXZT_LABELS: Record<string, string> = {
  '0': 'Chờ xác nhận', '1': 'Đã hủy', '10': 'Đã gửi, chưa nghiệm thu',
  '20': 'Đang nghiệm thu', '30': 'Nghiệm thu nhập kho xong',
};
export const YY_THMXZT_LABELS: Record<string, string> = {
  '0': 'Chờ xác nhận', '1': 'Đã hủy',
  '10': 'Đã xác nhận, chờ doanh nghiệp tiếp nhận',
  '20': 'Doanh nghiệp đã xác nhận xử lý trả hàng',
  '21': 'Doanh nghiệp đã xác nhận không xử lý',
};
export const YY_PSMXTMLX_LABELS: Record<string, string> = {
  '1': 'Mã vạch GS1', '2': 'Mã vạch HIBC', '99': 'Khác',
};
export const YY_CGFS_LABELS: Record<string, string> = {
  '1': 'Mua sắm ngoài hệ thống', '2': 'Mua sắm theo hệ thống',
};
export const YY_YES_NO_LABELS: Record<string, string> = { '0': 'Không', '1': 'Có' };
/** Formatter switch riêng QueryYY151 (không phải enum). */
export const YY_SFJJ_LABELS: Record<string, string> = {
  '0': 'Không cần gấp', '1': 'Cần gấp',
};
export const YY_DCPSBS_LABELS: Record<string, string> = {
  '0': 'Không cho phép', '1': 'Cho phép',
};

const opts = (m: Record<string, string>) =>
  Object.entries(m).map(([value, label]) => ({ value, label }));
const c = (key: string, label: string, format?: Record<string, string>): ChungTuColumn =>
  format ? { key, label, format } : { key, label };
const dateFields: YySearchField[] = [
  { name: 'QSRQ', label: 'Từ ngày', type: 'date' },
  { name: 'JZRQ', label: 'Đến ngày', type: 'date' },
];
const qybmField: YySearchField = {
  name: 'QYBM', label: 'Tên doanh nghiệp',
  placeholder: 'Vui lòng chọn doanh nghiệp',
  supplierSelector: true,
};
const djtxfField: YySearchField = {
  name: 'DJTXF', label: 'Bên lập chứng từ', type: 'select',
  options: opts(YY_DJTXF_LABELS), required: true,
};
const cgfsField: YySearchField = {
  name: 'CGFS', label: 'Phương thức mua sắm', type: 'select', options: opts(YY_CGFS_LABELS),
};
const djtxfRequired = [{ field: 'DJTXF', message: 'Vui lòng chọn bên lập chứng từ' }];

export const YY_VARIANTS: Record<string, YyVariant> = {
  '151': {
    code: '151', title: 'Lấy chi tiết mua sắm', dateRange30: true, required: djtxfRequired,
    searchFields: [
      ...dateFields,
      { name: 'DDLX', label: 'Loại đơn hàng', type: 'select', options: opts(YY_CGDLX_LABELS) },
      cgfsField, djtxfField, qybmField,
      { name: 'CGLX', label: 'Loại mua sắm', type: 'select', options: opts(YY_CGLX_LABELS) },
      { name: 'DDMXBH', label: 'Số chi tiết mua sắm', placeholder: 'Số chi tiết mua sắm' },
    ],
    columns: [
      c('DDLX', 'Loại đơn hàng', YY_CGDLX_LABELS), c('DJTXF', 'Bên lập chứng từ', YY_DJTXF_LABELS),
      c('DDMXBH', 'Số chi tiết đơn mua sắm'), c('DDBH', 'Số đơn mua sắm'), c('SXH', 'Số thứ tự'),
      c('YYJHDH', 'Số kế hoạch của bệnh viện'), c('QYBM', 'Mã doanh nghiệp'),
      c('PSDBM', 'Mã điểm giao hàng'), c('CGLX', 'Loại mua sắm', YY_CGLX_LABELS),
      c('HCTBDM', 'Mã thống nhất vật tư tiêu hao'), c('HCXFDM', 'Mã phân loại vật tư tiêu hao'),
      c('YYBDDM', 'Mã nội bộ bệnh viện'), c('PM', 'Tên mặt hàng'), c('GG', 'Quy cách'),
      c('XH', 'Mẫu mã'), c('GGXHSM', 'Giải thích quy cách mẫu mã'), c('DW', 'Đơn vị'),
      c('SCQY', 'Tên doanh nghiệp sản xuất'), c('CGGGXH', 'Quy cách mẫu mã mua sắm'),
      c('PSSM', 'Giải thích giao hàng'), c('CGSL', 'Số lượng mua sắm'), c('CGDJ', 'Đơn giá mua sắm'),
      c('SFJJ', 'Có gấp không', YY_SFJJ_LABELS), c('PSYQ', 'Yêu cầu giao hàng', YY_PSYQ_LABELS),
      c('CWXX', 'Thông tin vị trí kho'), c('DCPSBS', 'Dấu hiệu giao hàng nhiều lần', YY_DCPSBS_LABELS),
      c('BZSM', 'Giải thích ghi chú'), c('CGFS', 'Phương thức mua sắm', YY_CGFS_LABELS),
      c('XTBM', 'Mã hệ thống'), c('SFHBSFW', 'Có kèm dịch vụ đi kèm không', YY_YES_NO_LABELS),
    ],
  },
  '152': {
    code: '152', title: 'Lấy chi tiết trả hàng', dateRange30: true, required: djtxfRequired,
    searchFields: [
      ...dateFields, cgfsField, djtxfField, qybmField,
      { name: 'THDBH', label: 'Số phiếu trả hàng', placeholder: 'Số phiếu trả hàng' },
      { name: 'THMXBH', label: 'Số chi tiết trả hàng', placeholder: 'Số chi tiết trả hàng' },
    ],
    columns: [
      c('DJTXF', 'Bên lập chứng từ', YY_DJTXF_LABELS), c('QYBM', 'Mã doanh nghiệp'),
      c('PSDBM', 'Mã điểm giao hàng'), c('THDBH', 'Số phiếu trả hàng'),
      c('THMXBH', 'Số chi tiết trả hàng'), c('SXH', 'Số thứ tự'),
      c('CGLX', 'Loại mua sắm', YY_CGLX_LABELS), c('THLX', 'Loại trả hàng', YY_THLX_LABELS),
      c('HCTBDM', 'Mã thống nhất vật tư tiêu hao'), c('HCXFDM', 'Mã phân loại vật tư tiêu hao'),
      c('YYBDDM', 'Mã nội bộ bệnh viện'), c('PM', 'Tên mặt hàng'), c('GG', 'Quy cách'),
      c('XH', 'Mẫu mã'), c('GGXHSM', 'Giải thích quy cách mẫu mã'), c('DW', 'Đơn vị'),
      c('SCQY', 'Tên doanh nghiệp sản xuất'), c('CGGGXH', 'Quy cách mẫu mã mua sắm'),
      c('SCPH', 'Số lô sản xuất'), c('SCRQ', 'Ngày sản xuất'), c('YXRQ', 'Ngày hiệu lực'),
      c('PSMXTMLX', 'Loại mã vạch chi tiết phiếu giao hàng', YY_PSMXTMLX_LABELS),
      c('PSMXTM', 'Mã vạch chi tiết phiếu giao hàng'), c('THSL', 'Số lượng trả hàng'),
      c('THDJ', 'Đơn giá trả hàng'), c('THYY', 'Lý do trả hàng'),
      c('CGFS', 'Phương thức mua sắm', YY_CGFS_LABELS), c('XTBM', 'Mã hệ thống'),
      c('SFHBSFW', 'Có kèm dịch vụ đi kèm không', YY_YES_NO_LABELS),
    ],
  },
  '154': {
    code: '154', title: 'Tra cứu điểm giao hàng vật tư tiêu hao', dateRange30: true,
    detail: { code: '155', param: 'PSDBH' },
    searchFields: [
      ...dateFields, qybmField,
      { name: 'PSDH', label: 'Số phiếu giao hàng', placeholder: 'Số phiếu giao hàng' },
    ],
    columns: [
      c('PSDBH', 'Số phiếu giao hàng'), c('PSDH', 'Số phiếu giao hàng'),
      // Backend thay QYBM bằng tên nhà cung cấp (SupplierNameByPy) như gốc.
      c('QYBM', 'Tên doanh nghiệp'), c('PSMXTS', 'Số dòng chi tiết phiếu giao hàng'),
      c('PSDZT', 'Trạng thái phiếu giao hàng', YY_PSDZT_LABELS),
    ],
  },
  '155': {
    code: '155', title: 'Chi tiết phiếu giao hàng',
    searchFields: [{ name: 'PSDBH', label: 'Số phiếu giao hàng', required: true }],
    columns: [
      c('PSMXBH', 'Số chi tiết phiếu giao hàng'),
      c('PSMXTMLX', 'Loại mã vạch chi tiết phiếu giao hàng', YY_PSMXTMLX_LABELS),
      c('PSMXTM', 'Mã vạch chi tiết phiếu giao hàng'), c('DDMXBH', 'Số chi tiết đơn mua sắm'),
      c('YYJHDH', 'Số kế hoạch của bệnh viện'), c('SXH', 'Số thứ tự'),
      c('CWXX', 'Thông tin vị trí kho'), c('XSDDH', 'Số đơn bán hàng'),
      c('HCTBDM', 'Mã thống nhất vật tư tiêu hao'), c('HCXFDM', 'Mã phân loại vật tư tiêu hao'),
      c('YYBDDM', 'Mã nội bộ bệnh viện'), c('PM', 'Tên mặt hàng'), c('GG', 'Quy cách'),
      c('XH', 'Mẫu mã'), c('GGXHSM', 'Giải thích quy cách mẫu mã'), c('DW', 'Đơn vị'),
      c('SCQY', 'Tên doanh nghiệp sản xuất'), c('SCPH', 'Số lô sản xuất'),
      c('SCRQ', 'Ngày sản xuất'), c('YXRQ', 'Ngày hiệu lực'), c('PSL', 'Số lượng giao hàng'),
    ],
  },
  '157': {
    code: '157', title: 'Tra cứu dữ liệu hóa đơn vật tư tiêu hao', dateRange30: true,
    detail: { code: '158', param: 'FPBH' },
    searchFields: [
      ...dateFields,
      { name: 'FPDM', label: 'Mã hóa đơn', placeholder: 'Mã hóa đơn' }, qybmField,
      { name: 'FPH', label: 'Số hóa đơn', placeholder: 'Số hóa đơn' },
    ],
    columns: [
      c('FPBH', 'Số hóa đơn'), c('FPDM', 'Mã hóa đơn'), c('FPH', 'Số hóa đơn'),
      c('FPRQ', 'Ngày hóa đơn'), c('FPHSZJE', 'Tổng số tiền hóa đơn đã gồm thuế'),
      c('QYBM', 'Tên doanh nghiệp'), c('YYBM', 'Mã bệnh viện'),
      c('PSDBM', 'Mã điểm giao hàng'), c('CGLX', 'Loại mua sắm', YY_CGLX_LABELS),
      c('FPBZ', 'Ghi chú hóa đơn'), c('FPMXTS', 'Số dòng chi tiết hóa đơn'),
      c('FPZT', 'Trạng thái hóa đơn', YY_FPZT_LABELS),
    ],
  },
  '158': {
    code: '158', title: 'Chi tiết hóa đơn',
    searchFields: [{ name: 'FPBH', label: 'Số hóa đơn', required: true }],
    columns: [
      c('FPMXBH', 'Số chi tiết hóa đơn'),
      c('SFWPSFP', 'Có hóa đơn không kèm giao hàng không', YY_YES_NO_LABELS),
      c('WPSFPSM', 'Giải thích hóa đơn không kèm giao hàng'),
      c('SFCH', 'Có đảo đỏ không', YY_YES_NO_LABELS),
      c('HCTBDM', 'Mã thống nhất vật tư tiêu hao'), c('HCXFDM', 'Mã phân loại vật tư tiêu hao'),
      c('YYBDDM', 'Mã nội bộ bệnh viện'), c('GGXHSM', 'Giải thích quy cách mẫu mã'),
      c('GLMXBH', 'Số chi tiết liên quan'), c('XSDDH', 'Số đơn bán hàng'),
      c('SCPH', 'Số lô sản xuất'), c('SCRQ', 'Ngày sản xuất'), c('YXRQ', 'Ngày hiệu lực'),
      c('SPSL', 'Số lượng hàng hóa'), c('WSDJ', 'Đơn giá chưa gồm thuế'),
      c('HSDJ', 'Đơn giá đã gồm thuế'), c('SL', 'Thuế suất'), c('SE', 'Số tiền thuế'),
      c('HSJE', 'Số tiền đã gồm thuế'), c('PFJ', 'Giá bán buôn'), c('LSJ', 'Giá bán lẻ'),
      c('ZCZH', 'Số giấy chứng nhận đăng ký'),
    ],
  },
  '159': {
    code: '159',
    title: 'Lấy trạng thái chi tiết mua sắm theo đơn mua sắm vật tư tiêu hao',
    required: [{ field: 'DDBH', message: 'Vui lòng nhập số đơn mua sắm' }],
    searchFields: [{ name: 'DDBH', label: 'Số đơn mua sắm', placeholder: 'Số đơn mua sắm', required: true }],
    columns: [
      c('DDMXBH', 'Số chi tiết đơn mua sắm'),
      c('CGMXZT', 'Trạng thái chi tiết đơn mua sắm', YY_CGMXZT_LABELS),
      c('QYKC', 'Tồn kho doanh nghiệp', YY_QYKC_LABELS),
      c('CGMXSHYJ', 'Ý kiến duyệt chi tiết đơn mua sắm'),
      c('CGDCLSM', 'Giải thích xử lý của doanh nghiệp cho đơn mua sắm'),
    ],
  },
  '160': {
    code: '160', title: 'Lấy trạng thái hóa đơn', dateRange30: true,
    searchFields: [
      ...dateFields,
      { name: 'FPDM', label: 'Mã hóa đơn', placeholder: 'Mã hóa đơn' },
      { name: 'FPH', label: 'Số hóa đơn', placeholder: 'Số hóa đơn' },
    ],
    columns: [
      c('FPBH', 'Số hóa đơn'), c('FPDM', 'Mã hóa đơn'), c('FPH', 'Số hóa đơn'),
      c('FPZT', 'Trạng thái hóa đơn', YY_FPZT_LABELS),
    ],
  },
  '161': {
    code: '161', title: 'Lấy trạng thái phiếu giao hàng vật tư tiêu hao',
    required: [{ field: 'PSDBH', message: 'Vui lòng nhập số phiếu giao hàng' }],
    searchFields: [{ name: 'PSDBH', label: 'Số phiếu giao hàng', placeholder: 'Số phiếu giao hàng', required: true }],
    columns: [
      c('PSMXBH', 'Số chi tiết phiếu giao hàng'),
      c('PSMXZT', 'Trạng thái chi tiết phiếu giao hàng', YY_PSMXZT_LABELS),
      c('YYYTGS', 'Số lượng đã kiểm nghiệm trước đạt'),
      c('YYYBGS', 'Số lượng đã kiểm nghiệm trước không đạt'),
      c('YSYTGS', 'Số lượng đã thử nghiệm đạt'),
      c('YSYBGS', 'Số lượng đã thử nghiệm không đạt'),
    ],
  },
  '162': {
    code: '162',
    title: 'Lấy trạng thái chi tiết trả hàng theo phiếu trả hàng vật tư tiêu hao',
    required: [{ field: 'THDBH', message: 'Vui lòng nhập số phiếu trả hàng' }],
    searchFields: [{ name: 'THDBH', label: 'Số phiếu trả hàng', placeholder: 'Số phiếu trả hàng', required: true }],
    columns: [
      c('THMXBH', 'Số chi tiết trả hàng'),
      c('THMXZT', 'Trạng thái chi tiết trả hàng', YY_THMXZT_LABELS),
      c('THDQYCLSM', 'Giải thích xử lý của doanh nghiệp cho phiếu trả hàng'),
    ],
  },
  '164': {
    code: '164', title: 'Lấy thông tin doanh nghiệp',
    confirmWhenAllEmpty: {
      fields: ['QYBM', 'QYMC'],
      message: 'Có xác nhận lấy toàn bộ thông tin doanh nghiệp không?',
    },
    searchFields: [
      { name: 'QYBM', label: 'Mã doanh nghiệp', placeholder: 'Mã doanh nghiệp' },
      { name: 'QYMC', label: 'Tên doanh nghiệp', placeholder: 'Tên doanh nghiệp' },
    ],
    columns: [
      c('QYBM', 'Mã doanh nghiệp'), c('QYMC', 'Tên doanh nghiệp'),
      c('QYDZ', 'Địa chỉ doanh nghiệp'), c('LXR', 'Người liên hệ'),
      c('LXDH', 'Số điện thoại liên hệ'),
    ],
  },
};

/** Mã chọn trực tiếp trên trang (9 view gốc); 155/158 chỉ qua chi tiết. */
export const YY_TOP_CODES = ['151', '152', '154', '157', '159', '160', '161', '162', '164'];

/** Mặc định gốc: từ đầu tháng đến hôm nay (giờ Việt Nam,
 * dot-1693 — client chạy TZ nào cũng như DateTime.Now gốc)
 * cho mã có ô ngày. */
export function defaultYyValues(code: string, today = new Date()): Record<string, string> {
  const variant = YY_VARIANTS[code];
  if (!variant?.searchFields.some((f) => f.type === 'date')) return {};
  return {
    QSRQ: herpVietnamFirstOfMonth(today),
    JZRQ: herpVietnamToday(today),
  };
}

/** Guard gốc trước khi gọi: bắt buộc trước, rồi khoảng ngày >30. */
export function validateYySearch(
  code: string,
  values: Record<string, string>,
): string | null {
  const variant = YY_VARIANTS[code];
  if (!variant) return `Mã truy vấn YY không được hỗ trợ: ${code}`;
  for (const r of variant.required ?? []) {
    if (!(values[r.field] ?? '').trim()) return r.message;
  }
  if (variant.dateRange30) {
    const start = Date.parse(values.QSRQ ?? '');
    const end = Date.parse(values.JZRQ ?? '');
    if (Number.isFinite(start) && Number.isFinite(end)
      && (end - start) / 86_400_000 > 30) {
      return 'Ngày không được vượt quá 30 ngày';
    }
  }
  return null;
}

/**
 * Query phẳng cho BFF: chỉ trường của đúng mã YY, bỏ rỗng, ngày
 * yyyy-mm-dd -> yyyyMMdd như getPostData gốc. BFF bọc vào `main`.
 */
export function buildYyQuery(
  code: string,
  values: Record<string, string>,
): Record<string, string> {
  const variant = YY_VARIANTS[code];
  const out: Record<string, string> = { yy: code };
  if (!variant) return out;
  for (const f of variant.searchFields) {
    const v = (values[f.name] ?? '').trim();
    if (!v) continue;
    out[f.name] = f.type === 'date' ? v.replaceAll('-', '') : v;
  }
  return out;
}

/**
 * dot-1483: nguồn floating selector QYBM gốc
 * /Storage/GetSupplierList?key=<#qy> (StorageController.GetSupplierList:
 * zt=Enable, py|name Contains key hoặc key rỗng, supplierType
 * null|2) — backend Herp.API StorageSupplierList cùng predicate
 * (thêm OrganizeId từ session), request {key}, đã có trong BFF
 * allowlist 'rows'. Không tự tải khi mở trang: chỉ gọi khi người
 * dùng bấm/gõ vào ô như clickautotrigger/keyup gốc.
 */
export const YY_SUPPLIER_SELECTOR_ACTION = 'StorageSupplierList';

export interface YySupplierOption {
  /** Mã py — giá trị hidden #qybm gốc, gửi đi là QYBM. */
  py: string;
  /** Tên nhà cung cấp — hiện trong ô #qy sau khi chọn như gốc. */
  name: string;
}

/** Query BFF cho selector: key là chữ đang gõ (gốc ajaxparameters). */
export function buildYySupplierQuery(key: string): Record<string, string> {
  return { action: YY_SUPPLIER_SELECTOR_ACTION, key: key.trim() };
}

/**
 * Map danh sách nhà cung cấp thật thành option Mã (py) + Nhà cung
 * cấp (name) đúng colModel gốc (Id ẩn). Bỏ dòng thiếu py (không có
 * mã để gửi QYBM), name thiếu thì hiện py, trùng py giữ cả hai
 * dòng như gốc.
 *
 * dot-2149 (verify143, residual verify142): đối chiếu spec BFF
 * trực tiếp — StorageSupplierList kind 'rows' (herp-actions) qua
 * HerpRowsSchema=pagedRows (herp-api dot-2114) nên ok:true luôn
 * kèm data là mảng dòng object, [] là rỗng thật (không NCC khớp
 * key); {rows} là dạng 'paged', không phải của action này. Trước
 * đây data lạ (null/{data:[]}/chuỗi/{rows}) bị nuốt thành []
 * giả "Không có nhà cung cấp khớp (rỗng thật...)" ở cả
 * YyQueryView.fetchSuppliers lẫn HerpViews.loadSuppliers. Nay
 * fail-closed ném lỗi như fetchYy dot-2147 — cả hai caller đều
 * catch hiện supplierError; [] thật giữ nguyên.
 */
export function mapYySupplierOptions(data: unknown): YySupplierOption[] {
  if (!Array.isArray(data)) {
    throw new Error('Dữ liệu trả về không đúng định dạng');
  }
  const out: YySupplierOption[] = [];
  for (const row of data) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const r = row as Record<string, unknown>;
    // dot-2063: py rác bỏ dòng — mảng ['ABC'] không thành QYBM gửi
    // tra cứu mua sắm tập trung, object không thành '[object Object]'.
    const py = identityText(r.py);
    if (!py) continue;
    const name = identityText(r.name) || py;
    out.push({ py, name });
  }
  return out;
}
