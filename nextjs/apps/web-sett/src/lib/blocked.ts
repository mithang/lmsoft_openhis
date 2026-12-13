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
 *   5 endpoint ghi (OrderCreate, LockerApply, PayOrder, PayOutpOrder,
 *   PayInHosOrder) + BookingESB (dispatch hỗn hợp đọc/ghi) KHÔNG gọi live
 *   trong vòng này — ghi đơn/thanh toán tiền thật cần quyết mở khóa ghi riêng.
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

const JWT_UNLOCK = 'Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016).';
const NOAPI_UNLOCK = 'Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002.';
const WRITE_UNLOCK = 'Ghi đơn / thanh toán tiền thật qua Sett.API: cần quyết mở khóa ghi riêng — vòng này không gọi live.';

export const BLOCKED_INTEGRATIONS: BlockedIntegration[] = [
  { id: 'menu', name: 'Menu theo vai trò', endpoint: 'POST api/system/GetMenuList', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'orgs', name: 'Tổ chức', endpoint: 'POST api/organize/OrgList', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'bed-occupancy-pct', name: '% lấp đầy giường / tổng số giường / trạng thái giường', endpoint: 'Không có endpoint đọc trạng thái giường / tổng số giường trong BaseAPI 7001 (ISysWardBedRepo chỉ có ghi SubmitForm/DeleteForm/UpdateOccupyByCode) và HOSP.API 5333 chỉ có POST Ward/UpdateBedOccupy (ghi) — xem dot-78', kind: 'BLOCKED-NO-API', unlock: 'Cần endpoint đọc mới (quyết vendor / thêm endpoint đọc xt_cw) hoặc quyết dùng dữ liệu DB trực tiếp — dashboard #77 chỉ đếm giường đang có BN từ InHosPatientQuery, KHÔNG tính % lấp đầy, KHÔNG hiện giường trống giả.' },
  { id: 'drug-expiry', name: 'Thuốc sắp hết hạn (#82)', endpoint: 'Không có endpoint đọc hạn dùng thuốc trong BaseAPI 7001 / Sett.API 7002 đã rà soát', kind: 'BLOCKED-NO-API', unlock: 'Chờ #82 có nguồn dữ liệu hạn dùng (endpoint mới hoặc DB trực tiếp) — panel "Thuốc sắp hết hạn" trên /dashboard-van-hanh ghi rõ chưa có dữ liệu, không hiện danh sách giả.' },
  { id: 'users', name: 'Người dùng', endpoint: 'POST api/sysuser/GetSysUserPage', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'user-info', name: 'Thông tin người dùng (vai trò/khoa)', endpoint: 'POST api/login/GetUserInfo + BuildLoginStatusOpr', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'sett-reminder', name: 'Nhắc hẹn tự động (SMS / email / push)', endpoint: 'Không có endpoint gửi SMS/email/push nào trong 8 endpoint đọc Sett.API 7002 + 3 endpoint AllowAnonymous BaseAPI 7001 đã rà soát (xem RESEARCH-FEATURES-2-2026-12-12.md §3 #10)', kind: 'BLOCKED-NO-API', unlock: 'Cần hạ tầng gửi tin (SMS/email/push) + endpoint nhắc hẹn riêng — chờ quyết riêng, tách khỏi quyết mở khóa ghi; vòng này chỉ xem lịch, không gửi nhắc hẹn giả.' },
  { id: 'sett-register', name: 'Đăng ký khám / đặt lịch hẹn (ghi mới)', endpoint: 'DB Sett nội bộ — OutpatientReg / OutBook (chỉ Sett Web 5221 đọc/ghi được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'sett-charge', name: 'Thu ngân ngoại trú (thu phí / hoàn tiền / quyết toán)', endpoint: 'DB Sett nội bộ — OutpatCharge / OutpatientRefund / OutpatientAccounting (chỉ Sett Web 5221 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'sett-inhos', name: 'Nội trú (ghi sổ / quyết toán ra viện / hoàn tiền)', endpoint: 'DB Sett nội bộ — BookkeepInHos / DischargeSettle / Settlement / InpatientRefund (chỉ Sett Web 5221 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'sett-patient', name: 'Trung tâm bệnh nhân / tài khoản bệnh nhân', endpoint: 'DB Sett nội bộ — PatientCenter / AccountManage / SysPatientMedicalRecord (chỉ Sett Web 5221 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'sett-fee-confirm', name: 'Xác nhận phí / phiếu điều trị', endpoint: 'DB Sett nội bộ — FeeConfirm / TherapistAdvice / TherapeutistCompleteList (chỉ Sett Web 5221 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'sett-insurance', name: 'Bảo hiểm thương mại / bảo hiểm y tế', endpoint: 'DB Sett nội bộ — CommercialInsurance / MedicalInsurance (chỉ Sett Web 5221 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'sett-drg', name: 'Tải lên DRG / JG (bảo hiểm)', endpoint: 'DB Sett nội bộ — DRGUpload / JGUpload qua DRGUploadDmnService (chỉ Sett Web 5221 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'sett-pay', name: 'Thanh toán ví (MicroPay) / hoàn tiền giao dịch', endpoint: 'DB Sett nội bộ + cổng thanh toán ngoài — MicroPay (chỉ Sett Web 5221 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'sett-day', name: 'Quyết toán ngày / đối soát', endpoint: 'DB Sett nội bộ — DaySettle (chỉ Sett Web 5221 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'sett-report', name: 'Báo cáo viện phí / doanh thu / báo cáo tháng', endpoint: 'DB Sett nội bộ — ReportManage / DeanInquiryManage (chỉ Sett Web 5221 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'sett-system', name: 'Quản trị hệ thống (danh mục phí / người dùng / vai trò)', endpoint: 'DB Sett/Base nội bộ — SystemManage 47 controller (chỉ Sett Web 5221 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'sett-security', name: 'Bảo mật hệ thống (sao lưu DB / nhật ký / giám sát)', endpoint: 'DB Sett nội bộ — SystemSecurity (chỉ Sett Web 5221 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'sett-write', name: 'Ghi đơn / thanh toán qua Sett.API (OrderCreate / PayOrder / PayOutpOrder / PayInHosOrder / LockerApply)', endpoint: 'POST api/OrderCenter/* (Sett.API 7002, không yêu cầu JWT nhưng là ghi tiền thật)', kind: 'BLOCKED-NO-API', unlock: WRITE_UNLOCK },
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
      return 'Chưa kết nối được — chờ credential app nội bộ (BLOCKED-JWT)';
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
      return 'Dữ liệu này cần JWT của BaseAPI .NET. BFF không tự tạo token, không đoán credential — chờ user quyết nguồn credential app nội bộ và chạy lại AuthCenter.';
    case 'BLOCKED-NO-API':
      return 'Dữ liệu này nằm trong DB nội bộ mà chỉ Sett Web .NET đọc trực tiếp được; hiện chưa có endpoint API nào cho portal mới gọi (trừ 8 endpoint đọc của Sett.API 7002 đã mở được — xem trang đăng ký / đơn hàng). BFF không ghi/đọc trực tiếp DB.';
    case 'HARD-BAN':
      return 'Bản .NET gốc cũng không làm được mục này (trang ví dụ / dữ liệu mẫu cứng của vendor / ghi live DB). Portal mới không giả vờ làm được.';
  }
}

export function findBlocked(id: string): BlockedIntegration | undefined {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}
