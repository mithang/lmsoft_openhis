/**
 * dot-148 CIS parity: map trang Next.js → method domain gốc của controller .NET
 * tương ứng (đối chiếu inventory 2026-12-15). Trang gọi BFF /api/cis/invoke →
 * CIS.API CisController.Invoke → đúng domain service gốc, dữ liệu thật.
 * Field giữ đúng tên tham số gốc.
 */
export interface CisField { name: string; label: string; type?: 'date'; options?: { value: string; label: string }[]; defaultValue?: string }
export interface CisWorkspaceConfig {
  service: string;
  method: string;
  fields: CisField[];
  note: string;
}

const kw: CisField = { name: 'keyword', label: 'Từ khóa (keyword)' };
const mzh: CisField = { name: 'mzh', label: 'Số khám bệnh (mzh)' };
const zyh: CisField = { name: 'zyh', label: 'Số nhập viện (zyh)' };
const xm: CisField = { name: 'xm', label: 'Họ tên (xm)' };
const kssj: CisField = { name: 'kssj', label: 'Từ ngày (kssj)', type: 'date' };
const jssj: CisField = { name: 'jssj', label: 'Đến ngày (jssj)', type: 'date' };

export const CIS_WORKSPACES: Record<string, CisWorkspaceConfig> = {
  'bao-cao': { service: 'IReportDmnService', method: 'ReportList', fields: [kw], note: 'ReportController.ReportList gốc' },
  'benh-an-goc': { service: 'IInpatientPatientDmnService', method: 'GetInPatSearchPaginationList', fields: [zyh, xm], note: 'OrginalController — danh sách bệnh nhân nội trú gốc' },
  'chi-dinh-phau-thuat': { service: 'IOperationDmnService', method: 'GetOperationPatSearchList', fields: [], note: 'OperationController.GetOperatPatSearchList gốc' },
  'chi-dinh-xet-nghiem': { service: 'IMedicalRecordDmnService', method: 'GetJcDtxdmc', fields: [mzh], note: 'ApplyController/MedicalRecord chỉ định xét nghiệm gốc' },
  'chi-dinh': { service: 'IDoctorserviceDmnService', method: 'GetTodayValidService', fields: [zyh], note: 'DoctorsAdviceController y lệnh còn hiệu lực gốc' },
  'chuan-bi-thuoc': { service: 'IPrepareMedicineApp', method: 'GetLossProfitReasonListByType', fields: [{ name: 'sylx', label: 'Tình hình thừa thiếu (sylx)', defaultValue: '0', options: [{ value: '0', label: '0 — Báo hỏng' }, { value: '1', label: '1 — Báo thừa' }] }], note: 'PrepareMedicineController.GetLossProfitReasonListByType gốc (tham số sylx — dot-149 sửa field kssj/jssj sai gốc ở dot-148)' },
  'di-ung': { service: 'IAllergyManageDmnService', method: 'GetPatientGmxxList', fields: [kw], note: 'AllergyController.GetPatientGmxxListJson gốc' },
  'dieu-duong-ngoai-tru': { service: 'IOutpatientNurseDmnServise', method: 'skintesfrom', fields: [kw, kssj, jssj], note: 'OutpatientNurseController.Skintestquery gốc' },
  'don-thuoc-dien-tu': { service: 'IElectronicPrescriptionDmnService', method: 'GetGridJson', fields: [xm, kssj, jssj], note: 'ElectronicPrescriptionController.GetGridJson gốc' },
  'don-thuoc': { service: 'IPrescriptionDmnService', method: 'getdzcfnrxs', fields: [{ name: 'cfh', label: 'Số đơn thuốc (cfh)' }], note: 'PrescriptionController nội dung đơn gốc' },
  'duyet-y-lenh': { service: 'IOrderAuditDmnService', method: 'GetWardTree', fields: [], note: 'OrderAuditController cây khu bệnh gốc' },
  'hang-doi': { service: 'IQueueDmnService', method: 'GetQueue', fields: [kw], note: 'QueueInfoController.GetQueueInfo gốc' },
  'he-thong': { service: 'ISysUserDmnService', method: 'GetStaffListByOrg', fields: [], note: 'SysUser/SysRoleController danh sách nhân viên gốc' },
  'hoi-chan': { service: 'IClinicDmnService', method: 'GetClinicApplyGridJson', fields: [xm, kssj, jssj], note: 'ClinicMetting/ClinicApply gốc' },
  'in-an': { service: 'IExceReportPrintDmnService', method: 'GetPatTree', fields: [kw], note: 'ExceReportPrint/TreatmentPrint gốc' },
  // dot-164: dữ liệu in thật thay mẫu Report Server — đúng action gốc
  // TreatmentPrintController.GetGridJson / ExceReportPrintController.QueryExecDetailGridJson.
  'in-an-dieu-tri': { service: 'ITreatmentPrintDmnService', method: 'GetDetailGridJson', fields: [zyh, kssj, jssj, { name: 'zyxz', label: 'Dài hạn/Tạm thời (zyxz)', options: [{ value: '', label: 'Tất cả' }, { value: '0', label: '0 — Tạm thời' }, { value: '1', label: '1 — Dài hạn' }] }], note: 'TreatmentPrintController.GetGridJson dữ liệu phiếu điều trị gốc' },
  'in-an-ngoai-le': { service: 'IExceReportPrintDmnService', method: 'QueryExecDetailGridJson', fields: [zyh, { name: 'zxsj', label: 'Thực hiện từ ngày (zxsj)', type: 'date' }, { name: 'zxsjend', label: 'Thực hiện đến ngày (zxsjend)', type: 'date' }, { name: 'zxdlb', label: 'Loại thực hiện (zxdlb)', options: [{ value: '', label: 'Vui lòng chọn' }, { value: 'zld', label: 'Lĩnh thuốc phiếu' }, { value: 'whd', label: 'Đơn khí dung' }, { value: 'jyd', label: 'Phiếu xét nghiệm' }, { value: 'jcd', label: 'Phiếu kiểm tra' }, { value: 'kfyd_yf', label: 'Phiếu thuốc uống' }, { value: 'zsd_yf', label: 'Đơn tiêm' }, { value: 'syd_yf', label: 'Phiếu truyền dịch' }, { value: 'yzd', label: 'Phiếu y lệnh' }, { value: 'zcy_yzlx', label: 'Phiếu đơn thuốc Đông y' }, { value: 'ypbj', label: 'Truyền dịch nhãn' }, { value: 'whbq', label: 'Khí dung nhãn' }, { value: 'jyztdy', label: 'Ống nghiệm nhãn' }] }, { name: 'yzxz', label: 'Tính chất y lệnh (yzxz)', defaultValue: 'qb', options: [{ value: 'qb', label: 'Tất cả' }, { value: '2', label: '2 — Dài hạn' }, { value: '1', label: '1 — Tạm thời' }] }], note: 'ExceReportPrintController.QueryExecDetailGridJson chi tiết thực hiện gốc' },
  'kho-khoa': { service: 'IWZsldDmnService', method: 'GetProductStorage', fields: [kw], note: 'DepartmentSuppliesController tồn kho khoa gốc' },
  'lich-hen-phong-kham': { service: 'IClinicDmnService', method: 'GetClinicApplyGridJson', fields: [xm, kssj, jssj], note: 'ClinicApplyController gốc' },
  'mau-benh-an': { service: 'IMRecordTemplateDmnService', method: 'SelectTemplateList', fields: [], note: 'MRecordTemplateController.GetTreeList gốc' },
  'mau-chi-dinh': { service: 'IInspectionTemplateDmnService', method: 'GetTemplateListByType', fields: [], note: 'InspectionTemplate/DoctorServiceTemplate gốc' },
  'mau-don-thuoc': { service: 'IPresTemplateDmnService', method: 'SelectCfTemplateList', fields: [kw], note: 'PresTemplateController.GetTreeList gốc' },
  'nghiep-vu-chinh': { service: 'ITreatmentDmnService', method: 'GetPatientVisitList', fields: [xm], note: 'MainBusiness/PatientList lượt khám gốc' },
  'nhap-vien': { service: 'IInpatientPatientDmnService', method: 'GetInPatSearchPaginationList', fields: [zyh, xm], note: 'EntryRegistrationController.GetPatList gốc' },
  'sinh-hieu': { service: 'IInpatientVitalSignsRepo', method: 'GetPaginationList', fields: [zyh, kssj, jssj], note: 'InpatientVitalSignsController.GetGridJson gốc' },
  'thuc-hien-y-lenh': { service: 'IOrderExecutionDmnService', method: 'GetWardTree', fields: [], note: 'OrderExecutionController cây khu bệnh gốc' },
  'tra-cuu-ngoai-tru': { service: 'IOutpatientQueryDmnService', method: 'GetOutpatientDetailGridJson', fields: [kssj, jssj], note: 'OutpatientQueryController gốc' },
  'tra-thuoc-noi-tru': { service: 'IInpatientMedReturnDmnService', method: 'GetPatTree', fields: [kw], note: 'InpatientMedReturnController gốc' },
  'truyen-dich': { service: 'IMzsyypxxDmnService', method: 'SelectKhAndXm', fields: [mzh, kssj, jssj], note: 'InfusionController danh sách truyền dịch gốc' },
  'tu-dien-phu': { service: 'IAuxiliaryDictionaryRepo', method: 'GetListByOrg', fields: [], note: 'AuxiliaryDictionary/UsageLinkage/BodyParts gốc' },
  'tu-van-benh-nhan': { service: 'IOutpatientConsultDmnService', method: 'SelectConsultList', fields: [kw], note: 'OutpatientConsultController gốc' },
  'tu-van-dinh-duong': { service: 'IInpatientDietBaseRepo', method: 'GetGridList', fields: [kw], note: 'DietaryAdviceController (NurseManage) gốc' },
  'danh-sach-benh-nhan': { service: 'ITreatmentDmnService', method: 'GetPatientVisitList', fields: [xm], note: 'PatientListController.SelectPatientVisitList gốc' },
  'kham-benh': { service: 'ITreatmentDmnService', method: 'GetPatientVisitList', fields: [xm], note: 'MedicalRecordController lượt khám gốc' },
  // dot-161: IVisitDeptSetApp chỉ có SubmitForm (ghi); đọc gốc là
  // IVisitDeptSetDmnService.SelectVisitDeptSet(Pagination, keyword, organizeId)
  // (DI CIS.API Program.cs:123; VisitDeptSetController.GetVisitDeptDetail cùng service).
  'danh-muc': { service: 'IVisitDeptSetDmnService', method: 'SelectVisitDeptSet', fields: [{ name: 'keyword', label: 'Từ khóa bác sĩ ra khám (keyword — nhập để tra)' }], note: 'VisitDeptSetController cài đặt bác sĩ ra khám gốc' },
  // dot-161: interface GetSfxmZxksSelectJson(string zyh, string kspy) — zyh
  // thực chất là orgId (impl + RehabController truyền OrganizeId), BFF tiêm
  // OrganizeId vào args.zyh; field tra cứu là kspy (impl: keyword).
  'vat-ly-tri-lieu': { service: 'IDoctorserviceDmnService', method: 'GetSfxmZxksSelectJson', fields: [{ name: 'kspy', label: 'Từ khóa khoa thực hiện (kspy)' }], note: 'RehabController.GetSfxmZxksSelectJson2 khoa thực hiện gốc' },
};
