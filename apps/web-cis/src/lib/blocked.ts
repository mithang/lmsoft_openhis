/**
 * Trạng thái chặn tích hợp — dữ liệu tĩnh mô tả (không phải dữ liệu production).
 * Nguồn: ROUTE-INVENTORY.md. UI dùng các hàm thuần này để hiển thị lý do chặn
 * nhất quán; trạng thái LIVE (401 thật hay chưa) do BFF /api/connection-status
 * probe trực tiếp khi tải trang.
 *
 * Phân loại theo nơi đọc dữ liệu thật trong code CIS Web .NET:
 * - BLOCKED-JWT: dữ liệu qua BaseAPI 7001, cần JWT (menu/tổ chức/khoa/người
 *   dùng/thông tin người dùng; UALogin nhận phiên SSO). Riêng 5 action CIS gọi
 *   Sett.API qua SiteSettAPIHelper: SelectNotYetTreateList (PatientList:223),
 *   CallNumber (QueueInfo:91), GetPatList (EntryRegistration:214),
 *   SaveMedicalRecord + pullHistoryMRApi (MedicalRecord:559,947),
 *   SyncSettRpDetail (Infusion) — token Sett.API do GetTokenFromApi cấp
 *   (F-API-01 localhost-trust — chờ user quyết). CIS Web KHÔNG gọi
 *   GetTokenFromApi trực tiếp (0 kết quả) — token do SiteSettAPIHelper cấp.
 * - BLOCKED-NO-API: dữ liệu qua domain service/repo của CIS Web 5234 đọc thẳng
 *   DB Newtouch_CIS / NewtouchHIS_Base (chỉ CIS Web 5234 đọc được). CIS.API
 *   5334 có 24 endpoint thật (PatInfo, Prescription, MzBespeakRegister,
 *   HospitalizedBusiness, PatientTreatmentInfo, Review, UA…) nhưng tất cả đều
 *   cần token Redis do CIS.API Auth/GetToken cấp (kiểm tra credential thật qua
 *   IAccessAuthDmnService.Authorized — bảng xt_accessregistor; app phải đăng ký
 *   + key — cùng quyết credential app nội bộ đang chờ). CIS Web KHÔNG gọi
 *   CIS.API (appsettings không có SiteCisAPIHost) — API phục vụ client ngoài/mobile.
 * - HARD-BAN: Home/Default (view gốc 17 dòng là trang trống chỉ có ảnh nền);
 *   Home/GetNewFieldUniqueValue (ghi live DB để sinh mã duy nhất — không bao
 *   giờ gọi như probe, giống Base Web).
 * Deferred (không tự quyết): tên menu CIS trong Sys_Module chưa có dấu;
 * PatientBasic.cshtml :883/:885 địa chỉ mặc định là file của Sett.Web, không
 * phải CIS (ghi đúng chỗ, không sửa ở đây); GetBllxList / BlysRepo.GetYsTree
 * (bỏ qua OrganizeId) là code EMR, không phải CIS; cột BedNo còn thiếu
 * (WardMaintenance) — xem ROUTE-INVENTORY.md §6.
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
const NOAPI_UNLOCK = 'Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334.';
const SETT_UNLOCK = 'Cần token Sett.API: GetTokenFromApi (quyết F-API-01 localhost-trust đang chờ user) + Sett.API 7002 đang chạy.';

export const BLOCKED_INTEGRATIONS: BlockedIntegration[] = [
  { id: 'menu', name: 'Menu theo vai trò', endpoint: 'POST api/system/GetMenuList', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'orgs', name: 'Tổ chức', endpoint: 'POST api/organize/OrgList', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'departments', name: 'Khoa / Phòng', endpoint: 'POST api/organize/GetsysDepartList', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'users', name: 'Người dùng', endpoint: 'POST api/sysuser/GetSysUserPage', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'user-info', name: 'Thông tin người dùng (vai trò/khoa)', endpoint: 'POST api/login/GetUserInfo + BuildLoginStatusOpr', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'cis-register', name: 'Đăng ký khám / đặt lịch hẹn', endpoint: 'DB CIS nội bộ — BespeakRegister (chỉ CIS Web 5234 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-patients', name: 'Danh sách bệnh nhân ngoại trú', endpoint: 'DB CIS nội bộ — PatientList (chỉ CIS Web 5234 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-encounter', name: 'Khám bệnh (Encounter / bệnh án ngoại trú)', endpoint: 'DB CIS nội bộ — MedicalRecord.OutpatientPatientQuery (jzId/mzh) (chỉ CIS Web 5234 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-prescription', name: 'Đơn thuốc / đơn điện tử', endpoint: 'DB CIS nội bộ — Prescription / ElectronicPrescription (chỉ CIS Web 5234 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-advice', name: 'Chỉ định / y lệnh', endpoint: 'DB CIS nội bộ — DoctorsAdvice / Apply / Operation (chỉ CIS Web 5234 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-infusion', name: 'Truyền dịch / tiêm', endpoint: 'DB CIS nội bộ — Infusion (chỉ CIS Web 5234 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-inpatient', name: 'Nội trú (nhập viện / sinh hiệu / thực hiện y lệnh)', endpoint: 'DB CIS nội bộ — EntryRegistration / InpatientList / InpatientVitalSigns / OrderExecution (chỉ CIS Web 5234 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-orders', name: 'Duyệt y lệnh / thử phản ứng / dị ứng', endpoint: 'DB CIS nội bộ — OrderAudit / Allergy (chỉ CIS Web 5234 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-queue', name: 'Hàng đợi phòng khám', endpoint: 'DB CIS nội bộ — QueueInfo (chỉ CIS Web 5234 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-sett', name: 'Tra cứu chờ khám / gọi số / ký bệnh án qua Sett.API', endpoint: 'Sett.API qua SiteSettAPIHelper — SelectNotYetTreateList, CallNumber (SignInState), GetPatList, SaveMedicalRecord, pullHistoryMRApi, SyncSettRpDetail', kind: 'BLOCKED-JWT', unlock: SETT_UNLOCK },
  { id: 'cis-report', name: 'Báo cáo khám chữa bệnh', endpoint: 'DB CIS nội bộ — ReportManage (chỉ CIS Web 5234 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-template', name: 'Mẫu bệnh án / mẫu đơn / mẫu chỉ định', endpoint: 'DB CIS nội bộ — MRecordTemplate / PresTemplate / DoctorServiceTemplate / InspectionTemplate / GroupPackage (chỉ CIS Web 5234 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-system', name: 'Quản trị hệ thống (người dùng / vai trò / khoa)', endpoint: 'DB Base nội bộ — SysUser / SysRole / SysDepartment (chỉ CIS Web 5234 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-stock', name: 'Kho khoa / vật tư khoa / giường', endpoint: 'DB CIS nội bộ — DepartmentSupplies / StockInventory / WardMaintenance (chỉ CIS Web 5234 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-api', name: 'CIS.API — dữ liệu khám qua API', endpoint: 'POST api/PatientSeekingInfo/PatientTreatmentInfoQuery (E4) + api/PatInfo/InpatientBaseInfo (E5) — ĐÃ MỞ ở dot-76 (port 5334, token GUID do CIS.API Auth/GetToken cấp bằng tài khoản dịch vụ svc-nextjs); các endpoint CIS.API còn lại vẫn cần token Redis', kind: 'BLOCKED-NO-API', unlock: '2 tra cứu E4/E5 đã mở (dot-76) bằng token GUID tài khoản dịch vụ; đặt hẹn E1/E2/E3 demo 0 dòng (mở lại khi có dữ liệu hẹn), E6 GetBaShData chờ quyết luồng duyệt bệnh án.' },
  { id: 'cis-default', name: 'Trang mặc định Home/Default', endpoint: 'CIS Web Views/Home/Default.cshtml — view gốc 17 dòng là trang trống chỉ có ảnh nền', kind: 'HARD-BAN', unlock: 'Không mở: bản gốc cũng là trang trống, không có nội dung để migrate.' },
  { id: 'cis-unique', name: 'Sinh mã duy nhất GetNewFieldUniqueValue', endpoint: 'CIS Web HomeController.GetNewFieldUniqueValue — ghi live DB để sinh mã', kind: 'HARD-BAN', unlock: 'Không mở: không bao giờ gọi như probe (ghi live DB), giống Base Web.' },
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
      return 'Dữ liệu này cần JWT của BaseAPI .NET hoặc token Sett.API. BFF không tự tạo token, không đoán credential — chờ user quyết nguồn credential app nội bộ và chạy lại AuthCenter (quyết F-API-01 cho token Sett.API).';
    case 'BLOCKED-NO-API':
      return 'Dữ liệu này nằm trong DB nội bộ mà chỉ CIS Web .NET đọc trực tiếp được; hiện chưa có endpoint API nào cho portal mới gọi. BFF không ghi/đọc trực tiếp DB. CIS.API 5334 có endpoint thật nhưng cần token Redis do CIS.API Auth/GetToken cấp (app đăng ký + Authorized()).';
    case 'HARD-BAN':
      return 'Bản .NET gốc cũng không làm được mục này (trang trống của vendor / ghi live DB). Portal mới không giả vờ làm được.';
  }
}

export function findBlocked(id: string): BlockedIntegration | undefined {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}
