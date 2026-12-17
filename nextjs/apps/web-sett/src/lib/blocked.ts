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

const JWT_UNLOCK = 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.';
const WRITE_UNLOCK = 'SETT_ENGINE_NOT_PORTED: port engine thanh toán gốc sang parity + quyết ghi tiền riêng — vòng này không gọi live.';

export const BLOCKED_INTEGRATIONS: BlockedIntegration[] = [
  { id: 'menu', name: 'Menu theo vai trò', endpoint: 'POST api/system/GetMenuList', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'orgs', name: 'Tổ chức', endpoint: 'POST api/organize/OrgList', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'bed-occupancy-pct', name: '% lấp đầy giường / tổng số giường / trạng thái giường', endpoint: 'Không có endpoint đọc trạng thái giường / tổng số giường trong BaseAPI 7001 (ISysWardBedRepo chỉ có ghi SubmitForm/DeleteForm/UpdateOccupyByCode) và HOSP.API 5333 chỉ có POST Ward/UpdateBedOccupy (ghi) — xem dot-78', kind: 'BLOCKED-NO-API', unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.' },
  { id: 'drug-expiry', name: 'Thuốc sắp hết hạn (#82)', endpoint: 'Không có endpoint đọc hạn dùng thuốc trong BaseAPI 7001 / Sett.API 7002 đã rà soát', kind: 'BLOCKED-NO-API', unlock: 'Chờ #82 có nguồn dữ liệu hạn dùng (endpoint mới hoặc DB trực tiếp) — panel "Thuốc sắp hết hạn" trên /dashboard-van-hanh ghi rõ chưa có dữ liệu, không hiện danh sách giả.' },
  { id: 'users', name: 'Người dùng', endpoint: 'POST api/sysuser/GetSysUserPage', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'user-info', name: 'Thông tin người dùng (vai trò/khoa)', endpoint: 'POST api/login/GetUserInfo + BuildLoginStatusOpr', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'sett-reminder', name: 'Nhắc hẹn tự động (SMS / email / push)', endpoint: 'Không có endpoint gửi SMS/email/push nào trong 8 endpoint đọc Sett.API 7002 + 3 endpoint AllowAnonymous BaseAPI 7001 đã rà soát (xem RESEARCH-FEATURES-2-2026-12-12.md §3 #10)', kind: 'BLOCKED-NO-API', unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.' },
  { id: 'sett-drg', name: 'Tải lên DRG / JG (ghi một phần)', endpoint: 'DRG_Upload qua Sett.API parity — danh sách drg_upload đọc thật ở /drg, tải lên gốc chưa triển khai/thiếu tích hợp cơ quan giám định', kind: 'BLOCKED-NO-API', unlock: 'Chờ tích hợp cơ quan giám định/BHYT thật; nút tải lên trả lỗi rõ như gốc, không giả lập.' },
  { id: 'sett-pay', name: 'Thanh toán/hoàn tiền qua cổng ví (ghi một phần)', endpoint: 'MicroPay_MicroPaySubmit qua Sett.API parity — giao dịch ví đọc thật ở /thanh-toan-vi, cổng ví gốc stub SDK', kind: 'BLOCKED-NO-API', unlock: 'Chờ SDK/cổng ví thật + quyết ghi tiền riêng; không giả lập giao dịch tiền.' },
  { id: 'sett-write', name: 'Thanh toán qua engine Sett gốc chưa port (SETT_ENGINE_NOT_PORTED)', endpoint: 'POST api/OrderCenter/OrderCreate, PayOrder, PayOutpOrder, PayInHosOrder, LockerApply (Sett.API 7002 — engine gốc chưa port sang parity, ghi tiền thật)', kind: 'BLOCKED-NO-API', unlock: WRITE_UNLOCK },
  { id: 'sett-handover-write', name: 'Viết bàn giao ca / nhắn tin bàn giao', endpoint: 'Không có endpoint ghi bàn giao ca trong Sett.API 7002 / BaseAPI 7001 đã rà soát — viết bàn giao là ghi dữ liệu mới, không phải đọc; AI tóm tắt ca trực cũng chưa có nguồn dữ liệu + quyết độ chính xác lâm sàng', kind: 'BLOCKED-NO-API', unlock: 'Chờ quyết #1 mở khóa ghi riêng (WRITE_UNLOCK); AI tóm tắt cần quyết riêng. Vòng này chỉ đọc bảng tin ca trực, không nút ghi/nhắn tin giả.' },
  { id: 'sett-booking', name: 'Đặt lịch / ghi qua Sett.API (BookingESB Y022/Y023/Y024)', endpoint: 'POST api/OutpBook/BookingESB (Sett.API 7002 — dispatch hỗn hợp đọc/ghi theo methodcode)', kind: 'BLOCKED-NO-API', unlock: 'Chỉ-đọc Y028/Y029/Y009/Y021 đã mở (dot-34, user duyệt 2026-12-12); ghi Y022/Y023/Y024 vẫn chặn — cần quyết mở khóa ghi riêng (WRITE_UNLOCK).' },
  { id: 'sett-unique', name: 'Sinh mã duy nhất GetNewFieldUniqueValue', endpoint: 'Sett Web HomeController.GetNewFieldUniqueValue — ghi live DB để sinh mã (spFieldGetNewID tăng bộ đếm)', kind: 'HARD-BAN', unlock: 'Không mở: không bao giờ gọi như probe (ghi live DB), giống CIS/Base Web/HOSP.' },
  { id: 'sett-authcode', name: 'Mã xác thực GetAuthCode', endpoint: 'LoginBaseController.GetAuthCode — captcha tắt (Is_CheckChkCode=false)', kind: 'HARD-BAN', unlock: 'Không mở: captcha đã tắt ở bản gốc.' },
  { id: 'sett-example', name: 'Trang ví dụ ExampleManage (mã vạch / in / gửi mail / tin nhắn / con dấu)', endpoint: 'Sett Web Areas/ExampleManage — 5 controller, 0 action tự viết, chỉ có view ví dụ của vendor', kind: 'HARD-BAN', unlock: 'Không mở: trang ví dụ của vendor, không phải nghiệp vụ viện phí.' },
  { id: 'sett-samples', name: 'Biểu đồ mẫu Highcharts Sample1–16', endpoint: 'Sett Web Areas/HighchartsManage/Views/Samples — dữ liệu biểu đồ mẫu cứng của vendor', kind: 'HARD-BAN', unlock: 'Không mở: dữ liệu mẫu cứng, không phải số liệu viện phí thật.' },
];

/** Nhãn tiếng Việt cho từng loại chặn. */
export function blockKindLabel(kind: BlockKind): string {
  switch (kind) {
    case 'BLOCKED-JWT':
      return 'Chưa kết nối được — kiểm tra JWT dịch vụ/AuthCenter (BLOCKED-JWT)';
    case 'BLOCKED-NO-API':
      return 'Chưa có đường API — chờ chạy lại dịch vụ .NET hoặc thêm endpoint (BLOCKED-NO-API)';
    case 'HARD-BAN':
      return 'Không hỗ trợ trong phiên bản này (HARD-BAN)';
  }
}

/** Giải thích ngắn gọn cho từng loại chặn (hiển thị kèm panel). */
export function blockKindExplainer(kind: BlockKind): string {
  switch (kind) {
    case 'BLOCKED-JWT':
      return 'Dữ liệu này cần JWT của BaseAPI .NET. BFF không tự tạo token — dùng JWT dịch vụ His.NextJS qua AuthCenter đã nối (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.';
    case 'BLOCKED-NO-API':
      return 'Dữ liệu này nằm trong DB nội bộ mà chỉ Sett Web .NET đọc trực tiếp được; hiện chưa có endpoint API nào cho portal mới gọi (trừ 8 endpoint đọc của Sett.API 7002 đã mở được — xem trang đăng ký / đơn hàng). BFF không ghi/đọc trực tiếp DB.';
    case 'HARD-BAN':
      return 'Bản .NET gốc cũng không làm được mục này (trang ví dụ / dữ liệu mẫu cứng của vendor / ghi live DB). Portal mới không giả vờ làm được.';
  }
}

export function findBlocked(id: string): BlockedIntegration | undefined {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}
