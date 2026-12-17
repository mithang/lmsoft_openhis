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

const kw: CisField = { name: 'keyword', label: 'Từ khóa' };
const mzh: CisField = { name: 'mzh', label: 'Số khám bệnh' };
const zyh: CisField = { name: 'zyh', label: 'Số nhập viện' };
const xm: CisField = { name: 'xm', label: 'Họ tên' };
const kssj: CisField = { name: 'kssj', label: 'Từ ngày', type: 'date' };
const jssj: CisField = { name: 'jssj', label: 'Đến ngày', type: 'date' };

export const CIS_WORKSPACES: Record<string, CisWorkspaceConfig> = {
  'bao-cao': { service: 'IReportDmnService', method: 'ReportList', fields: [kw], note: 'Gốc' },
  'benh-an-goc': { service: 'IInpatientPatientDmnService', method: 'GetInPatSearchPaginationList', fields: [zyh, xm], note: 'Danh sách bệnh nhân nội trú gốc' },
  'chi-dinh-phau-thuat': { service: 'IOperationDmnService', method: 'GetOperationPatSearchList', fields: [], note: 'Gốc' },
  'chi-dinh-xet-nghiem': { service: 'IMedicalRecordDmnService', method: 'GetJcDtxdmc', fields: [mzh], note: 'Chỉ định xét nghiệm gốc' },
  'chi-dinh': { service: 'IDoctorserviceDmnService', method: 'GetTodayValidService', fields: [zyh], note: 'Y lệnh còn hiệu lực gốc' },
  'chuan-bi-thuoc': { service: 'IPrepareMedicineApp', method: 'GetLossProfitReasonListByType', fields: [{ name: 'sylx', label: 'Tình hình thừa thiếu', defaultValue: '0', options: [{ value: '0', label: '0 — Báo hỏng' }, { value: '1', label: '1 — Báo thừa' }] }], note: 'Bản gốc (tham số sylx — sửa trường kssj/jssj sai gốc ở)' },
  'di-ung': { service: 'IAllergyManageDmnService', method: 'GetPatientGmxxList', fields: [kw], note: 'Gốc' },
  'dieu-duong-ngoai-tru': { service: 'IOutpatientNurseDmnServise', method: 'skintesfrom', fields: [kw, kssj, jssj], note: 'Bản gốc' },
  'don-thuoc-dien-tu': { service: 'IElectronicPrescriptionDmnService', method: 'GetGridJson', fields: [xm, kssj, jssj], note: 'Bản gốc' },
  'don-thuoc': { service: 'IPrescriptionDmnService', method: 'getdzcfnrxs', fields: [{ name: 'cfh', label: 'Số đơn thuốc' }], note: 'Nội dung đơn gốc' },
  'duyet-y-lenh': { service: 'IOrderAuditDmnService', method: 'GetWardTree', fields: [], note: 'Cây khu bệnh gốc' },
  'hang-doi': { service: 'IQueueDmnService', method: 'GetQueue', fields: [kw], note: 'Bản gốc' },
  'he-thong': { service: 'ISysUserDmnService', method: 'GetStaffListByOrg', fields: [], note: 'Danh sách nhân viên gốc' },
  'hoi-chan': { service: 'IClinicDmnService', method: 'GetClinicApplyGridJson', fields: [xm, kssj, jssj], note: 'Gốc' },
  'in-an': { service: 'IExceReportPrintDmnService', method: 'GetPatTree', fields: [kw], note: 'Gốc' },
  // dot-164: dữ liệu in thật thay mẫu Report Server — đúng action gốc
  // TreatmentPrintController.GetGridJson / ExceReportPrintController.QueryExecDetailGridJson.
  'in-an-dieu-tri': { service: 'ITreatmentPrintDmnService', method: 'GetDetailGridJson', fields: [zyh, kssj, jssj, { name: 'zyxz', label: 'Dài hạn/Tạm thời', options: [{ value: '', label: 'Tất cả' }, { value: '0', label: '0 — Tạm thời' }, { value: '1', label: '1 — Dài hạn' }] }], note: 'Dữ liệu phiếu điều trị gốc' },
  'in-an-ngoai-le': { service: 'IExceReportPrintDmnService', method: 'QueryExecDetailGridJson', fields: [zyh, { name: 'zxsj', label: 'Thực hiện từ ngày', type: 'date' }, { name: 'zxsjend', label: 'Thực hiện đến ngày', type: 'date' }, { name: 'zxdlb', label: 'Loại thực hiện', options: [{ value: '', label: 'Vui lòng chọn' }, { value: 'zld', label: 'Lĩnh thuốc phiếu' }, { value: 'whd', label: 'Đơn khí dung' }, { value: 'jyd', label: 'Phiếu xét nghiệm' }, { value: 'jcd', label: 'Phiếu kiểm tra' }, { value: 'kfyd_yf', label: 'Phiếu thuốc uống' }, { value: 'zsd_yf', label: 'Đơn tiêm' }, { value: 'syd_yf', label: 'Phiếu truyền dịch' }, { value: 'yzd', label: 'Phiếu y lệnh' }, { value: 'zcy_yzlx', label: 'Phiếu đơn thuốc Đông y' }, { value: 'ypbj', label: 'Truyền dịch nhãn' }, { value: 'whbq', label: 'Khí dung nhãn' }, { value: 'jyztdy', label: 'Ống nghiệm nhãn' }] }, { name: 'yzxz', label: 'Tính chất y lệnh', defaultValue: 'qb', options: [{ value: 'qb', label: 'Tất cả' }, { value: '2', label: '2 — Dài hạn' }, { value: '1', label: '1 — Tạm thời' }] }], note: 'Chi tiết thực hiện gốc' },
  'kho-khoa': { service: 'IWZsldDmnService', method: 'GetProductStorage', fields: [kw], note: 'Tồn kho khoa gốc' },
  'lich-hen-phong-kham': { service: 'IClinicDmnService', method: 'GetClinicApplyGridJson', fields: [xm, kssj, jssj], note: 'Gốc' },
  'mau-benh-an': { service: 'IMRecordTemplateDmnService', method: 'SelectTemplateList', fields: [], note: 'Bản gốc' },
  'mau-chi-dinh': { service: 'IInspectionTemplateDmnService', method: 'GetTemplateListByType', fields: [], note: 'Gốc' },
  'mau-don-thuoc': { service: 'IPresTemplateDmnService', method: 'SelectCfTemplateList', fields: [kw], note: 'Bản gốc' },
  'nghiep-vu-chinh': { service: 'ITreatmentDmnService', method: 'GetPatientVisitList', fields: [xm], note: 'Lượt khám gốc' },
  'nhap-vien': { service: 'IInpatientPatientDmnService', method: 'GetInPatSearchPaginationList', fields: [zyh, xm], note: 'Bản gốc' },
  'sinh-hieu': { service: 'IInpatientVitalSignsRepo', method: 'GetPaginationList', fields: [zyh, kssj, jssj], note: 'Bản gốc' },
  'thuc-hien-y-lenh': { service: 'IOrderExecutionDmnService', method: 'GetWardTree', fields: [], note: 'Cây khu bệnh gốc' },
  'tra-cuu-ngoai-tru': { service: 'IOutpatientQueryDmnService', method: 'GetOutpatientDetailGridJson', fields: [kssj, jssj], note: 'Gốc' },
  'tra-thuoc-noi-tru': { service: 'IInpatientMedReturnDmnService', method: 'GetPatTree', fields: [kw], note: 'Gốc' },
  'truyen-dich': { service: 'IMzsyypxxDmnService', method: 'SelectKhAndXm', fields: [mzh, kssj, jssj], note: 'Danh sách truyền dịch gốc' },
  'tu-dien-phu': { service: 'IAuxiliaryDictionaryRepo', method: 'GetListByOrg', fields: [], note: 'Gốc' },
  'tu-van-benh-nhan': { service: 'IOutpatientConsultDmnService', method: 'SelectConsultList', fields: [kw], note: 'Gốc' },
  'tu-van-dinh-duong': { service: 'IInpatientDietBaseRepo', method: 'GetGridList', fields: [kw], note: 'Gốc' },
  'danh-sach-benh-nhan': { service: 'ITreatmentDmnService', method: 'GetPatientVisitList', fields: [xm], note: 'Bản gốc' },
  'kham-benh': { service: 'ITreatmentDmnService', method: 'GetPatientVisitList', fields: [xm], note: 'Lượt khám gốc' },
  // dot-161: IVisitDeptSetApp chỉ có SubmitForm (ghi); đọc gốc là
  // IVisitDeptSetDmnService.SelectVisitDeptSet(Pagination, keyword, organizeId)
  // (DI CIS.API Program.cs:123; VisitDeptSetController.GetVisitDeptDetail cùng service).
  'danh-muc': { service: 'IVisitDeptSetDmnService', method: 'SelectVisitDeptSet', fields: [{ name: 'keyword', label: 'Từ khóa bác sĩ ra khám (keyword — nhập để tra)' }], note: 'Cài đặt bác sĩ ra khám gốc' },
  // dot-161: interface GetSfxmZxksSelectJson(string zyh, string kspy) — zyh
  // thực chất là orgId (impl + RehabController truyền OrganizeId), BFF tiêm
  // OrganizeId vào args.zyh; field tra cứu là kspy (impl: keyword).
  'vat-ly-tri-lieu': { service: 'IDoctorserviceDmnService', method: 'GetSfxmZxksSelectJson', fields: [{ name: 'kspy', label: 'Từ khóa khoa thực hiện' }], note: 'Khoa thực hiện gốc' },
};
