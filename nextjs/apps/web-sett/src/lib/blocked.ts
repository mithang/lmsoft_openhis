/**
 * Trạng thái chặn tích hợp — dữ liệu tĩnh mô tả (không phải dữ liệu production).
 * Nguồn: ROUTE-INVENTORY.md. UI dùng các hàm thuần này để hiển thị lý do chặn
 * nhất quán; trạng thái LIVE (401 thật hay chưa) do BFF /api/connection-status
 * probe trực tiếp khi tải trang.
 *
 * Phân loại theo nơi đọc dữ liệu thật trong code Sett Web .NET:
 * - BLOCKED-JWT: dữ liệu qua BaseAPI 7001, cần JWT (menu/tổ chức/người
 *   dùng/thông tin người dùng; UALogin nhận phiên SSO). Khoa/phòng KHÔNG
 *   còn chặn từ dot-79 (#77): GetsysDepartList đọc được bằng app-token
 *   AuthCenter (không cần JWT user) — xem /api/danh-muc/khoa. Sett Web KHÔNG gọi
 *   Sett.API (grep SiteSettAPIHelper/GetTokenFromApi = 0 kết quả) — dữ liệu
 *   viện phí không đi qua Sett.API ở bản .NET.
 * - BLOCKED-NO-API: dữ liệu qua domain service/repo của Sett Web 5221 đọc thẳng
 *   DB NewtouchHIS_Sett / NewtouchHIS_Base (chỉ Sett Web 5221 đọc được).
 *   Ngoại lệ: Sett.API 7002 CÓ 15 endpoint thật, KHÔNG yêu cầu JWT
 *   (không có auth middleware — xem lib/settapi.ts); 8 endpoint đọc (đăng ký
 *   chờ khám, hồ sơ đăng ký, bệnh nhân nội trú, đơn hàng, báo cáo xét nghiệm)
 *   đã mở được qua BFF — đó là DONE, không nằm trong danh sách chặn này.
 *   Engine thanh toán gốc (OrderCreate/PayOrder/...) chưa port
 *   (SETT_ENGINE_NOT_PORTED) + BookingESB ghi KHÔNG gọi live — cần quyết
 *   ghi riêng. Mô-đun viện phí còn lại đã dữ liệu/ghi thật qua parity
 *   dot-154–158 nên không còn trong danh sách chặn; DRG/ví chỉ còn phần
 *   ghi stub của gốc. Đổi mật khẩu cá nhân đã nối HOSP.API dot-162.
 * - HARD-BAN: Home/GetNewFieldUniqueValue (ghi live DB để sinh mã duy nhất —
 *   không bao giờ gọi như probe, giống CIS/Base Web/HOSP); Login/GetAuthCode
 *   (captcha tắt: Is_CheckChkCode=false); 5 controller ExampleManage
 *   (BarCode/Print/SendMail/SendMessages/Signet — trang ví dụ của vendor);
 *   Highcharts Sample1–16 (dữ liệu biểu đồ mẫu cứng của vendor).
 * Deferred (không tự quyết): PatientBasic.cshtml :883/:885 địa chỉ mặc định
 * Quảng Tây/Nam Ninh/Long An (setTheDefaultCity) + payload :3100 + K16-01
 * (carry LOOP-1000, xem ROUTE-INVENTORY.md §6); city.json là file của user —
 * KHÔNG ĐỤNG; xt_sfdl A–F / G40 (PDS); tên menu CIS chưa có dấu (CIS, không
 * phải Sett); cột BedNo còn thiếu (CIS WardMaintenance).
 */

export type BlockKind = 'BLOCKED-JWT' | 'BLOCKED-NO-API' | 'HARD-BAN';

export interface BlockedIntegration {
  id: string;
  name: string;
  endpoint: string;
  kind: BlockKind;
  /** Điều kiện mở khóa, viết cho người đọc là cán bộ IT/bệnh viện. */
  unlock: string;
}

const JWT_UNLOCK = 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực.';
const WRITE_UNLOCK = 'Chuyển đổi bộ xử lý thanh toán gốc và quyết ghi tiền riêng — vòng này không gọi trực tiếp.';

export const BLOCKED_INTEGRATIONS: BlockedIntegration[] = [
  { id: 'menu', name: 'Menu theo vai trò', endpoint: 'Dữ liệu thật qua API', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'orgs', name: 'Tổ chức', endpoint: 'Dữ liệu thật qua API', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'bed-occupancy-pct', name: '% lấp đầy giường / tổng số giường / trạng thái giường', endpoint: 'Không có API đọc trạng thái giường tổng số giường trong BaseAPI và API gốc chỉ có POST — xem', kind: 'BLOCKED-NO-API', unlock: 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực.' },
  { id: 'drug-expiry', name: 'Thuốc sắp hết hạn', endpoint: 'Không có API đọc hạn dùng thuốc trong BaseAPI Sett.API đã rà soát', kind: 'BLOCKED-NO-API', unlock: 'Chờ có nguồn dữ liệu hạn dùng (API mới hoặc cơ sở dữ liệu trực tiếp) — bảng "Thuốc sắp hết hạn" trên bảng điều khiển vận hành ghi rõ chưa có dữ liệu, không hiện danh sách giả.' },
  { id: 'users', name: 'Người dùng', endpoint: 'Dữ liệu thật qua API', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'user-info', name: 'Thông tin người dùng (vai trò/khoa)', endpoint: 'Dữ liệu gốc của cổng tương ứng', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'sett-reminder', name: 'Nhắc hẹn tự động (SMS / email / thông báo đẩy)', endpoint: 'Dữ liệu gốc của cổng tương ứng', kind: 'BLOCKED-NO-API', unlock: 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực.' },
  { id: 'sett-drg', name: 'Tải lên DRG / JG (ghi một phần)', endpoint: 'Tải lên DRG qua Sett.API — danh sách đọc thật, tải lên gốc chưa triển khai/thiếu tích hợp cơ quan giám định', kind: 'BLOCKED-NO-API', unlock: 'Chờ tích hợp cơ quan giám định/BHYT thật; nút tải lên trả lỗi rõ như gốc, không giả lập.' },
  { id: 'sett-pay', name: 'Thanh toán/hoàn tiền qua cổng ví (ghi một phần)', endpoint: 'Ví điện tử qua Sett.API — giao dịch ví đọc thật, cổng ví gốc chưa triển khai', kind: 'BLOCKED-NO-API', unlock: 'Chờ nối cổng ví thật + quyết ghi tiền riêng; không giả lập giao dịch tiền.' },
  { id: 'sett-write', name: 'Thanh toán qua bộ xử lý Sett gốc chưa chuyển đổi', endpoint: 'Dữ liệu gốc của cổng tương ứng', kind: 'BLOCKED-NO-API', unlock: WRITE_UNLOCK },
  { id: 'sett-handover-write', name: 'Viết bàn giao ca / nhắn tin bàn giao', endpoint: 'Dữ liệu gốc của cổng tương ứng', kind: 'BLOCKED-NO-API', unlock: 'Chờ quyết mở khóa ghi riêng; Tóm tắt tự động cần quyết riêng. Vòng này chỉ đọc bảng tin ca trực, không nút ghi/nhắn tin giả.' },
  { id: 'sett-booking', name: 'Đặt lịch / ghi qua Sett.API', endpoint: 'Sett.API — đặt lịch gốc', kind: 'BLOCKED-NO-API', unlock: 'Chỉ đọc đã mở; ghi vẫn chặn — cần quyết mở khóa ghi riêng.' },
  { id: 'sett-unique', name: 'Mã duy nhất', endpoint: 'Bản gốc Sett — ghi trực tiếp cơ sở dữ liệu để sinh mã', kind: 'HARD-BAN', unlock: 'Không mở: không bao giờ gọi như kiểm tra, giống CIS/Base Web/HOSP.' },
  { id: 'sett-authcode', name: 'Mã xác thực', endpoint: 'Bản gốc — mã xác thực hình ảnh đã tắt', kind: 'HARD-BAN', unlock: 'Không mở: mã xác thực hình ảnh đã tắt ở bản gốc.' },
  { id: 'sett-example', name: 'Ví dụ (mã vạch in gửi mail tin nhắn con dấu)', endpoint: 'Bản gốc Sett — chỉ có trang ví dụ của nhà cung cấp', kind: 'HARD-BAN', unlock: 'Không mở: trang ví dụ của nhà cung cấp, không phải nghiệp vụ viện phí.' },
  { id: 'sett-samples', name: 'Biểu đồ mẫu Highcharts', endpoint: 'Bản gốc Sett — dữ liệu biểu đồ mẫu cứng của nhà cung cấp', kind: 'HARD-BAN', unlock: 'Không mở: dữ liệu mẫu cứng, không phải số liệu viện phí thật.' },
];

/** Nhãn tiếng Việt cho từng loại chặn. */
export function blockKindLabel(kind: BlockKind): string {
  switch (kind) {
    case 'BLOCKED-JWT':
      return 'Chưa kết nối được — kiểm tra mã truy cập dịch vụ.';
    case 'BLOCKED-NO-API':
      return 'Chưa có đường API — chờ chạy lại dịch vụ gốc hoặc thêm API';
    case 'HARD-BAN':
      return 'Không hỗ trợ trong phiên bản này';
    default:
      return 'Chưa kết nối được — kiểm tra mã truy cập dịch vụ.';
  }
}

/** Giải thích ngắn gọn cho từng loại chặn (hiển thị kèm panel). */
export function blockKindExplainer(kind: BlockKind): string {
  switch (kind) {
    case 'BLOCKED-JWT':
      return 'Dữ liệu này cần mã truy cập của BaseAPI. Cổng mới không tự tạo mã truy cập — dùng mã truy cập dịch vụ đã nối; nếu vẫn lỗi, kiểm tra hệ thống xác thực.';
    case 'BLOCKED-NO-API':
      return 'Dữ liệu này nằm trong cơ sở dữ liệu nội bộ mà chỉ hệ thống Sett Web gốc đọc trực tiếp được; hiện chưa có API nào cho cổng mới gọi (trừ 8 API đọc của Sett.API đã mở được — xem trang đăng ký đơn hàng). Cổng mới không ghi/đọc trực tiếp cơ sở dữ liệu.';
    case 'HARD-BAN':
      return 'Hệ thống gốc cũng không làm được mục này (trang ví dụ / dữ liệu mẫu cứng của nhà cung cấp / ghi trực tiếp vào cơ sở dữ liệu). Cổng mới không giả vờ làm được.';
    default:
      return 'Chưa kết nối được — kiểm tra mã truy cập dịch vụ.';
  }
}

export function findBlocked(id: string): BlockedIntegration | undefined {
  const key = typeof id === 'string' ? id.trim() : '';
  return key ? BLOCKED_INTEGRATIONS.find((b) => b.id === key) : undefined;
}
