/**
 * Trạng thái chặn tích hợp — dữ liệu tĩnh mô tả (không phải dữ liệu production).
 * Nguồn: ROUTE-INVENTORY.md. UI dùng các hàm thuần này để hiển thị lý do chặn
 * nhất quán; trạng thái LIVE (401 thật hay chưa) do BFF /api/connection-status
 * probe trực tiếp khi tải trang.
 *
 * Cập nhật dot-161: phần lớn mục dưới đây ĐÃ nối dữ liệu thật — workspace
 * dot-148 (CIS.API Invoke → domain gốc), ghi dot-149, JWT dịch vụ His.NextJS
 * dot-160; danh mục giữ id/kind lịch sử + chữ đã sửa đúng sự thật. Chặn thật
 * còn lại: 5 action CIS gọi Sett.API qua SiteSettAPIHelper (SelectNotYetTreateList,
 * CallNumber, GetPatList, SaveMedicalRecord/pullHistoryMRApi, SyncSettRpDetail)
 * — token Sett.API chờ quyết F-API-01; mẫu in Report Server (in-an); WordsController
 * gốc rỗng (tu-vung-bac-si); đăng ký trực tiếp chờ ghi #1/#138 (dang-ky-kham).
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

const JWT_UNLOCK = 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.';
const NOAPI_UNLOCK = 'Đã nối dữ liệu thật qua CIS.API Invoke → domain gốc (dot-148) / ghi dot-149; xem workspace ở từng trang.';
const SETT_UNLOCK = 'Cần token Sett.API: GetTokenFromApi (quyết F-API-01 localhost-trust đang chờ user) + Sett.API 7002 đang chạy.';

export const BLOCKED_INTEGRATIONS: BlockedIntegration[] = [
  { id: 'menu', name: 'Menu theo vai trò', endpoint: 'POST api/system/GetMenuList', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'orgs', name: 'Tổ chức', endpoint: 'POST api/organize/OrgList', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'departments', name: 'Khoa / Phòng', endpoint: 'POST api/organize/GetsysDepartList', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'users', name: 'Người dùng', endpoint: 'POST api/sysuser/GetSysUserPage', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'user-info', name: 'Thông tin người dùng (vai trò/khoa)', endpoint: 'POST api/login/GetUserInfo + BuildLoginStatusOpr', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'cis-register', name: 'Đăng ký khám / đặt lịch hẹn', endpoint: 'Domain gốc CIS — BespeakRegister (đã nối workspace dot-148 qua CIS.API Invoke)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-patients', name: 'Danh sách bệnh nhân ngoại trú', endpoint: 'Domain gốc CIS — PatientList (đã nối workspace dot-148 qua CIS.API Invoke)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-encounter', name: 'Khám bệnh (Encounter / bệnh án ngoại trú)', endpoint: 'Domain gốc CIS — MedicalRecord.OutpatientPatientQuery (jzId/mzh) (đã nối workspace dot-148 qua CIS.API Invoke)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-prescription', name: 'Đơn thuốc / đơn điện tử', endpoint: 'Domain gốc CIS — Prescription / ElectronicPrescription (đã nối workspace dot-148 qua CIS.API Invoke)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-advice', name: 'Chỉ định / y lệnh', endpoint: 'Domain gốc CIS — DoctorsAdvice / Apply / Operation (đã nối workspace dot-148 qua CIS.API Invoke)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-infusion', name: 'Truyền dịch / tiêm', endpoint: 'Domain gốc CIS — Infusion (đã nối workspace dot-148 qua CIS.API Invoke)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-inpatient', name: 'Nội trú (nhập viện / sinh hiệu / thực hiện y lệnh)', endpoint: 'Domain gốc CIS — EntryRegistration / InpatientList / InpatientVitalSigns / OrderExecution (đã nối workspace dot-148 qua CIS.API Invoke)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-orders', name: 'Duyệt y lệnh / thử phản ứng / dị ứng', endpoint: 'Domain gốc CIS — OrderAudit / Allergy (đã nối workspace dot-148 qua CIS.API Invoke)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-queue', name: 'Hàng đợi phòng khám', endpoint: 'Domain gốc CIS — QueueInfo (đã nối workspace dot-148 qua CIS.API Invoke)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-sett', name: 'Tra cứu chờ khám / gọi số / ký bệnh án qua Sett.API', endpoint: 'Sett.API qua SiteSettAPIHelper — SelectNotYetTreateList, CallNumber (SignInState), GetPatList, SaveMedicalRecord, pullHistoryMRApi, SyncSettRpDetail', kind: 'BLOCKED-JWT', unlock: SETT_UNLOCK },
  { id: 'cis-report', name: 'Báo cáo khám chữa bệnh', endpoint: 'Domain gốc CIS — ReportManage (đã nối workspace dot-148 qua CIS.API Invoke)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-template', name: 'Mẫu bệnh án / mẫu đơn / mẫu chỉ định', endpoint: 'Domain gốc CIS — MRecordTemplate / PresTemplate / DoctorServiceTemplate / InspectionTemplate / GroupPackage (đã nối workspace dot-148 qua CIS.API Invoke)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-system', name: 'Quản trị hệ thống (người dùng / vai trò / khoa)', endpoint: 'Domain gốc CIS/Base — SysUser / SysRole / SysDepartment (đã nối workspace dot-148 + JWT dot-160)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-stock', name: 'Kho khoa / vật tư khoa / giường', endpoint: 'Domain gốc CIS — DepartmentSupplies / StockInventory / WardMaintenance (đã nối workspace dot-148 qua CIS.API Invoke)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-api', name: 'CIS.API — dữ liệu khám qua API', endpoint: 'POST api/PatientSeekingInfo/PatientTreatmentInfoQuery (E4) + api/PatInfo/InpatientBaseInfo (E5) — ĐÃ MỞ ở dot-76 (port 5334, token GUID do CIS.API Auth/GetToken cấp bằng tài khoản dịch vụ svc-nextjs); các endpoint CIS.API còn lại vẫn cần token Redis', kind: 'BLOCKED-NO-API', unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.' },
  { id: 'cis-default', name: 'Trang mặc định Home/Default', endpoint: 'CIS Web Views/Home/Default.cshtml — view gốc 17 dòng là trang trống chỉ có ảnh nền', kind: 'HARD-BAN', unlock: 'Không mở: bản gốc cũng là trang trống, không có nội dung để migrate.' },
  { id: 'cis-unique', name: 'Sinh mã duy nhất GetNewFieldUniqueValue', endpoint: 'CIS Web HomeController.GetNewFieldUniqueValue — ghi live DB để sinh mã', kind: 'HARD-BAN', unlock: 'Không mở: không bao giờ gọi như probe (ghi live DB), giống Base Web.' },
];

/** Nhãn tiếng Việt cho từng loại chặn. */
export function blockKindLabel(kind: BlockKind): string {
  switch (kind) {
    case 'BLOCKED-JWT':
      return 'Chưa kết nối được — chờ credential app nội bộ (BLOCKED-JWT)';
    case 'BLOCKED-NO-API':
      return 'Chưa nối dữ liệu thật cho mục này (BLOCKED-NO-API)';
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
      return 'Mục này chưa có đường dữ liệu thật trong portal mới (lý do cụ thể ở Nguồn dữ liệu gốc / Mở khóa bằng bên dưới). BFF không ghi/đọc trực tiếp DB; phần đã nối đi qua CIS.API Invoke tới domain gốc (dot-148) hoặc JWT dịch vụ His.NextJS (dot-160).';
    case 'HARD-BAN':
      return 'Bản .NET gốc cũng không làm được mục này (trang trống của vendor / ghi live DB). Portal mới không giả vờ làm được.';
  }
}

export function findBlocked(id: string): BlockedIntegration | undefined {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}
